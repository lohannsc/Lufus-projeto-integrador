// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import ToastProvider from '@/components/ui/ToastProvider'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'
import SessionProvider from '@/app/session/SessionProvider'
import { CanaisAtendimento } from '@/features/recursos/AjudaPage'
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
    expect(screen.getByRole('region', { name: 'Canais de atendimento' })).toBeTruthy()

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

  it('Ajuda: sem canais definidos, não exibe contatos', async () => {
    entrarComo(U.beatriz)
    renderApp('/ajuda')
    await heading('Ajuda')
    const ajuda = screen.getByRole('region', { name: 'Canais de atendimento' })
    expect(within(ajuda).getByText('Em breve')).toBeTruthy()
    expect(within(ajuda).queryAllByRole('link')).toEqual([])
    expect(ajuda.textContent).not.toMatch(/@|suporte@|\(\d{2}\)|08h às 18h/)
  })

  it('Ajuda: preparada para exibir os canais quando forem definidos (PA-11)', () => {
    // Dados artificiais, apenas para o teste: a Ajuda real continua sem canais.
    render(
      <CanaisAtendimento
        canais={[
          { id: 'a', tipo: 'email', valor: ' canal@teste.invalid ' },
          {
            id: 'b',
            tipo: 'telefone',
            valor: '(00) 0000-0000',
            rotulo: 'Plantão',
            descricao: 'Detalhe B',
          },
          { id: 'c', tipo: 'whatsapp', valor: 'não autorizado' },
          { id: 'd', tipo: 'email', valor: '   ' },
        ]}
        horario="Horário de teste"
      />,
    )
    const itens = screen.getAllByRole('listitem')
    expect(itens.map((item) => item.textContent)).toEqual([
      'mailE-mailcanal@teste.invalid',
      'callPlantão(00) 0000-0000Detalhe B',
    ])
    expect(screen.getByRole('link', { name: 'canal@teste.invalid' }).getAttribute('href')).toBe(
      'mailto:canal@teste.invalid',
    )
    expect(screen.getByRole('link', { name: '(00) 0000-0000' }).getAttribute('href')).toBe(
      'tel:0000000000',
    )
    expect(screen.getByText('Horário de atendimento:').parentElement.textContent).toBe(
      'Horário de atendimento: Horário de teste',
    )
    expect(screen.queryByText('Em breve')).toBeNull()
  })

  it('Ajuda: canais incompletos ou de tipo não autorizado não são apresentados', () => {
    render(<CanaisAtendimento canais={[{ id: 'x', tipo: 'chat', valor: 'x' }]} horario="H" />)
    expect(screen.getByText('Em breve')).toBeTruthy()
    expect(screen.queryAllByRole('listitem')).toEqual([])
    expect(screen.queryByText('Horário de atendimento:')).toBeNull()
  })

  it('Ajuda real: nenhum canal nem horário definidos até a PA-11', async () => {
    const dados = await import('@/features/recursos/canaisAtendimento')
    expect(dados.CANAIS_ATENDIMENTO).toEqual([])
    expect(dados.HORARIO_ATENDIMENTO).toBeNull()
    expect(Object.keys(dados.TIPOS_CANAL)).toEqual(['email', 'telefone'])
  })
})
