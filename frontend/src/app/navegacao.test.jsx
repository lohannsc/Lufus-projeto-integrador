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
 * Navegação conforme as permissões (PA-12): o menu exibe só as áreas
 * acessíveis (itens sem permissão são omitidos), Wiki e Ajuda ficam no rodapé
 * da área de trabalho para os seis perfis e os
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

/*
 * Matriz de acesso (PA-12), escrita por extenso e sem usar AREAS_POR_PAPEL:
 * o teste confere a tabela do código, não a repete.
 */
const ROTULOS = {
  '/triagem': 'Triagem',
  '/demandas': 'Atendimento',
  '/consulta': 'Consulta',
  '/gerenciamento': 'Gerenciamento',
  '/administracao': 'Administração',
}
const MATRIZ = [
  ['Administrador', U.renata, [], ['Administração']],
  ['Gerente', U.helena, ['Triagem', 'Atendimento', 'Consulta'], ['Gerenciamento']],
  ['Supervisor de Equipe', U.bruno, ['Atendimento', 'Consulta'], ['Gerenciamento']],
  ['Supervisor de Departamento', U.carlos, ['Atendimento', 'Consulta'], ['Gerenciamento']],
  ['Atendente de Triagem', U.lucas, ['Triagem', 'Atendimento', 'Consulta'], []],
  ['Atendente Técnico', U.camila, ['Atendimento', 'Consulta'], []],
  ['Usuário não alocado', U.beatriz, [], []],
]
const PERFIS = MATRIZ.map(([perfil, id, navegacao, gestao]) => [
  perfil,
  id,
  ['Visão Geral', ...navegacao, ...gestao],
])

describe('menu lateral conforme as permissões', () => {
  it.each(PERFIS)(
    '%s: só as áreas acessíveis, sem cadeados; Wiki e Ajuda no rodapé',
    async (_perfil, id, areas) => {
      entrarComo(id)
      renderApp('/wiki')
      await heading('Wiki')
      expect(itensDe('Menu do sistema')).toEqual(areas)
      expect(screen.queryByText('(bloqueado)')).toBeNull()
      expect(document.querySelector('[aria-disabled="true"]')).toBeNull()
      expect(screen.queryByRole('navigation', { name: 'Recursos' })).toBeNull()
      const barra = screen.getByRole('complementary', { name: 'Navegação principal' })
      expect(within(barra).queryByRole('link', { name: /wiki|ajuda/i })).toBeNull()
      const rodape = screen.getByRole('navigation', { name: 'Links do rodapé' })
      expect(within(rodape).getByRole('link', { name: 'Abrir a Wiki' }).getAttribute('href')).toBe(
        '/wiki',
      )
      expect(within(rodape).getByRole('link', { name: 'Abrir a Ajuda' }).getAttribute('href')).toBe(
        '/ajuda',
      )
    },
  )

  it('links de Wiki e Ajuda do rodapé ficam antes do horário comercial do SLA', async () => {
    entrarComo(U.lucas)
    renderApp('/ajuda')
    await heading('Ajuda')
    const rodape = screen.getByRole('navigation', { name: 'Links do rodapé' })
    const sla = screen.getByText('Horário comercial SLA')
    expect(rodape.compareDocumentPosition(sla) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

describe('matriz de acesso por perfil (PA-12)', () => {
  // Rotas internas de cada área, além da entrada.
  const INTERNAS = {
    '/triagem': [
      '/triagem/minha-fila',
      '/triagem/validacao',
      '/triagem/vencida',
      '/triagem/tickets/1',
    ],
    '/demandas': ['/demandas/equipe', '/demandas/1'],
    '/consulta': ['/consulta?aba=equipes', '/consulta/tickets/1'],
    '/gerenciamento': [
      '/gerenciamento/alocacoes',
      '/gerenciamento/equipes/3',
      '/gerenciamento/relatorios',
      '/gerenciamento/configuracoes/sla',
      '/gerenciamento/operacional/alocacoes', // caminho antigo
    ],
    '/administracao': [
      '/administracao/usuarios',
      '/administracao/perfis',
      '/administracao/auditoria',
      '/administracao/perfis/3/permissoes', // caminho antigo
    ],
  }

  it.each(MATRIZ)('%s: itens exatos do menu, por bloco', async (_perfil, id, navegacao, gestao) => {
    entrarComo(id)
    renderApp('/')
    const menu = await screen.findByRole('navigation', { name: 'Menu do sistema' })
    const blocos = within(menu)
      .getAllByRole('list')
      .map((lista) =>
        within(lista)
          .getAllByRole('link')
          .map((link) => link.lastChild.textContent),
      )
    expect(blocos).toEqual([['Visão Geral', ...navegacao], ...(gestao.length ? [gestao] : [])])
  })

  it.each(MATRIZ)(
    '%s: URLs proibidas levam a /acesso-negado e as permitidas abrem',
    async (_perfil, id, navegacao, gestao) => {
      entrarComo(id)
      for (const [base, rotulo] of Object.entries(ROTULOS)) {
        const permitida = [...navegacao, ...gestao].includes(rotulo)
        for (const path of permitida ? [base] : [base, ...INTERNAS[base]]) {
          const router = renderApp(path)
          if (permitida) {
            await screen.findByRole('navigation', { name: 'Menu do sistema' })
            expect(router.state.location.pathname).toMatch(new RegExp(`^${base}`))
            expect(screen.queryByRole('heading', { name: 'Acesso negado' })).toBeNull()
          } else {
            await heading('Acesso negado')
            expect(router.state.location.pathname, path).toBe('/acesso-negado')
          }
          cleanup()
        }
      }
    },
    20000,
  )

  it.each([
    ['Atendente Técnico', 4],
    ['Supervisor', 3],
    ['Gerente', 2],
    ['Atendente de Triagem', 5],
    ['sem função', null],
  ])('perfil Administrador prevalece sobre a função: %s', async (_funcao, idFuncao) => {
    const conta = getDb().usuarios.find((u) => u.id_usuario === U.camila)
    conta.ids_perfil_acesso = [4, 1]
    conta.id_funcao_operacional = idFuncao
    entrarComo(U.camila)
    const router = renderApp('/')
    await screen.findByRole('navigation', { name: 'Menu do sistema' })
    expect(itensDe('Menu do sistema')).toEqual(['Visão Geral', 'Administração'])
    for (const path of ['/triagem', '/demandas', '/consulta', '/gerenciamento']) {
      await router.navigate(path)
      await waitFor(() => expect(router.state.location.pathname, path).toBe('/acesso-negado'))
      await heading('Acesso negado')
      await router.navigate('/')
    }
  })

  it('perfil Gerente sem função tem o acesso do Gerente; os demais perfis não alocam', async () => {
    const conta = getDb().usuarios.find((u) => u.id_usuario === U.beatriz)
    conta.ids_perfil_acesso = [2]
    entrarComo(U.beatriz)
    renderApp('/wiki')
    await heading('Wiki')
    expect(itensDe('Menu do sistema')).toEqual(PERFIS[1][2])
    cleanup()
    conta.ids_perfil_acesso = [3, 5]
    renderApp('/wiki')
    await heading('Wiki')
    expect(itensDe('Menu do sistema')).toEqual(['Visão Geral'])
  })

  it('o cabeçalho da página proibida não é exibido antes do bloqueio', async () => {
    const titulos = new Set()
    const observador = new MutationObserver(() =>
      titulos.add(document.querySelector('h1')?.textContent),
    )
    observador.observe(document.body, { childList: true, subtree: true })
    entrarComo(U.camila)
    renderApp('/triagem/minha-fila')
    await heading('Acesso negado')
    observador.disconnect()
    expect([...titulos].filter(Boolean)).toEqual(['Acesso negado'])
  })

  it.each([
    ['Supervisor', U.bruno],
    ['Atendente Técnico', U.camila],
  ])('%s abre o Ticket pela Consulta, somente leitura', async (_perfil, id) => {
    entrarComo(id)
    const router = renderApp('/consulta')
    const [link] = await screen.findAllByRole('link', { name: /^Ver detalhes de TK-/ })
    fireEvent.click(link)
    expect(await heading(/^TK-\d+ — /)).toBeTruthy()
    expect(router.state.location.pathname).toMatch(/^\/consulta\/tickets\/\d+$/)
    expect(screen.queryByRole('button', { name: /^(Encerrar|Cancelar) ticket/ })).toBeNull()
    // Nenhum link da página leva à área bloqueada.
    expect(document.querySelector('a[href^="/triagem"]')).toBeNull()
  })

  it('Consulta › Departamentos só oferece "Acessar Triagem" a quem tem a área', async () => {
    entrarComo(U.bruno)
    renderApp('/consulta?aba=departamentos')
    await screen.findByRole('heading', { name: 'Central de Triagem' })
    expect(screen.queryByRole('link', { name: 'Acessar Triagem' })).toBeNull()
    cleanup()
    entrarComo(U.lucas)
    renderApp('/consulta?aba=departamentos')
    expect(await screen.findByRole('link', { name: 'Acessar Triagem' })).toBeTruthy()
  })
})

describe('rotas continuam protegidas', () => {
  it.each([
    ['Usuário não alocado', U.beatriz, '/triagem'],
    ['Usuário não alocado', U.beatriz, '/demandas'],
    ['Usuário não alocado', U.beatriz, '/consulta'],
    ['Usuário não alocado', U.beatriz, '/gerenciamento/alocacoes'],
    ['Atendente Técnico', U.camila, '/gerenciamento/alocacoes'],
    ['Atendente de Triagem', U.lucas, '/gerenciamento/configuracoes/sla'],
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
    expect([...perfis].map((b) => b.lastChild.textContent)).toEqual([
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

describe('Consulta unificada', () => {
  const aba = (nome) => screen.findByRole('button', { name: new RegExp(`^${nome}`) })
  const codigos = (nome) =>
    within(screen.getByRole('list', { name: nome }))
      .getAllByRole('article')
      .map((card) => card.getAttribute('aria-label'))

  it('Triagem: abas Tickets e Demandas, filtros e Nova demanda na aba Demandas', async () => {
    entrarComo(U.lucas)
    const router = renderApp('/consulta')
    await heading('Consulta')
    const menu = screen.getByRole('navigation', { name: 'Menu do sistema' })
    expect(
      within(menu)
        .getByRole('link', { name: /Consulta/ })
        .getAttribute('href'),
    ).toBe('/consulta')

    expect((await aba('Tickets')).getAttribute('aria-pressed')).toBe('true')
    expect(codigos('Tickets encontrados')).toContain('TK-2483')
    expect(screen.queryByRole('button', { name: 'Nova demanda' })).toBeNull()
    // Tickets nascem de e-mails (PA-3.1): não há criação manual de Ticket.
    expect(screen.queryByRole('button', { name: /Novo ticket/i })).toBeNull()

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar tickets' }), {
      target: { value: 'TK-2483' },
    })
    expect(codigos('Tickets encontrados')).toEqual(['TK-2483'])

    fireEvent.click(await aba('Demandas'))
    expect(screen.getByRole('button', { name: 'Nova demanda' })).toBeTruthy()
    expect(codigos('Demandas encontradas')).toContain('DM-7804')
    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por situação do SLA' }), {
      target: { value: 'vencido' },
    })
    expect(screen.getByRole('combobox', { name: 'Filtrar por situação do SLA' }).value).toBe(
      'vencido',
    )

    fireEvent.click(await aba('Tickets'))
    fireEvent.click(screen.getByRole('link', { name: 'Ver detalhes de TK-2483' }))
    expect(await heading(/^TK-2483 — /)).toBeTruthy()
    expect(router.state.location.pathname).toMatch(/^\/triagem\/tickets\/\d+$/)
  })

  it('Técnico: vê todos os tickets e demandas, sem Nova demanda, e abre os detalhes', async () => {
    entrarComo(U.camila)
    const router = renderApp('/consulta')
    await heading('Consulta')
    expect(screen.getByText('Tickets e demandas da operação, com busca e filtros.')).toBeTruthy()
    await screen.findByRole('list', { name: 'Tickets encontrados' })
    expect(codigos('Tickets encontrados')).toHaveLength(getDb().tickets.length)
    fireEvent.click(await aba('Demandas'))
    const demandas = codigos('Demandas encontradas')
    expect(demandas).toHaveLength(getDb().demandas.filter((d) => d.encaminhada !== false).length)
    expect(demandas).toContain('DM-7814')
    expect(demandas).toContain('DM-7804') // outra equipe
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Nova demanda' })).toBeNull()

    fireEvent.click(screen.getByRole('link', { name: 'Ver detalhes de DM-7814' }))
    expect(await heading(/^DM-7814 — /)).toBeTruthy()
    expect(router.state.location.pathname).toMatch(/^\/demandas\/\d+$/)
  })

  it('Supervisor: os filtros interativos reduzem a lista completa', async () => {
    entrarComo(U.bruno)
    renderApp('/consulta?aba=demandas')
    await heading('Consulta')
    await screen.findByRole('list', { name: 'Demandas encontradas' })
    const todas = codigos('Demandas encontradas')
    expect(todas).toContain('DM-7804')
    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por equipe' }), {
      target: { value: '3' },
    })
    expect(codigos('Demandas encontradas').length).toBeLessThan(todas.length)
    expect(codigos('Demandas encontradas')).not.toContain('DM-7804')
  })
})

describe('trilha da barra superior', () => {
  const trilha = () => screen.queryByLabelText('Localização')

  it.each([
    [U.helena, '/consulta', 'Consulta'],
    [U.helena, '/triagem', 'Triagem e Monitoramento'],
    [U.camila, '/demandas', 'Minha Fila de Demandas'],
    [U.renata, '/administracao', 'Administração'],
    [U.camila, '/conta/perfil', 'Meu Perfil'],
    [U.camila, '/wiki', 'Wiki'],
    [U.camila, '/ajuda', 'Ajuda'],
  ])('usuário %i em %s: nome da página na barra, sem trilha', async (id, path, titulo) => {
    entrarComo(id)
    renderApp(path)
    const h1 = await heading(titulo)
    expect(screen.getByRole('banner').contains(h1)).toBe(true)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(trilha()).toBeNull()
  })

  it.each([
    [
      U.renata,
      '/administracao/usuarios',
      'Administração — Usuários',
      ['Administração', 'Usuários'],
    ],
    [
      U.helena,
      '/gerenciamento/departamentos',
      'Gerenciamento — Departamentos',
      ['Gerenciamento', 'Departamentos'],
    ],
  ])('usuário %i em %s: dois níveis', async (id, path, titulo, niveis) => {
    entrarComo(id)
    renderApp(path)
    await heading(titulo)
    expect([trilha().firstChild.textContent, trilha().lastChild.textContent]).toEqual(niveis)
  })

  it.each([
    [U.renata, 'Oi, Renata Almeida', /^Administrador · /],
    [U.helena, 'Oi, Helena Oliveira', /^Gerente · /],
    [U.bruno, 'Oi, Bruno Santos', /^Supervisor.* · /],
    [U.lucas, 'Oi, Lucas Ferreira', /^Atendente.* · /],
    [U.paulo, 'Oi, Paulo Henrique', /^Atendente · Suas demandas atribuídas/],
    [U.beatriz, 'Oi, Beatriz Costa', /Acompanhe o status da sua conta/],
  ])('usuário %i na Visão Geral: saudação na barra, sem trilha', async (id, saudacao, apoio) => {
    entrarComo(id)
    renderApp('/')
    const h1 = await heading(saudacao)
    const [barra] = screen.getAllByRole('banner') // os cards do conteúdo também têm <header>
    expect(barra.contains(h1)).toBe(true)
    expect(within(barra).getByText(apoio)).toBeTruthy()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(trilha()).toBeNull()
  })

  it('detalhes do Ticket mostram o código', async () => {
    entrarComo(U.camila)
    const { id_ticket: id } = getDb().tickets.find((t) => t.numero_ticket === 2483)
    renderApp(`/consulta/tickets/${id}`)
    const h1 = await heading(/^TK-2483 — /)
    // Detalhes: o título abre o conteúdo; a barra mostra só a trilha.
    expect(screen.getByRole('main').contains(h1)).toBe(true)
    expect(trilha().firstChild.textContent).toBe('Consulta')
    expect(trilha().lastChild.textContent).toBe('TK-2483')
  })
})
