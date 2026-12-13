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

/*
 * Administração (Etapa 10): telas de consulta de Usuários, Estrutura, Perfis,
 * Status e Auditoria. Contas de usuário têm cadastro, edição básica,
 * inativação e reativação (IS-11); as demais ações previstas sem operação na
 * camada de dados aparecem desabilitadas e nenhum dado é simulado.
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
  it('Administrador entra em Usuários e navega pelas seis seções', async () => {
    const router = abrirComo(U.renata)
    await heading('Administração — Usuários')
    expect(router.state.location.pathname).toBe('/administracao/usuarios')
    const nav = screen.getByRole('navigation', { name: 'Seções da Administração' })
    const secoes = within(nav).getAllByRole('link')
    expect(secoes.map((l) => l.textContent)).toEqual([
      'Usuários',
      'Departamentos',
      'Equipes',
      'Perfis de Acesso',
      'Status',
      'Auditoria',
    ])
    const titulos = [
      'Administração — Departamentos',
      'Administração — Equipes',
      'Administração — Perfis de Acesso',
      'Administração — Status de Atendimento',
      'Administração — Auditoria e Registros',
    ]
    for (const [i, titulo] of titulos.entries()) {
      fireEvent.click(
        within(screen.getByRole('navigation', { name: 'Seções da Administração' })).getAllByRole(
          'link',
        )[i + 1],
      )
      expect(await heading(titulo)).toBeTruthy()
    }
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
    expect(screen.getByRole('region', { name: 'Histórico administrativo' }).textContent).toContain(
      'Informação não disponível',
    )

    fireEvent.click(within(perfil).getByRole('link', { name: 'Ver equipe' }))
    expect(await heading('Infraestrutura & Redes')).toBeTruthy()
  })

  it('usuário inexistente mostra o erro da API', async () => {
    abrirComo(U.renata, '/administracao/usuarios/999')
    expect(await screen.findByText('Não foi possível abrir o usuário')).toBeTruthy()
  })
})

describe('Usuários — administração de contas (IS-11)', () => {
  const campo = (dialogo, nome) => within(dialogo).getByLabelText(nome, { exact: false })

  it('Novo usuário cria a conta com nomeSobrenomeNNN e a lista na tabela', async () => {
    abrirComo(U.renata, '/administracao/usuarios')
    const tabela = within(await regiao('Usuários')).getByRole('table')
    const total = linhas(tabela).length
    fireEvent.click(screen.getByRole('button', { name: 'Novo usuário' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Novo usuário' })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar usuário' }))
    expect(within(dialogo).getByText('Informe o nome completo.')).toBeTruthy()
    fireEvent.change(campo(dialogo, 'Nome completo'), { target: { value: 'Júlia Araújo' } })
    fireEvent.change(campo(dialogo, 'E-mail'), { target: { value: 'julia.araujo@empresa.com.br' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar usuário' }))
    expect(
      await screen.findByText('Conta de Júlia Araújo criada (usuário juliaAraujo013).'),
    ).toBeTruthy()
    await waitFor(() => expect(linhas(tabela)).toHaveLength(total + 1))
    const nova = linhas(tabela).find((l) => l.textContent.includes('Júlia Araújo'))
    expect(nova.textContent).toContain('Não alocado')
  })

  it('cadastro com e-mail em uso mostra a recusa da API', async () => {
    abrirComo(U.renata, '/administracao/usuarios')
    fireEvent.click(await screen.findByRole('button', { name: 'Novo usuário' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Novo usuário' })
    fireEvent.change(campo(dialogo, 'Nome completo'), { target: { value: 'Camila Duarte' } })
    fireEvent.change(campo(dialogo, 'E-mail'), {
      target: { value: 'camila.duarte@empresa.com.br' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar usuário' }))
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
    const historico = db.historicoFluxo.length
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
    expect(db.historicoFluxo).toHaveLength(historico)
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
})

describe('Estrutura organizacional', () => {
  it('Central de Atendimento é protegida e não oferece inativação', async () => {
    abrirComo(U.renata, '/administracao/departamentos')
    const tabela = within(await regiao('Departamentos')).getByRole('table')
    expect(linhas(tabela)[0].textContent).toContain('Padrão')
    expect(desabilitado('Novo departamento')).toBe(true)

    fireEvent.click(screen.getByRole('link', { name: 'Detalhes de Central de Atendimento' }))
    await heading('Central de Atendimento')
    await regiao('Dados cadastrais')
    expect(screen.queryByRole('button', { name: /Inativar departamento/ })).toBeNull()
    expect(screen.getByText(/Departamento protegido:/)).toBeTruthy()
  })

  it('detalhes do departamento listam equipes e usuários associados', async () => {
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
    expect(desabilitado('Inativar departamento')).toBe(true)

    fireEvent.click(within(usuarios).getByRole('link', { name: 'Ver usuário Camila Duarte' }))
    expect(await heading('Camila Duarte')).toBeTruthy()
  })

  it('lista de equipes filtra por departamento e equipe padrão é protegida', async () => {
    abrirComo(U.renata, '/administracao/equipes')
    const tabela = within(await regiao('Equipes')).getByRole('table')
    expect(linhas(tabela)).toHaveLength(7)
    fireEvent.change(screen.getByRole('combobox', { name: 'Departamento' }), {
      target: { value: '3' },
    })
    expect(linhas(tabela).map((l) => within(l).getAllByRole('cell')[0].textContent)).toEqual([
      'ERP & Fiscal',
      'Acessos e Permissões',
    ])
    cleanup()

    abrirComo(U.renata, '/administracao/equipes/1')
    await heading('Triagem')
    const dados = await regiao('Dados estruturais e operacionais')
    expect(dados.textContent).toContain('Não se aplica (equipe da Central)')
    expect(screen.queryByRole('button', { name: /Inativar equipe/ })).toBeNull()
    expect(screen.getByText(/Equipe protegida:/)).toBeTruthy()
  })

  it('detalhes da equipe mostram membros e papel, sem histórico simulado', async () => {
    abrirComo(U.renata, '/administracao/equipes/3')
    const membros = await regiao('Membros da equipe')
    expect(membros.textContent).toContain('Bruno Santos · Supervisor')
    expect(membros.textContent).toContain('Camila Duarte · Atendente Técnico')
    expect(desabilitado('Inativar equipe')).toBe(true)
    expect(
      screen.getByRole('region', { name: 'Histórico de alocação e movimentação' }).textContent,
    ).toContain('Informação não disponível')
  })
})

describe('Perfis de acesso', () => {
  it('lista perfis com proteção e contas; permissões não são inventadas', async () => {
    abrirComo(U.renata, '/administracao/perfis')
    const lista = await screen.findByRole('list', { name: 'Lista de perfis' })
    const cards = within(lista).getAllByRole('article')
    expect(cards.map((c) => c.getAttribute('aria-label'))).toEqual([
      'Administrador',
      'Gerente',
      'Supervisor',
      'Atendente Técnico',
      'Atendente de Triagem',
    ])
    expect(within(cards[0]).getByText('Protegido')).toBeTruthy()
    expect(within(cards[2]).queryByText('Protegido')).toBeNull()
    expect(desabilitado('Novo perfil')).toBe(true)

    fireEvent.click(within(cards[2]).getByRole('link', { name: 'Permissões: Supervisor' }))
    expect(await heading('Permissões — Supervisor')).toBeTruthy()
    const modulos = screen.getByRole('list', { name: 'Módulos' })
    expect(
      within(modulos)
        .getAllByRole('listitem')
        .map((li) => li.firstChild.textContent),
    ).toEqual(['Visão Geral', 'Triagem', 'Demandas', 'Gerenciamento', 'Administração', 'Conta'])
    expect(within(modulos).getAllByText('Sem dados de permissões')).toHaveLength(6)
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(desabilitado('Salvar permissões')).toBe(true)
    expect(desabilitado('Inativar perfil')).toBe(true)
  })

  it('perfil protegido não pode ser inativado nem ter permissões editadas', async () => {
    abrirComo(U.renata, '/administracao/perfis/2/permissoes')
    expect(await heading('Permissões — Gerente')).toBeTruthy()
    await regiao('Resumo do perfil')
    expect(screen.queryByRole('button', { name: /Salvar permissões/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Inativar perfil/ })).toBeNull()
    expect(screen.getByText(/definidas pelo sistema e não podem ser editadas/)).toBeTruthy()
  })

  it('perfil inexistente mostra estado de erro', async () => {
    abrirComo(U.renata, '/administracao/perfis/99/permissoes')
    expect(await screen.findByText('Perfil não encontrado')).toBeTruthy()
  })
})

describe('Status e Auditoria', () => {
  it('status de Ticket e de Demanda separados, sem operações', async () => {
    abrirComo(U.renata, '/administracao/status')
    const tickets = await regiao('Status de Ticket')
    const demandas = screen.getByRole('region', { name: 'Status de Demanda' })
    expect(within(tickets).getAllByRole('listitem')).toHaveLength(8)
    expect(within(demandas).getAllByRole('listitem')).toHaveLength(8)
    expect(demandas.textContent).toContain('Pendente em atendimento')
    expect(within(tickets).getAllByText('Finalizador')).toHaveLength(2)
    expect(desabilitado('Novo status')).toBe(true)
    expect(screen.getByText(/P-11/)).toBeTruthy()
  })

  it('auditoria sem fonte de dados mostra estado informativo, sem eventos', async () => {
    abrirComo(U.renata, '/administracao/auditoria')
    expect(await screen.findByText('Auditoria ainda não integrada')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
    for (const nome of ['Período', 'Tipo de evento', 'Módulo']) {
      expect(screen.getByRole('combobox', { name: nome }).disabled).toBe(true)
    }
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
