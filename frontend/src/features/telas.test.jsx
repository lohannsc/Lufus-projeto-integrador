// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import ToastProvider from '@/components/ui/ToastProvider'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'
import SessionProvider from '@/app/session/SessionProvider'
import { getDb } from '@/mocks/db'
import { U } from '@/test/fixtures'

/*
 * Telas de autenticação e conta (somente interface): renderização,
 * navegação entre as telas e validações visuais dos formulários. A conta usa
 * a sessão simulada e o serviço de Meu Perfil da Etapa 4.
 */

const STORAGE = 'lufus.demo.session'

function renderApp(path) {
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

const entrarComo = (userId) =>
  sessionStorage.setItem(STORAGE, JSON.stringify({ status: 'active', userId }))
const heading = (name) => screen.findByRole('heading', { level: 1, name })
// Rótulos de campos obrigatórios terminam com " *".
const campo = (label) => screen.getByLabelText((texto) => texto.replace(/\s*\*$/, '') === label)
const type = (label, value) => fireEvent.change(campo(label), { target: { value } })
const click = (name) => fireEvent.click(screen.getByRole('button', { name }))
const link = (name) => fireEvent.click(screen.getByRole('link', { name }))

beforeEach(() => {
  window.scrollTo = () => {} // ScrollRestoration; não implementado no jsdom
  sessionStorage.clear()
})
afterEach(cleanup)

describe('telas de autenticação', () => {
  it('login: campos, visibilidade da senha e mensagem de campos vazios', async () => {
    renderApp('/login')
    await heading('Login')
    expect(screen.getByLabelText('Lembrar de mim')).toBeTruthy()

    const senha = screen.getByLabelText('Senha')
    expect(senha.type).toBe('password')
    click('Mostrar senha')
    expect(senha.type).toBe('text')

    click('Entrar')
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Preencha usuário e senha para entrar.',
    )
    type('Usuário', 'camilaDuarte005')
    type('Senha', 'qualquer')
    click('Entrar')
    // Em teste a sessão é a de demonstração: o login real não é tentado.
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Modo simulado: utilize o seletor DEV ou volte ao modo real.',
      ),
    )
    expect(sessionStorage.getItem(STORAGE)).toBeNull()
  })

  it('navega entre login, recuperação e volta', async () => {
    renderApp('/login')
    await heading('Login')
    link('Esqueceu a senha?')
    await heading('Recuperar senha')
    click('Enviar link')
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Informe seu usuário para continuar.',
    )
    link('Voltar para o login')
    expect(await heading('Login')).toBeTruthy()
  })

  it('primeiro acesso: campos, requisitos exibidos como pendentes e retorno ao login', async () => {
    renderApp('/primeiro-acesso/exemplo')
    await heading('Primeiro acesso')
    type('Nova senha', 'Senha#2026')
    type('Confirmar nova senha', 'outra')
    for (const item of ['8+ caracteres', 'Maiúscula, número e símbolo']) {
      expect(screen.getByText(item).closest('li').textContent).toContain('(pendente)')
    }
    click('Ativar conta')
    // A ativação por link ainda não é oferecida pelo backend.
    expect((await screen.findByRole('alert')).textContent).toBe(
      'O backend ainda não oferece ativação ou redefinição por link.',
    )
    link('Voltar para o login')
    expect(await heading('Login')).toBeTruthy()
  })

  it('redefinição: campos, visibilidade e requisitos exibidos', async () => {
    renderApp('/redefinir-senha/exemplo')
    await heading('Cadastrar nova senha')
    const nova = screen.getByLabelText('Nova senha')
    click('Mostrar ou ocultar nova senha')
    expect(nova.type).toBe('text')
    for (const item of ['8+ caract.', '1 maiúscula', '1 número', '1 símbolo']) {
      expect(screen.getByText(item).closest('li').textContent).toContain('(pendente)')
    }
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeTruthy()
  })

  it('sessão expirada oferece o retorno ao login', async () => {
    sessionStorage.setItem(STORAGE, JSON.stringify({ status: 'expired', userId: U.camila }))
    renderApp('/')
    expect(await heading('Sua sessão expirou')).toBeTruthy()
    link('Voltar para o login')
    expect(await heading('Login')).toBeTruthy()
  })

  it('com sessão ativa, o login leva à Visão Geral', async () => {
    entrarComo(U.camila)
    renderApp('/login')
    expect(await heading('Oi, Camila Duarte')).toBeTruthy()
  })
})

describe('Meu Perfil e alteração de senha', () => {
  it('exibe os dados da conta e salva o nome pelo serviço existente', async () => {
    entrarComo(U.camila)
    renderApp('/conta/perfil')
    await heading('Meu Perfil')

    const info = screen.getByRole('region', { name: 'Informações profissionais e da conta' })
    expect(within(info).getByText('camila.duarte@empresa.com.br')).toBeTruthy()
    // Função operacional na grade; perfil de acesso no badge ao lado do nome.
    expect(within(info).getByText('Atendente Técnico', { selector: 'dd' })).toBeTruthy()
    expect(within(info).getAllByText('Atendente Técnico')).toHaveLength(2)
    expect(within(info).getByText('03/02/2025')).toBeTruthy()
    expect(within(info).getByText('Infraestrutura & Redes')).toBeTruthy()
    expect(await within(info).findByText('Tecnologia da Informação')).toBeTruthy()
    expect(screen.queryByLabelText('Nome completo (editável)')).toBeNull()

    click('Editar')
    expect(screen.getByRole('button', { name: 'Alterar foto de perfil' })).toBeTruthy()
    expect(screen.getByLabelText('Selecionar foto de perfil').type).toBe('file')
    type('Nome completo (editável)', 'C')
    click('Salvar alterações')
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Informe um nome completo válido antes de salvar.',
    )

    type('Nome completo (editável)', 'Camila Duarte Lima')
    click('Salvar alterações')
    expect(await screen.findByText('Alterações do perfil salvas com sucesso.')).toBeTruthy()
    // Cabeçalho (identificação do usuário), rodapé da barra lateral e cartão do perfil.
    await waitFor(() => expect(screen.getAllByText('Camila Duarte Lima')).toHaveLength(3))
  })

  const DESEMPENHO = [
    'Desenvolvimento Mensal',
    'Evolução de Demandas & SLA',
    'Tempo médio de atendimento',
    'Atividades Recentes',
    'Resumo do Dia',
    'Demandas Atendidas',
    'Estatísticas dos Serviços',
  ]
  const secoes = () => within(screen.getByRole('navigation', { name: 'Seções do perfil' }))
  const abas = () =>
    secoes()
      .getAllByRole('link')
      .map((a) => a.lastChild.textContent)

  it.each([
    ['Supervisor', U.bruno],
    ['Atendente de Triagem', U.lucas],
    ['Atendente Técnico', U.camila],
  ])('%s: desempenho individual, Estatísticas e Histórico', async (_perfil, id) => {
    entrarComo(id)
    renderApp('/conta/perfil')
    await heading('Meu Perfil')
    for (const nome of DESEMPENHO) {
      expect(await screen.findByRole('region', { name: nome })).toBeTruthy()
    }
    expect(abas()).toEqual(['Meu Perfil', 'Estatísticas', 'Histórico'])

    link('Ver estatísticas completas')
    expect(await screen.findByRole('region', { name: 'Atendidas por serviço' })).toBeTruthy()
    fireEvent.click(secoes().getByRole('link', { name: 'Histórico' }))
    expect(await screen.findByRole('region', { name: 'Histórico de atividades' })).toBeTruthy()
  })

  it('Técnico: os números vêm das próprias demandas', async () => {
    entrarComo(U.camila)
    renderApp('/conta/perfil')
    const card = await screen.findByRole('region', { name: 'Demandas Atendidas' })
    const validadas = getDb().demandas.filter(
      (d) => d.id_usuario_responsavel === U.camila && d.id_status_demanda === 6,
    ).length
    expect(validadas).toBeGreaterThan(0)
    expect(within(card).getByText('Total acumulado').nextSibling.textContent).toBe(
      String(validadas),
    )
    // Tempo médio por mês: meses sem demandas atendidas não recebem valor inventado.
    const tempo = screen.getByRole('img', { name: /^Tempo médio de atendimento: / })
    expect(tempo.getAttribute('aria-label')).toContain('sem dados')
  })

  it.each([
    ['Administrador', U.renata],
    ['Gerente', U.helena],
  ])('%s: identidade, histórico da conta e segurança, sem desempenho', async (_perfil, id) => {
    entrarComo(id)
    renderApp('/conta/perfil?aba=estatisticas')
    await heading('Meu Perfil')
    expect(await screen.findByRole('region', { name: 'Histórico da conta' })).toBeTruthy()
    expect(
      screen.getByRole('region', { name: 'Informações profissionais e da conta' }),
    ).toBeTruthy()
    const seguranca = screen.getByRole('region', { name: 'Segurança da conta' })
    expect(within(seguranca).getByRole('link', { name: 'Alterar senha' })).toBeTruthy()
    for (const nome of DESEMPENHO) expect(screen.queryByRole('region', { name: nome })).toBeNull()
    expect(abas()).toEqual(['Meu Perfil', 'Histórico'])
  })

  it('abre Alterar senha e volta pelo breadcrumb', async () => {
    entrarComo(U.camila)
    renderApp('/conta/perfil')
    await heading('Meu Perfil')
    link('Alterar senha')
    expect(await heading('Alterar senha')).toBeTruthy()

    for (const label of ['Senha atual', 'Nova senha', 'Confirmar nova senha']) {
      expect(campo(label).type).toBe('password')
    }
    expect(screen.getByText('A senha deve conter:')).toBeTruthy()
    expect(
      screen.getByRole('complementary', { name: 'Requisitos de segurança' }).textContent,
    ).toContain('Após a alteração, todas as sessões são revogadas.')
    click('Aplicar alterações')
    // Na sessão de demonstração, a alteração não é enviada à API.
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Alteração de senha disponível apenas em sessão real.',
    )

    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('link', {
        name: 'Meu Perfil',
      }),
    )
    expect(await heading('Meu Perfil')).toBeTruthy()
  })

  it('Cancelar volta para Meu Perfil', async () => {
    entrarComo(U.camila)
    renderApp('/conta/senha')
    await heading('Alterar senha')
    link('Cancelar')
    expect(await heading('Meu Perfil')).toBeTruthy()
  })

  it('sem sessão, as telas da conta levam ao login', async () => {
    renderApp('/conta/senha')
    expect(await heading('Login')).toBeTruthy()
  })
})
