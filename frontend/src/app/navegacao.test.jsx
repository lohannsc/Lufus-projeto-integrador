// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import ToastProvider from '@/components/ui/ToastProvider'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'
import SessionProvider from '@/app/session/SessionProvider'
import { getDb } from '@/mocks/db'
import { U } from '@/test/fixtures'

/*
 * Navegação conforme as permissões (PA-12): o menu exibe só as áreas
 * acessíveis, o grupo Recursos (Wiki e Ajuda) vale para os seis perfis e os
 * guards das rotas continuam protegendo o acesso direto pela URL.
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
const itensDe = (nome) =>
  within(screen.getByRole('navigation', { name: nome }))
    .getAllByRole('link')
    // Rótulo do item (o ícone é decorativo e fica fora do nome acessível).
    .map((link) => link.lastChild.textContent)

beforeEach(() => {
  window.scrollTo = () => {}
  sessionStorage.clear()
  localStorage.clear()
})
afterEach(cleanup)

const OPERACIONAIS = ['Visão Geral', 'Triagem', 'Demandas', 'Gerenciamento']
const PERFIS = [
  ['Administrador', U.renata, [...OPERACIONAIS, 'Administração']],
  ['Gerente', U.helena, OPERACIONAIS],
  ['Supervisor', U.bruno, OPERACIONAIS],
  ['Atendente Técnico', U.camila, OPERACIONAIS],
  ['Atendente de Triagem', U.lucas, OPERACIONAIS],
  ['Usuário não alocado', U.beatriz, ['Visão Geral']],
]

describe('menu lateral conforme as permissões', () => {
  it.each(PERFIS)(
    '%s: só as áreas acessíveis, sem cadeados, e o grupo Recursos',
    async (_perfil, id, areas) => {
      entrarComo(id)
      renderApp('/wiki')
      await heading('Wiki')
      expect(itensDe('Menu do sistema')).toEqual(areas)
      expect(screen.queryByText('(bloqueado)')).toBeNull()
      expect(document.querySelector('[aria-disabled="true"]')).toBeNull()
      expect(itensDe('Recursos')).toEqual(['Wiki', 'Ajuda'])
      const wiki = screen.getByRole('link', { name: 'Wiki' })
      expect(wiki.getAttribute('href')).toBe('/wiki')
      expect(wiki.getAttribute('aria-current')).toBe('page')
      expect(screen.getByRole('link', { name: 'Ajuda' }).getAttribute('href')).toBe('/ajuda')
    },
  )

  it('Recursos fica abaixo da navegação principal e acima do painel de SLA', async () => {
    entrarComo(U.lucas)
    renderApp('/ajuda')
    await heading('Ajuda')
    const menu = screen.getByRole('navigation', { name: 'Menu do sistema' })
    const recursos = screen.getByRole('navigation', { name: 'Recursos' })
    const sla = screen.getByText('Horário comercial SLA')
    const SEGUE = Node.DOCUMENT_POSITION_FOLLOWING
    expect(menu.compareDocumentPosition(recursos) & SEGUE).toBeTruthy()
    expect(recursos.compareDocumentPosition(sla) & SEGUE).toBeTruthy()
    expect(within(recursos).getByText('Recursos')).toBeTruthy()
  })
})

describe('rotas continuam protegidas', () => {
  it.each([
    ['Usuário não alocado', U.beatriz, '/triagem'],
    ['Usuário não alocado', U.beatriz, '/demandas'],
    ['Usuário não alocado', U.beatriz, '/gerenciamento/consulta/tickets'],
    ['Atendente de Triagem', U.lucas, '/administracao/usuarios'],
    ['Gerente', U.helena, '/administracao/usuarios'],
  ])('%s em %s pela URL: Acesso negado', async (_perfil, id, path) => {
    entrarComo(id)
    const router = renderApp(path)
    expect(await heading('Acesso negado')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/acesso-negado')
  })

  it.each(['/wiki', '/ajuda', '/conta/perfil', '/conta/senha', '/conta/configuracoes'])(
    'sem sessão, %s leva ao login',
    async (path) => {
      const router = renderApp(path)
      expect(await heading('Login')).toBeTruthy()
      expect(router.state.location.pathname).toBe('/login')
    },
  )
})

describe('Wiki e Ajuda', () => {
  it.each(PERFIS)('%s acessa a Wiki, a Ajuda, Meu Perfil e Alterar senha', async (_p, id) => {
    entrarComo(id)
    const router = renderApp('/wiki')
    await heading('Wiki')
    expect(screen.getByText('Em breve')).toBeTruthy()

    await router.navigate('/ajuda')
    await heading('Ajuda')
    expect(screen.getByRole('region', { name: 'Orientações por perfil' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Contato do suporte' })).toBeTruthy()

    await router.navigate('/conta/perfil')
    expect(await heading('Meu Perfil')).toBeTruthy()
    await router.navigate('/conta/senha')
    expect(await heading('Alterar senha')).toBeTruthy()
  })

  it('Wiki: somente o estado vazio, sem artigos', async () => {
    entrarComo(U.camila)
    renderApp('/wiki')
    await heading('Wiki')
    const wiki = screen.getByRole('region', { name: 'Wiki' })
    expect(within(wiki).getByText('Em breve')).toBeTruthy()
    expect(within(wiki).queryAllByRole('link')).toEqual([])
    expect(within(wiki).queryAllByRole('listitem')).toEqual([])
  })

  it('Ajuda: orientações por perfil abrem no perfil da sessão e permitem consultar os demais', async () => {
    entrarComo(U.camila)
    renderApp('/ajuda')
    await heading('Ajuda')
    const orientacoes = screen.getByRole('region', { name: 'Orientações por perfil' })
    const perfis = within(orientacoes)
      .getByRole('navigation', { name: 'Perfis' })
      .querySelectorAll('button')
    expect([...perfis].map((b) => b.textContent)).toEqual([
      'Padrão / Não alocado',
      'Atendente Técnico',
      'Central de Triagem',
      'Supervisor',
      'Gerente',
      'Administrador',
    ])
    // Camila é Atendente Técnica: a página abre nas orientações do perfil dela.
    const atual = within(orientacoes).getByRole('region', {
      name: 'Orientações: Atendente Técnico',
    })
    expect(within(atual).getByText('Seu perfil')).toBeTruthy()
    fireEvent.click(within(orientacoes).getByRole('button', { name: 'Gerente' }))
    const gerente = within(orientacoes).getByRole('region', { name: 'Orientações: Gerente' })
    expect(gerente.textContent).toContain('Alocação')
    expect(within(gerente).queryByText('Seu perfil')).toBeNull()
  })

  it.each([
    ['Não alocado', U.beatriz, 'Padrão / Não alocado'],
    ['Administrador', U.renata, 'Administrador'],
    ['Triagem', U.lucas, 'Central de Triagem'],
  ])('Ajuda: %s vê as próprias orientações em destaque', async (_p, id, nome) => {
    entrarComo(id)
    renderApp('/ajuda')
    await heading('Ajuda')
    const atual = screen.getByRole('region', { name: `Orientações: ${nome}` })
    expect(within(atual).getByText('Seu perfil')).toBeTruthy()
  })

  it('Ajuda: fluxo operacional, FAQ para Não alocados e somente o e-mail institucional', async () => {
    entrarComo(U.beatriz)
    renderApp('/ajuda')
    await heading('Ajuda')
    const fluxo = screen.getByRole('region', { name: 'Fluxo operacional' })
    expect(
      within(fluxo)
        .getAllByRole('listitem')
        .map(
          (li) =>
            within(li).getByText(/^(Ticket|Triagem|Demanda|Validação|Encerramento)$/).textContent,
        ),
    ).toEqual(['Ticket', 'Triagem', 'Demanda', 'Validação', 'Encerramento'])
    expect(fluxo.textContent).toContain('Ticket → Triagem → Demanda → Validação → Encerramento')

    const faq = screen.getByRole('region', { name: 'Perguntas frequentes' })
    const naoAlocado = within(faq)
      .getByText(/apareço como "Não alocado"/)
      .closest('details')
    expect(naoAlocado.textContent).toContain('solicite a alocação ao Gerente')
    expect(naoAlocado.textContent).toContain('solicite a liberação ao Administrador')

    // Contato único: o e-mail institucional configurado na Operação (seed).
    const contato = screen.getByRole('region', { name: 'Contato do suporte' })
    const email = getDb().operacao.email_atendimento
    const link = await within(contato).findByRole('link', { name: email })
    expect(link.getAttribute('href')).toBe(`mailto:${email}`)
    expect(within(contato).getAllByRole('link')).toHaveLength(1)

    // Nenhum canal paralelo: sem formulário, campos, chat, telefone ou abertura de Ticket.
    const pagina = screen.getByRole('main')
    expect(pagina.querySelector('form, input, textarea, select')).toBeNull()
    expect(
      [...pagina.querySelectorAll('a[href]')].filter((a) =>
        /^(tel:|https?:)/.test(a.getAttribute('href')),
      ),
    ).toEqual([])
    expect(pagina.textContent).not.toMatch(
      /WhatsApp|telefone|chat|Abrir (Ticket|chamado)|Novo Ticket/i,
    )
    expect(
      within(pagina).queryByRole('button', { name: /Abrir (Ticket|chamado)|Enviar|Novo Ticket/i }),
    ).toBeNull()
    // Nenhum outro endereço de e-mail na página.
    expect(pagina.textContent.match(/@/g)).toHaveLength(1)
  })

  it('Ajuda: contato institucional só é exibido quando o e-mail da Operação é válido', async () => {
    const { contatoInstitucional } = await import('@/features/recursos/canaisAtendimento')
    expect(contatoInstitucional({ email_atendimento: ' suporte@empresa.com.br ' })).toEqual({
      valor: 'suporte@empresa.com.br',
      href: 'mailto:suporte@empresa.com.br',
    })
    for (const email_atendimento of [null, '', '   ', 'sem-arroba']) {
      expect(contatoInstitucional({ email_atendimento })).toBeNull()
    }
    expect(contatoInstitucional(null)).toBeNull()
  })
})
