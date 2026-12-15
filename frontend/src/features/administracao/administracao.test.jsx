// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { HttpResponse, http } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import ToastProvider from '@/components/ui/ToastProvider'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'
import SessionProvider from '@/app/session/SessionProvider'
import { getDb } from '@/mocks/db'
import { demandasAtivasDo } from '@/mocks/domain/base'
import { server } from '@/mocks/node'
import { AGORA, U } from '@/test/fixtures'
import { historicoFluxo } from '@/mocks/domain/auditoria'

/*
 * Administração (Sitemap v1.1, 2ª etapa): início com as duas frentes, contas,
 * estrutura, perfis e permissões, status e auditoria. As regras de proteção da
 * API têm testes próprios em services/administracao.test.js.
 */

function abrirComo(userId, path = '/administracao') {
  sessionStorage.setItem('lufus.demo.session', JSON.stringify({ status: 'active', userId }))
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={createQueryClient()}>
      <SessionProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </SessionProvider>
    </QueryClientProvider>,
  )
  return router
}

const heading = (name) => screen.findByRole('heading', { level: 1, name })
const regiao = (name) => screen.findByRole('region', { name })
const linhas = (tabela) => within(tabela).getAllByRole('row').slice(1)
const campo = (dialogo, nome) => within(dialogo).getByLabelText(nome, { exact: false })
const clicar = (name, escopo = screen) => fireEvent.click(escopo.getByRole('button', { name }))
const desabilitado = (name, escopo = screen) => escopo.getByRole('button', { name }).disabled

beforeEach(() => {
  window.scrollTo = () => {}
  sessionStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AGORA)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Acesso', () => {
  const navegacoes = () =>
    screen.getAllByRole('navigation').map((n) => n.getAttribute('aria-label'))

  it('Início mostra os indicadores, sem repetir o Menu rápido', async () => {
    const router = abrirComo(U.renata)
    await heading('Administração')
    expect(await screen.findByRole('region', { name: 'Indicadores da Administração' })).toBeTruthy()
    expect(navegacoes()).not.toContain('Menu rápido')
    fireEvent.click(screen.getByRole('link', { name: 'Sistema' }))
    expect(await heading('Administração — Perfis de Acesso')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/administracao/perfis')
  })

  it('uma linha de abas no topo e o Menu rápido com as páginas da frente aberta', async () => {
    abrirComo(U.renata, '/administracao/usuarios')
    await heading('Administração — Usuários')
    const abas = within(screen.getByRole('navigation', { name: 'Seções da Administração' }))
    expect(abas.getAllByRole('link').map((l) => l.lastChild.textContent)).toEqual([
      'Início',
      'Operação',
      'Sistema',
    ])
    const menu = () =>
      within(screen.getByRole('navigation', { name: 'Menu rápido' })).getAllByRole('link')
    const destinos = () => menu().map((l) => l.getAttribute('href'))
    const atual = () => menu().filter((l) => l.getAttribute('aria-current') === 'page')
    expect(destinos()).toEqual([
      '/administracao/usuarios',
      '/administracao/departamentos',
      '/administracao/equipes',
    ])
    expect(atual()).toEqual([menu()[0]])
    // Acima do card principal da página.
    const principal = await regiao('Usuários')
    expect(
      menu()[0].compareDocumentPosition(principal) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    fireEvent.click(menu()[1])
    await heading('Administração — Departamentos')
    expect(atual()).toEqual([menu()[1]])

    fireEvent.click(screen.getByRole('link', { name: 'Sistema' }))
    await heading('Administração — Perfis de Acesso')
    expect(destinos()).toEqual([
      '/administracao/perfis',
      '/administracao/status',
      '/administracao/auditoria',
    ])
  })

  it.each([
    ['Gerente', U.helena],
    ['Supervisor', U.bruno],
    ['Atendente Técnico', U.camila],
    ['Atendente de Triagem', U.lucas],
    ['Não alocado', U.beatriz],
  ])('%s não acessa a Administração', async (_, id) => {
    abrirComo(id, '/administracao/auditoria')
    expect(await screen.findByRole('heading', { name: /Acesso negado/i })).toBeTruthy()
  })
})

describe('Usuários', () => {
  it('lista contas com perfil e função separados, filtros e ações de conta (IS-11)', async () => {
    abrirComo(U.renata, '/administracao/usuarios')
    const tabela = within(await regiao('Usuários')).getByRole('table')
    const total = getDb().usuarios.length
    expect(linhas(tabela)).toHaveLength(total)
    expect(desabilitado('Novo usuário')).toBe(false)

    const beatriz = linhas(tabela).find((l) => l.textContent.includes('Beatriz Costa'))
    expect(beatriz.textContent).toContain('Atendente Técnico') // perfil
    expect(beatriz.textContent).toContain('Não alocado') // função
    expect(desabilitado('Inativar Beatriz Costa', within(beatriz))).toBe(false)

    const situacao = screen.getByRole('group', { name: 'Situação da conta' })
    fireEvent.click(within(situacao).getByRole('button', { name: /^Inativos/ }))
    expect(linhas(tabela).map((l) => l.textContent)).toEqual([
      expect.stringContaining('Thiago Mendes'),
    ])
    expect(desabilitado('Reativar Thiago Mendes', within(linhas(tabela)[0]))).toBe(false)

    fireEvent.click(within(situacao).getByRole('button', { name: /^Todos/ }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Perfil de acesso' }), {
      target: { value: 'supervisor' },
    })
    expect(linhas(tabela)).toHaveLength(3)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar usuários' }), {
      target: { value: 'ninguém' },
    })
    expect(screen.getByText('Nenhum usuário encontrado')).toBeTruthy()
  })

  it('detalhes mostram dados cadastrais, perfil, função e alocação; senha fora do escopo', async () => {
    abrirComo(U.renata, '/administracao/usuarios')
    fireEvent.click(await screen.findByRole('link', { name: 'Detalhes de Camila Duarte' }))
    expect(await heading('Camila Duarte')).toBeTruthy()
    const dados = await regiao('Dados cadastrais')
    expect(dados.textContent).toContain('camila.duarte@empresa.com.br')
    const perfil = screen.getByRole('region', { name: 'Perfil e função operacional' })
    expect(perfil.textContent).toContain('Tecnologia da Informação · Infraestrutura & Redes')
    expect(desabilitado('Redefinir senha')).toBe(true)
    expect(desabilitado('Inativar conta')).toBe(false)
    expect(desabilitado('Editar dados cadastrais')).toBe(false)
    fireEvent.click(within(perfil).getByRole('link', { name: 'Ver equipe' }))
    expect(await heading('Infraestrutura & Redes')).toBeTruthy()
  })

  it('detalhes têm três abas; Histórico vem da Auditoria e Acessos não inventa logins', async () => {
    const router = abrirComo(U.renata, `/administracao/usuarios/${U.beatriz}`)
    await heading('Beatriz Costa')
    const abas = await screen.findByRole('navigation', { name: 'Seções do usuário' })
    expect(
      within(abas)
        .getAllByRole('button')
        .map((b) => b.lastChild.textContent),
    ).toEqual(['Dados do Usuário', 'Histórico', 'Acessos'])

    clicar('Histórico', within(abas))
    expect(router.state.location.search).toBe('?aba=historico')
    const historico = await regiao('Histórico de alterações')
    expect(await within(historico).findByText('Nenhuma alteração registrada')).toBeTruthy()

    // Uma alteração feita agora aparece na própria aba.
    clicar('Inativar conta')
    const dialogo = await screen.findByRole('dialog', { name: 'Inativar conta' })
    clicar('Inativar conta', within(dialogo))
    expect(await within(historico).findByText('Usuário inativado')).toBeTruthy()

    clicar('Acessos', within(abas))
    const acesso = await regiao('Acesso ao sistema')
    expect(acesso.textContent).toContain('Bloqueada (conta inativa)')
    expect(screen.getByRole('region', { name: 'Registros de login' }).textContent).toContain(
      'Acessos ainda não registrados',
    )
  })

  it('Acessos mostra as áreas do menu que a conta vê', async () => {
    abrirComo(U.renata, `/administracao/usuarios/${U.helena}?aba=acessos`)
    const areas = await screen.findByRole('list', { name: 'Áreas visíveis no menu' })
    expect(
      within(areas)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Visão Geral', 'Triagem', 'Atendimento', 'Consulta', 'Gerenciamento'])
  })

  it('usuário inexistente mostra o erro da API', async () => {
    abrirComo(U.renata, '/administracao/usuarios/999')
    expect(await screen.findByText('Não foi possível abrir o usuário')).toBeTruthy()
  })
})

describe('Usuários — administração de contas (IS-11)', () => {
  const abrirNovo = async () => {
    abrirComo(U.renata, '/administracao/usuarios')
    const tabela = within(await regiao('Usuários')).getByRole('table')
    fireEvent.click(screen.getByRole('button', { name: 'Novo usuário' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Novo usuário' })
    const perfil = campo(dialogo, 'Perfil de Acesso')
    await waitFor(() => expect(within(perfil).getAllByRole('option')).toHaveLength(6))
    const cadastrar = () =>
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Cadastrar usuário' }))
    const preencher = (rotulo, value) =>
      fireEvent.change(campo(dialogo, rotulo), { target: { value } })
    return { tabela, dialogo, perfil, cadastrar, preencher }
  }

  it('Novo usuário: campos do modal, sem função, Departamento nem Equipe', async () => {
    const { dialogo, perfil } = await abrirNovo()
    expect(
      within(perfil)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([
      'Selecione o perfil',
      'Administrador',
      'Gerente',
      'Supervisor',
      'Atendente Técnico',
      'Atendente de Triagem',
    ])
    expect(within(dialogo).getAllByRole('combobox')).toHaveLength(1)
    expect(campo(dialogo, 'Login / Nome de usuário').readOnly).toBe(true)
    expect(dialogo.textContent).toContain('nunca é reutilizada')
    expect(dialogo.textContent).toContain('é feita depois, pelo Gerente')
  })

  it('Novo usuário não oferece perfil de acesso inativo', async () => {
    getDb().perfisAcesso.find((p) => p.codigo === 'supervisor').ativo = false
    abrirComo(U.renata, '/administracao/usuarios')
    fireEvent.click(await screen.findByRole('button', { name: 'Novo usuário' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Novo usuário' })
    const perfil = campo(dialogo, 'Perfil de Acesso')
    await waitFor(() => expect(within(perfil).getAllByRole('option')).toHaveLength(5))
    expect(within(perfil).queryByRole('option', { name: 'Supervisor' })).toBeNull()
  })

  it('Novo usuário valida os obrigatórios e o formato do e-mail, sem gravar', async () => {
    const total = getDb().usuarios.length
    const { dialogo, cadastrar, preencher } = await abrirNovo()
    cadastrar()
    for (const erro of [
      'Informe o nome completo.',
      'Informe o e-mail.',
      'Selecione o perfil de acesso.',
    ]) {
      expect(within(dialogo).getByText(erro)).toBeTruthy()
    }
    preencher('E-mail institucional', 'julia.araujo')
    cadastrar()
    expect(within(dialogo).getByText('Informe um e-mail válido.')).toBeTruthy()
    expect(getDb().usuarios).toHaveLength(total)
  })

  it('Novo usuário: prévia do login em tempo real, gravação, Auditoria e aviso', async () => {
    const { tabela, dialogo, cadastrar, preencher } = await abrirNovo()
    const total = linhas(tabela).length
    const login = campo(dialogo, 'Login / Nome de usuário')
    preencher('Nome completo', 'Júlia')
    expect(login.value).toBe('')
    preencher('Nome completo', 'Júlia Araújo')
    expect(login.value).toBe('juliaAraujo013')
    preencher('Nome completo', 'Júlia Araújo de Sá')
    expect(login.value).toBe('juliaSa013')
    preencher('E-mail institucional', 'julia.sa@empresa.com.br')
    preencher('Perfil de Acesso', '4')
    cadastrar()
    expect(
      await screen.findByText('Conta de Júlia Araújo de Sá criada (usuário juliaSa013).'),
    ).toBeTruthy()
    await waitFor(() => expect(linhas(tabela)).toHaveLength(total + 1))
    const nova = linhas(tabela).find((l) => l.textContent.includes('Júlia Araújo de Sá'))
    expect(nova.textContent).toContain('Atendente Técnico')
    expect(nova.textContent).toContain('Não alocado')
    const db = getDb()
    const criada = db.usuarios.find((u) => u.username === 'juliaSa013')
    expect(criada).toMatchObject({ ids_perfil_acesso: [4], id_funcao_operacional: null })
    expect(
      db.eventos.some(
        (e) =>
          e.tipo === 'USUARIO_CADASTRADO' &&
          e.descricao === 'Conta de Júlia Araújo de Sá cadastrada',
      ),
    ).toBe(true)
  })

  it('cadastro com e-mail em uso mostra a recusa da API', async () => {
    const { dialogo, cadastrar, preencher } = await abrirNovo()
    preencher('Nome completo', 'Camila Duarte')
    preencher('E-mail institucional', 'camila.duarte@empresa.com.br')
    preencher('Perfil de Acesso', '4')
    cadastrar()
    expect(await within(dialogo).findByText('Já existe uma conta com este e-mail.')).toBeTruthy()
  })

  it('inativação bloqueada com Demandas ativas mostra mensagem clara e não altera a conta', async () => {
    abrirComo(U.renata, '/administracao/usuarios')
    const tabela = within(await regiao('Usuários')).getByRole('table')
    const camila = linhas(tabela).find((l) => l.textContent.includes('Camila Duarte'))
    fireEvent.click(within(camila).getByRole('button', { name: 'Inativar Camila Duarte' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Inativar conta' })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Inativar conta' }))
    expect(
      await within(dialogo).findByText(/Camila Duarte tem 4 Demandas ativas atribuídas/),
    ).toBeTruthy()
    expect(getDb().usuarios.find((u) => u.id_usuario === U.camila).ativo).toBe(true)
    expect(demandasAtivasDo(getDb(), U.camila)).toHaveLength(4)
  })

  it('inativa e reativa pelos detalhes: volta sem função e sem vínculos, com histórico preservado', async () => {
    const db = getDb()
    const historico = historicoFluxo(db).length
    abrirComo(U.renata, `/administracao/usuarios/${U.paulo}`)
    expect(await heading('Paulo Henrique')).toBeTruthy()
    fireEvent.click(await screen.findByRole('button', { name: 'Inativar conta' }))
    let dialogo = await screen.findByRole('dialog', { name: 'Inativar conta' })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Inativar conta' }))
    expect(await screen.findByText('Conta de Paulo Henrique inativada.')).toBeTruthy()

    fireEvent.click(await screen.findByRole('button', { name: 'Reativar conta' }))
    dialogo = await screen.findByRole('dialog', { name: 'Reativar conta' })
    expect(dialogo.textContent).toContain('sem função operacional e sem vínculos')
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Reativar conta' }))
    expect(await screen.findByText('Conta de Paulo Henrique reativada.')).toBeTruthy()

    const paulo = db.usuarios.find((u) => u.id_usuario === U.paulo)
    expect(paulo).toMatchObject({ ativo: true, id_funcao_operacional: null })
    expect(paulo.username).toBe('pauloHenrique010')
    const vinculos = db.equipeAtendentes.filter((v) => v.id_usuario === U.paulo)
    expect(vinculos.length).toBeGreaterThan(0)
    expect(vinculos.every((v) => v.data_fim_vinculo != null)).toBe(true)
    expect(historicoFluxo(db)).toHaveLength(historico)
    const perfil = await regiao('Perfil e função operacional')
    await waitFor(() => expect(perfil.textContent).toContain('Não alocado'))
  })

  it('edição básica altera nome e e-mail sem mudar o nome de usuário', async () => {
    abrirComo(U.renata, `/administracao/usuarios/${U.beatriz}`)
    fireEvent.click(await screen.findByRole('button', { name: 'Editar dados cadastrais' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Editar dados cadastrais' })
    expect(campo(dialogo, 'Nome completo').value).toBe('Beatriz Costa')
    fireEvent.change(campo(dialogo, 'E-mail'), { target: { value: 'beatriz.c@empresa.com.br' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Dados cadastrais atualizados.')).toBeTruthy()
    const dados = await regiao('Dados cadastrais')
    await waitFor(() => expect(dados.textContent).toContain('beatriz.c@empresa.com.br'))
    expect(dados.textContent).toContain('beatrizCosta006')
  })

  it('edição acumula perfis (Administrador + Gerente) e a conta segue Não alocada (P-01, M-17)', async () => {
    abrirComo(U.renata, `/administracao/usuarios/${U.beatriz}`)
    fireEvent.click(await screen.findByRole('button', { name: 'Editar dados cadastrais' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Editar dados cadastrais' })
    const perfis = within(dialogo).getByRole('group', { name: 'Perfis de acesso (opcional)' })
    fireEvent.click(await within(perfis).findByRole('checkbox', { name: 'Atendente Técnico' }))
    fireEvent.click(within(perfis).getByRole('checkbox', { name: 'Administrador' }))
    fireEvent.click(within(perfis).getByRole('checkbox', { name: 'Gerente' }))
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Dados cadastrais atualizados.')).toBeTruthy()
    expect(getDb().usuarios.find((u) => u.id_usuario === U.beatriz)).toMatchObject({
      ids_perfil_acesso: [1, 2],
      id_funcao_operacional: null,
    })
  })

  it('edição troca os perfis (inclusive para nenhum) sem mudar a função', async () => {
    abrirComo(U.renata, `/administracao/usuarios/${U.camila}`)
    fireEvent.click(await screen.findByRole('button', { name: 'Editar dados cadastrais' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Editar dados cadastrais' })
    const perfis = within(dialogo).getByRole('group', { name: 'Perfis de acesso (opcional)' })
    const tecnico = await within(perfis).findByRole('checkbox', { name: 'Atendente Técnico' })
    expect(tecnico.checked).toBe(true)
    fireEvent.click(tecnico)
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Dados cadastrais atualizados.')).toBeTruthy()
    const camila = getDb().usuarios.find((u) => u.id_usuario === U.camila)
    expect(camila.ids_perfil_acesso).toEqual([])
    expect(camila.id_funcao_operacional).toBe(4)
    const perfil = await regiao('Perfil e função operacional')
    await waitFor(() => expect(perfil.textContent).toContain('Atendente Técnico'))
  })
})

describe('Estrutura organizacional', () => {
  it('Central de Triagem é protegida e não oferece edição nem inativação', async () => {
    abrirComo(U.renata, '/administracao/departamentos')
    const tabela = within(await regiao('Departamentos')).getByRole('table')
    const central = linhas(tabela)[0]
    expect(central.textContent).toContain('Padrão')
    expect(central.textContent).toContain('Triagem, Validação, Vencimento')
    expect(within(central).queryByRole('button')).toBeNull()

    fireEvent.click(screen.getByRole('link', { name: 'Detalhes de Central de Triagem' }))
    await heading('Central de Triagem')
    await regiao('Dados cadastrais')
    expect(screen.queryByRole('button', { name: /(Editar|Inativar) departamento/ })).toBeNull()
    expect(screen.getByText(/Departamento protegido:/)).toBeTruthy()
  })

  it('cria departamento só com o nome e o inativa pela lista', async () => {
    abrirComo(U.renata, '/administracao/departamentos')
    const tabela = within(await regiao('Departamentos')).getByRole('table')
    clicar('Novo departamento')
    let dialogo = await screen.findByRole('dialog', { name: 'Novo departamento' })
    // Cadastro estrutural: sem função operacional nem supervisor.
    expect(within(dialogo).getAllByRole('textbox')).toHaveLength(1)
    expect(within(dialogo).queryByRole('combobox')).toBeNull()
    clicar('Criar departamento', within(dialogo))
    expect(within(dialogo).getByText('Informe o nome.')).toBeTruthy()
    fireEvent.change(campo(dialogo, 'Nome'), { target: { value: 'Recursos Humanos' } })
    clicar('Criar departamento', within(dialogo))
    expect(await screen.findByText('Departamento Recursos Humanos criado.')).toBeTruthy()

    clicar('Inativar Recursos Humanos')
    dialogo = await screen.findByRole('dialog', { name: 'Inativar departamento' })
    clicar('Inativar departamento', within(dialogo))
    expect(await screen.findByText('Departamento Recursos Humanos inativado.')).toBeTruthy()
    const linha = linhas(tabela).find((l) => l.textContent.includes('Recursos Humanos'))
    expect(linha.textContent).toContain('Inativo')
    expect(within(linha).getByRole('button', { name: 'Reativar Recursos Humanos' })).toBeTruthy()
  })

  it('detalhes do departamento listam vínculos e a inativação com dependências é recusada', async () => {
    abrirComo(U.renata, '/administracao/departamentos/2')
    await heading('Tecnologia da Informação')
    const equipes = await regiao('Equipes vinculadas')
    expect(
      within(equipes)
        .getAllByRole('listitem')
        .map((li) => li.firstChild.textContent),
    ).toEqual(['Infraestrutura & Redes', 'Suporte Estações de Trabalho', 'Suporte Interno'])
    const usuarios = screen.getByRole('region', { name: 'Usuários associados' })
    expect(usuarios.textContent).toContain('Carlos Menezes (Supervisor de departamento)')
    expect(usuarios.textContent).toContain('Bruno Santos (Supervisor)')
    expect(usuarios.textContent).toContain('Camila Duarte (Membro)')

    clicar('Inativar departamento')
    const dialogo = await screen.findByRole('dialog', { name: 'Inativar departamento' })
    clicar('Inativar departamento', within(dialogo))
    expect(await within(dialogo).findByText(/Ainda há: 3 equipes ativas/)).toBeTruthy()
    expect(getDb().departamentos[1].ativo).toBe(true)
    clicar('Voltar', within(dialogo))

    fireEvent.click(within(usuarios).getByRole('link', { name: 'Ver usuário Camila Duarte' }))
    expect(await heading('Camila Duarte')).toBeTruthy()
  })

  it('lista de equipes filtra por departamento e as três equipes padrão são protegidas', async () => {
    abrirComo(U.renata, '/administracao/equipes')
    const tabela = within(await regiao('Equipes')).getByRole('table')
    expect(linhas(tabela)).toHaveLength(8)
    const padrao = linhas(tabela).filter((l) => l.textContent.includes('Padrão'))
    expect(padrao.map((l) => within(l).getAllByRole('cell')[0].textContent)).toEqual([
      'Triagem',
      'Validação',
      'Vencimento',
    ])
    expect(padrao.every((l) => within(l).queryByRole('button') == null)).toBe(true)
    fireEvent.change(screen.getByRole('combobox', { name: 'Departamento' }), {
      target: { value: '3' },
    })
    expect(linhas(tabela).map((l) => within(l).getAllByRole('cell')[0].textContent)).toEqual([
      'ERP & Fiscal',
      'Acessos e Permissões',
    ])
    cleanup()

    abrirComo(U.renata, '/administracao/equipes/8')
    await heading('Vencimento')
    const dados = await regiao('Dados estruturais e operacionais')
    expect(dados.textContent).toContain('Não se aplica (equipe da Central)')
    expect(screen.queryByRole('button', { name: /(Editar|Inativar) equipe/ })).toBeNull()
    expect(screen.getByText(/Equipe protegida:/)).toBeTruthy()
  })

  it('nova equipe pede o departamento, sem oferecer a Central', async () => {
    abrirComo(U.renata, '/administracao/equipes')
    await regiao('Equipes')
    clicar('Nova equipe')
    const dialogo = await screen.findByRole('dialog', { name: 'Nova equipe' })
    const departamento = campo(dialogo, 'Departamento')
    expect([...departamento.options].map((o) => o.textContent)).toEqual([
      'Selecione o departamento',
      'Tecnologia da Informação',
      'Sistemas Corporativos',
    ])
    fireEvent.change(campo(dialogo, 'Nome'), { target: { value: 'Suporte de Campo' } })
    clicar('Criar equipe', within(dialogo))
    expect(within(dialogo).getByText('Selecione o departamento.')).toBeTruthy()
    fireEvent.change(departamento, { target: { value: '2' } })
    clicar('Criar equipe', within(dialogo))
    expect(await screen.findByText('Equipe Suporte de Campo criada.')).toBeTruthy()
    expect(getDb().equipes.at(-1)).toMatchObject({ nome: 'Suporte de Campo', id_departamento: 2 })
  })

  it('detalhes da equipe mostram membros e papel; a edição aparece no histórico', async () => {
    abrirComo(U.renata, '/administracao/equipes/3')
    const membros = await regiao('Membros da equipe')
    expect(membros.textContent).toContain('Bruno Santos · Supervisor')
    expect(membros.textContent).toContain('Camila Duarte · Atendente Técnico')

    await waitFor(() => expect(desabilitado('Editar equipe')).toBe(false))
    clicar('Editar equipe')
    const dialogo = await screen.findByRole('dialog', { name: 'Editar equipe' })
    fireEvent.change(campo(dialogo, 'Nome'), { target: { value: 'Redes' } })
    clicar('Salvar', within(dialogo))
    expect(await screen.findByText('Equipe Redes atualizada.')).toBeTruthy()
    expect(await heading('Redes')).toBeTruthy()
    const historico = screen.getByRole('region', { name: 'Histórico de alterações' })
    expect(await within(historico).findByText('Equipe editada')).toBeTruthy()
  })
})

describe('Perfis de acesso', () => {
  const abrirPerfil = async (nome) => {
    const lista = await screen.findByRole('list', { name: 'Lista de perfis' })
    clicar(nome, within(lista))
    return regiao(`Permissões do perfil ${nome}`)
  }

  it('lista à esquerda e matriz por módulo à direita', async () => {
    abrirComo(U.renata, '/administracao/perfis')
    const lista = await screen.findByRole('list', { name: 'Lista de perfis' })
    const itens = within(lista).getAllByRole('button')
    expect(itens.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Administrador',
      'Gerente',
      'Supervisor',
      'Atendente Técnico',
      'Atendente de Triagem',
    ])
    expect(itens.map((b) => b.textContent.includes('Protegido'))).toEqual([
      true,
      true,
      false,
      false,
      true,
    ])
    const matriz = await abrirPerfil('Supervisor')
    expect(
      within(matriz)
        .getAllByRole('region')
        .map((r) => r.getAttribute('aria-label')),
    ).toEqual([
      'Visão Geral',
      'Triagem',
      'Atendimento',
      'Consulta',
      'Gerenciamento',
      'Administração',
    ])
    expect(within(matriz).getByText(/O acesso às telas ainda é decidido/)).toBeTruthy()
  })

  it.each(['Administrador', 'Gerente', 'Atendente de Triagem'])(
    'perfil protegido %s é somente leitura',
    async (nome) => {
      abrirComo(U.renata, '/administracao/perfis')
      const matriz = await abrirPerfil(nome)
      expect(within(matriz).getByText(/não podem ser alteradas/)).toBeTruthy()
      for (const acao of [/Editar perfil/, /Inativar perfil/, /Salvar permissões/]) {
        expect(within(matriz).queryByRole('button', { name: acao })).toBeNull()
      }
      const caixas = within(matriz).getAllByRole('checkbox', { hidden: true })
      expect(caixas.every((c) => c.disabled)).toBe(true)
    },
  )

  it('altera, descarta e salva permissões; Administração é exclusiva', async () => {
    abrirComo(U.renata, '/administracao/perfis?perfil=3')
    const matriz = await regiao('Permissões do perfil Supervisor')
    expect(desabilitado('Salvar permissões', within(matriz))).toBe(true)
    const desempenho = within(matriz).getByRole('checkbox', { name: 'Ver o próprio desempenho' })
    expect(desempenho.checked).toBe(true)
    fireEvent.click(desempenho)
    expect(within(matriz).getByText('Alterações não salvas')).toBeTruthy()
    clicar('Descartar', within(matriz))
    expect(desempenho.checked).toBe(true)

    fireEvent.click(within(matriz).getByRole('checkbox', { name: 'Selecionar todas: Triagem' }))
    clicar('Salvar permissões', within(matriz))
    expect(await screen.findByText('Permissões do perfil Supervisor salvas.')).toBeTruthy()
    expect(getDb().perfisAcesso[2].permissoes.filter((c) => c.startsWith('TRI_'))).toHaveLength(6)

    const administracao = within(matriz).getByRole('region', { name: 'Administração' })
    expect(within(administracao).queryByRole('checkbox', { name: /Selecionar todas/ })).toBeNull()
    clicar(/Administração/, within(administracao))
    expect(
      within(administracao).getByText('Módulo exclusivo do perfil Administrador.'),
    ).toBeTruthy()
    expect(
      within(administracao)
        .getAllByRole('checkbox')
        .every((c) => c.disabled),
    ).toBe(true)
  })

  it('cria perfil personalizado, já aberto, e ele passa a ser oferecido nas contas', async () => {
    abrirComo(U.renata, '/administracao/perfis')
    await screen.findByRole('list', { name: 'Lista de perfis' })
    clicar('Novo perfil')
    let dialogo = await screen.findByRole('dialog', { name: 'Novo perfil' })
    fireEvent.change(campo(dialogo, 'Nome'), { target: { value: 'Auditor externo' } })
    clicar('Criar perfil', within(dialogo))
    const matriz = await regiao('Permissões do perfil Auditor externo')
    expect(within(matriz).getByText('Personalizado')).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: 'Operação' }))
    await regiao('Usuários')
    clicar('Novo usuário')
    dialogo = await screen.findByRole('dialog', { name: 'Novo usuário' })
    expect(await within(dialogo).findByRole('option', { name: 'Auditor externo' })).toBeTruthy()
  })

  it('o endereço antigo das permissões abre o perfil; perfil inexistente avisa', async () => {
    const router = abrirComo(U.renata, '/administracao/perfis/4/permissoes')
    expect(await regiao('Permissões do perfil Atendente Técnico')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/administracao/perfis')
    cleanup()
    abrirComo(U.renata, '/administracao/perfis?perfil=99')
    expect(await screen.findByText('Perfil não encontrado')).toBeTruthy()
  })
})

describe('Status e Auditoria', () => {
  it('status do sistema e de Ticket são somente leitura', async () => {
    abrirComo(U.renata, '/administracao/status')
    const tabela = await screen.findByRole('table', { name: 'Lista de status de Demanda' })
    expect(linhas(tabela)).toHaveLength(8)
    expect(within(tabela).getAllByText('Nativo')).toHaveLength(6)
    expect(within(tabela).getAllByText('Automático')).toHaveLength(2)
    expect(within(tabela).getAllByText('Somente leitura')).toHaveLength(8)
    expect(within(tabela).queryByRole('button')).toBeNull()
    for (const rotulo of ['Para retomada', 'Em validação', 'Validada']) {
      expect(within(tabela).getByText(rotulo)).toBeTruthy()
    }
    const tickets = screen.getByRole('region', { name: 'Status de Ticket' })
    expect(within(tickets).getAllByRole('listitem')).toHaveLength(8)
    expect(within(tickets).getAllByText('Finalizador')).toHaveLength(2)
    expect(within(tickets).queryByRole('button')).toBeNull()
  })

  it('cria, edita e inativa um status personalizado', async () => {
    abrirComo(U.renata, '/administracao/status')
    const tabela = await screen.findByRole('table', { name: 'Lista de status de Demanda' })
    clicar('Novo status')
    let dialogo = await screen.findByRole('dialog', { name: 'Novo status' })
    fireEvent.change(campo(dialogo, 'Nome'), { target: { value: 'Validada' } })
    clicar('Criar status', within(dialogo))
    expect(await within(dialogo).findByText(/Já existe um status de Demanda/)).toBeTruthy()
    fireEvent.change(campo(dialogo, 'Nome'), { target: { value: 'Aguardando fornecedor' } })
    clicar('Criar status', within(dialogo))
    expect(await screen.findByText('Status Aguardando fornecedor criado.')).toBeTruthy()
    expect(linhas(tabela)).toHaveLength(9)

    clicar('Editar Aguardando fornecedor')
    dialogo = await screen.findByRole('dialog', { name: 'Editar status' })
    fireEvent.change(campo(dialogo, 'Descrição'), { target: { value: 'Depende de terceiros.' } })
    clicar('Salvar', within(dialogo))
    expect(await within(tabela).findByText('Depende de terceiros.')).toBeTruthy()

    clicar('Inativar Aguardando fornecedor')
    dialogo = await screen.findByRole('dialog', { name: 'Inativar status' })
    clicar('Inativar status', within(dialogo))
    expect(await within(tabela).findByText('Inativo')).toBeTruthy()
    expect(
      within(tabela).getByRole('button', { name: 'Reativar Aguardando fornecedor' }),
    ).toBeTruthy()
  })

  it('Auditoria separa as abas, filtra e mostra só os metadados aplicáveis', async () => {
    const { eventos } = getDb()
    const total = eventos.length
    const operacionais = eventos.filter((e) =>
      ['tickets', 'demandas', 'servicos-realizados'].includes(e.modulo),
    ).length
    abrirComo(U.renata, '/administracao/auditoria')
    // Abre em Histórico de Alterações: a alteração de limite da carga inicial.
    let lista = await regiao('Eventos de auditoria')
    await waitFor(() =>
      expect(lista.textContent).toContain(`${total - operacionais} evento encontrado`),
    )
    const [linha] = linhas(await within(lista).findByRole('table'))
    expect(linha.textContent).toContain('Helena Oliveira')
    expect(linha.textContent).toContain('Limite de Demandas da Equipe alterado')
    clicar(/Ver detalhes do evento/, within(linha))
    const detalhes = await screen.findByRole('dialog', { name: 'Detalhes do evento' })
    expect(detalhes.textContent).toContain('Valores anteriores')
    expect(detalhes.textContent).toContain('Limite simultâneo:5')
    expect(detalhes.textContent).toContain('Limite simultâneo:4')
    for (const ausente of ['Justificativa', 'Origem da operação', 'Efeitos decorrentes']) {
      expect(detalhes.textContent).not.toContain(ausente)
    }
    // Somente leitura: o modal só fecha.
    expect(within(detalhes).queryByRole('button', { name: /editar|excluir/i })).toBeNull()
    clicar('Fechar detalhes', within(detalhes))

    const abas = screen.getByRole('group', { name: 'Tipos de registro' })
    clicar('Auditoria Operacional', within(abas))
    lista = await regiao('Eventos de auditoria')
    await waitFor(() => expect(lista.textContent).toContain(`${operacionais} eventos encontrados`))
    // Paginação: 50 por vez.
    expect(linhas(await within(lista).findByRole('table'))).toHaveLength(Math.min(50, operacionais))
    const modulo = screen.getByRole('combobox', { name: 'Módulo' })
    expect([...modulo.options].map((o) => o.value)).toEqual([
      '',
      'tickets',
      'demandas',
      'servicos-realizados',
    ])
    fireEvent.change(modulo, { target: { value: 'tickets' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'Usuário' }), {
      target: { value: 'sistema' },
    })
    await waitFor(() =>
      expect(
        linhas(within(lista).getByRole('table')).every((l) =>
          l.textContent.includes('Sistema (automático)'),
        ),
      ).toBe(true),
    )
    fireEvent.change(screen.getByLabelText('Data inicial'), { target: { value: '2099-01-01' } })
    expect(await within(lista).findByText('Nenhum evento encontrado')).toBeTruthy()
    clicar('Limpar filtros')
    await waitFor(() => expect(lista.textContent).toContain(`${operacionais} eventos encontrados`))
    // A consulta não gravou nenhum evento (sem registros de acesso).
    expect(getDb().eventos).toHaveLength(total)
  })

  it('Registros de Acesso informa que ainda não há fonte, sem eventos fictícios', async () => {
    abrirComo(U.renata, '/administracao/auditoria?aba=acessos')
    const acessos = await regiao('Registros de Acesso')
    expect(acessos.textContent).toContain('Acessos ainda não registrados')
    const previstos = await within(acessos).findByRole('list', { name: 'Registros previstos' })
    expect(previstos.textContent).toContain('Login realizado')
    expect(within(acessos).queryByRole('table')).toBeNull()
  })

  it('operação feita na Administração aparece na Auditoria com valores anteriores e novos', async () => {
    abrirComo(U.renata, `/administracao/usuarios/${U.beatriz}`)
    fireEvent.click(await screen.findByRole('button', { name: 'Editar dados cadastrais' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Editar dados cadastrais' })
    const perfis = within(dialogo).getByRole('group', { name: 'Perfis de acesso (opcional)' })
    fireEvent.click(await within(perfis).findByRole('checkbox', { name: 'Atendente de Triagem' }))
    clicar('Salvar', within(dialogo))
    expect(await screen.findByText('Dados cadastrais atualizados.')).toBeTruthy()

    cleanup()
    abrirComo(U.renata, '/administracao/auditoria')
    const lista = await regiao('Eventos de auditoria')
    await waitFor(() => expect(lista.textContent).toContain('2 eventos encontrados'))
    fireEvent.change(screen.getByRole('combobox', { name: 'Módulo' }), {
      target: { value: 'perfis-acesso' },
    })
    await waitFor(() => expect(lista.textContent).toContain('1 evento encontrado'))
    clicar(/Ver detalhes do evento/, within(lista))
    const detalhes = await screen.findByRole('dialog', { name: 'Detalhes do evento' })
    expect(detalhes.textContent).toContain('Perfis de acesso de Beatriz Costa alterados')
    expect(detalhes.textContent).toContain('Perfis de acesso:Atendente Técnico')
    expect(detalhes.textContent).toContain(
      'Perfis de acesso:Atendente Técnico, Atendente de Triagem',
    )
    expect(detalhes.textContent).toContain('Origem da operaçãoAdministração › Usuários')
    expect(detalhes.textContent).toContain('Renata Almeida')
  })

  it('carregamento e falha da API nas referências', async () => {
    server.use(
      http.get('*/api/referencias', () =>
        HttpResponse.json({ mensagem: 'Referências indisponíveis.' }, { status: 403 }),
      ),
    )
    abrirComo(U.renata, '/administracao/status')
    expect(await screen.findByText('Carregando os status de atendimento')).toBeTruthy()
    expect(await screen.findByText('Não foi possível carregar os status')).toBeTruthy()
    expect(screen.getByText('Referências indisponíveis.')).toBeTruthy()
  })
})
