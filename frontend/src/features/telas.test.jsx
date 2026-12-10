// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import ToastProvider from '@/components/ui/ToastProvider'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'
import SessionProvider from '@/app/session/SessionProvider'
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
    expect(await heading('Visão Geral — Atendente Técnico')).toBeTruthy()
  })
})

describe('Meu Perfil e alteração de senha', () => {
  it('exibe os dados da conta e salva o nome pelo serviço existente', async () => {
    entrarComo(U.camila)
    renderApp('/conta/perfil')
    await heading('Meu Perfil')

    const info = screen.getByRole('region', { name: 'Informações profissionais e da conta' })
    expect(within(info).getByText('camila.duarte@empresa.com.br')).toBeTruthy()
    // Perfil de acesso e função operacional.
    expect(within(info).getAllByText('Atendente Técnico', { selector: 'dd' })).toHaveLength(2)
    expect(within(info).getByText('Infraestrutura & Redes')).toBeTruthy()
    expect(await within(info).findByText('Tecnologia da Informação')).toBeTruthy()
    // Cartões sem fonte de dados usam o mesmo estado informativo das demais telas.
    expect(screen.getAllByText('Informação não disponível')).toHaveLength(2)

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

  it('abre Alterar senha pelo cartão Segurança e volta pelo breadcrumb', async () => {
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
