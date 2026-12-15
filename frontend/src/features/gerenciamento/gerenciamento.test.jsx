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
import { server } from '@/mocks/node'
import { textoDoPdf } from '@/lib/exportacao/pdf'
import { lerZipSemCompressao } from '@/lib/exportacao/xlsx'
import { AGORA, U } from '@/test/fixtures'
import { historicoFluxo } from '@/mocks/domain/auditoria'

/*
 * Gerenciamento (Etapa 9): Consulta operacional, Estrutura e alocação e
 * Configurações gerenciais, com as operações existentes (SLA e Limite de
 * Demandas, exclusivas do Gerente) e as restrições por função (RN §9.2, §11, §12.3).
 */

function abrirComo(userId, path = '/gerenciamento') {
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
const primeiraColuna = (tabela) =>
  linhas(tabela).map((linha) => within(linha).getAllByRole('cell')[0].textContent)
// Grades de cards da Consulta: o nome acessível do card é o código ou o nome.
const cardsDe = (lista) =>
  within(screen.getByRole('list', { name: lista })).queryAllByRole('article')
const nomesDosCards = (lista) => cardsDe(lista).map((c) => c.getAttribute('aria-label'))
const nav = (name) => screen.getByRole('navigation', { name })
const DIA_MS = 24 * 60 * 60 * 1000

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

describe('Navegação e acesso', () => {
  it('Gerente entra por Alocação de Usuários e vê os três grupos do Sitemap v1.1', async () => {
    const router = abrirComo(U.helena)
    await heading('Gerenciamento — Alocação de Usuários')
    expect(router.state.location.pathname).toBe('/gerenciamento/alocacoes')
    const grupos = within(nav('Seções do Gerenciamento')).getAllByRole('link')
    expect(grupos.map((l) => l.lastChild.textContent)).toEqual([
      'Estrutura e alocação',
      'Configurações gerenciais',
      'Relatórios',
    ])
    const menu = () => within(nav('Menu rápido')).getAllByRole('link')
    const destinos = () => menu().map((l) => l.getAttribute('href'))
    expect(destinos()).toEqual([
      '/gerenciamento/alocacoes',
      '/gerenciamento/departamentos',
      '/gerenciamento/equipes',
    ])
    expect(menu().map((l) => l.getAttribute('aria-current'))).toEqual(['page', null, null])

    fireEvent.click(grupos[1])
    await heading('Gerenciamento — Configuração de SLA')
    expect(destinos()).toEqual([
      '/gerenciamento/configuracoes/sla',
      '/gerenciamento/configuracoes/calendario',
      '/gerenciamento/configuracoes/limites',
      '/gerenciamento/configuracoes/classificacao/categorias',
      '/gerenciamento/configuracoes/catalogo',
    ])

    fireEvent.click(screen.getByRole('link', { name: /^Classificação de Demandas/ }))
    await heading('Gerenciamento — Classificação de Demandas')
    expect(router.state.location.pathname).toBe(
      '/gerenciamento/configuracoes/classificacao/categorias',
    )
    expect(
      within(nav('Níveis da classificação'))
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Categorias', 'Subcategorias', 'Tipos de Serviço', 'Serviços'])

    fireEvent.click(
      within(nav('Seções do Gerenciamento')).getByRole('link', { name: 'Relatórios' }),
    )
    await heading('Gerenciamento — Relatórios Operacionais')
    expect(router.state.location.pathname).toBe('/gerenciamento/relatorios')
    // Grupo com uma página só: sem Menu rápido.
    expect(screen.queryByRole('navigation', { name: 'Menu rápido' })).toBeNull()
  })

  it('Administrador não acessa o Gerenciamento', async () => {
    const router = abrirComo(U.renata)
    await heading('Acesso negado')
    expect(router.state.location.pathname).toBe('/acesso-negado')
  })

  it('Atendente Técnico e Atendente de Triagem não acessam o Gerenciamento', async () => {
    abrirComo(U.camila, '/gerenciamento/alocacoes')
    expect(await screen.findByRole('heading', { name: /Acesso negado/i })).toBeTruthy()
    cleanup()
    abrirComo(U.lucas, '/gerenciamento/configuracoes/sla')
    expect(await screen.findByRole('heading', { name: /Acesso negado/i })).toBeTruthy()
  })

  it('caminhos anteriores ao Sitemap v1.1 redirecionam para os novos', async () => {
    const router = abrirComo(U.helena, '/gerenciamento/operacional/alocacoes')
    await heading('Gerenciamento — Alocação de Usuários')
    expect(router.state.location.pathname).toBe('/gerenciamento/alocacoes')
    cleanup()
    const consulta = abrirComo(U.helena, '/gerenciamento/consulta/equipes')
    await heading('Consulta')
    expect(consulta.state.location.pathname).toBe('/consulta')
    expect(consulta.state.location.search).toBe('?aba=equipes')
  })

  it('usuário sem função operacional não acessa o Gerenciamento', async () => {
    abrirComo(U.beatriz, '/gerenciamento/alocacoes')
    expect(await screen.findByRole('heading', { name: /Acesso negado/i })).toBeTruthy()
  })
})

describe('Consulta de Tickets', () => {
  it('lista em cards, sem KPIs, filtra por busca e status e abre os detalhes', async () => {
    abrirComo(U.helena, '/gerenciamento/consulta/tickets')
    await regiao('Tickets')
    expect(screen.queryByRole('region', { name: 'Indicadores de tickets' })).toBeNull()
    expect(screen.queryByRole('table')).toBeNull()
    const total = getDb().tickets.length
    const encerrados = getDb().tickets.filter((t) => t.id_status_ticket === 7).length
    expect(cardsDe('Tickets encontrados')).toHaveLength(total)

    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por status' }), {
      target: { value: 'encerrado' },
    })
    expect(cardsDe('Tickets encontrados')).toHaveLength(encerrados)
    expect(cardsDe('Tickets encontrados')[0].textContent).toContain('Encerrado')

    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por status' }), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar tickets' }), {
      target: { value: 'TK-2483' },
    })
    expect(nomesDosCards('Tickets encontrados')).toEqual(['TK-2483'])
    const [card] = cardsDe('Tickets encontrados')
    for (const texto of ['Solicitante', 'Prioridade', '2 demandas', 'Aberto em']) {
      expect(card.textContent).toContain(texto)
    }

    fireEvent.click(screen.getByRole('link', { name: 'Ver detalhes de TK-2483' }))
    expect(await heading(/^TK-2483 — /)).toBeTruthy()
  })

  it('filtro oferece os 8 status de Ticket e "Sem status" para Ticket sem status (M-01)', async () => {
    // Ticket sem status (NULL), como um registro legado ainda não classificado.
    getDb().tickets.find((t) => t.numero_ticket === 2495).id_status_ticket = null
    abrirComo(U.helena, '/gerenciamento/consulta/tickets')
    await regiao('Tickets')
    const filtro = screen.getByRole('combobox', { name: 'Filtrar por status' })
    expect(
      within(filtro)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([
      'Todos os status',
      'Na fila',
      'Em triagem',
      'Demandas geradas',
      'Distribuído',
      'Em andamento',
      'Em validação',
      'Encerrado',
      'Cancelado',
      'Sem status',
    ])
    fireEvent.change(filtro, { target: { value: 'sem-status' } })
    expect(nomesDosCards('Tickets encontrados')).toEqual(['TK-2495'])
    expect(cardsDe('Tickets encontrados')[0].textContent).toContain('Sem status')
  })

  it('busca sem resultado mostra o estado vazio', async () => {
    abrirComo(U.camila, '/consulta?aba=tickets')
    fireEvent.change(await screen.findByRole('searchbox', { name: 'Buscar tickets' }), {
      target: { value: 'nada-corresponde' },
    })
    expect(screen.getByText('Nenhum ticket encontrado')).toBeTruthy()
  })
})

describe('Departamentos e Equipes — consulta', () => {
  it('Gerente vê a estrutura com indicadores e navega para as equipes do departamento', async () => {
    abrirComo(U.helena, '/consulta?aba=departamentos')
    const lista = await screen.findByRole('list', { name: 'Departamentos da operação' })
    const cards = within(lista).getAllByRole('article')
    expect(cards.map((c) => c.getAttribute('aria-label'))).toEqual([
      'Central de Triagem',
      'Tecnologia da Informação',
      'Sistemas Corporativos',
    ])
    expect(within(cards[0]).getByText('Padrão')).toBeTruthy()
    expect(within(cards[0]).getByRole('link', { name: 'Acessar Triagem' })).toBeTruthy()
    expect(cards[1].textContent).toMatch(/3 equipes · \d+ demandas? ativas? · \d+ vencidas?/)
    expect(within(cards[1]).getByText(/^\d+%$/)).toBeTruthy()

    fireEvent.click(
      within(cards[1]).getByRole('link', {
        name: 'Ver equipes do departamento Tecnologia da Informação',
      }),
    )
    await regiao('Equipes')
    expect(nomesDosCards('Equipes da operação')).toEqual([
      'Infraestrutura & Redes',
      'Suporte Estações de Trabalho',
      'Suporte Interno',
    ])
    expect(screen.getByRole('combobox', { name: 'Departamento' }).value).toBe('2')
    expect(screen.getByRole('button', { name: /^Equipes/ }).getAttribute('aria-pressed')).toBe(
      'true',
    )

    // Gestão: a equipe abre a visão focada em /gerenciamento/equipes/:id.
    fireEvent.click(screen.getByRole('button', { name: 'Ver integrantes de Suporte Interno' }))
    const modal = await screen.findByRole('dialog', { name: 'Suporte Interno' })
    fireEvent.click(within(modal).getByRole('link', { name: 'Abrir detalhes da equipe' }))
    await heading('Gerenciamento — Equipes')
    const focada = within(await regiao('Equipes')).getByRole('table')
    expect(primeiraColuna(focada)).toEqual(['Suporte Interno'])
    expect(screen.getByRole('link', { name: 'Ver todas as equipes' })).toBeTruthy()
  })

  it('Atendente Técnico vê apenas a estrutura, sem indicadores', async () => {
    abrirComo(U.camila, '/consulta?aba=departamentos')
    const ti = await screen.findByRole('article', { name: 'Tecnologia da Informação' })
    expect(ti.textContent).not.toMatch(/demandas? ativas?/)
    expect(within(ti).queryByText(/^\d+%$/)).toBeNull()
    // Sem acesso ao Gerenciamento: sem o atalho "Gerenciar".
    expect(within(ti).queryByRole('link', { name: /^Gerenciar/ })).toBeNull()
  })

  it('Modal de Integrantes: Supervisor vê a carga só da própria equipe', async () => {
    abrirComo(U.bruno, '/consulta?aba=equipes')
    await regiao('Equipes')
    expect(cardsDe('Equipes da operação')).toHaveLength(getDb().equipes.length)
    // O card inteiro abre o modal.
    fireEvent.click(screen.getByRole('article', { name: 'Infraestrutura & Redes' }))
    const modal = await screen.findByRole('dialog', { name: 'Infraestrutura & Redes' })
    const integrantes = within(modal).getByRole('region', { name: 'Integrantes' })
    expect(await within(integrantes).findByText('Camila Duarte')).toBeTruthy()
    expect(integrantes.textContent).toContain('camilaDuarte005')
    expect(integrantes.textContent).toContain('Atendente Técnico')
    expect(integrantes.textContent).toContain('4 demandas ativas')
    for (const texto of ['Ativa', 'Tecnologia da Informação', 'Bruno Santos', 'Demandas ativas']) {
      expect(modal.textContent).toContain(texto)
    }
    expect(within(modal).getByRole('link', { name: 'Abrir detalhes da equipe' })).toBeTruthy()
    fireEvent.click(within(modal).getAllByRole('button', { name: 'Fechar' }).at(-1))
    expect(screen.queryByRole('dialog')).toBeNull()

    // Fora do escopo: composição, sem indicadores nem atalho de gestão.
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar equipes' }), {
      target: { value: 'Rafael' },
    })
    expect(nomesDosCards('Equipes da operação')).toEqual(['ERP & Fiscal', 'Acessos e Permissões'])
    fireEvent.click(screen.getByRole('button', { name: 'Ver integrantes de ERP & Fiscal' }))
    const outra = await screen.findByRole('dialog', { name: 'ERP & Fiscal' })
    expect(outra.textContent).not.toContain('Demandas ativas')
    expect(within(outra).getByText('Nenhum integrante vinculado')).toBeTruthy()
    expect(within(outra).queryByRole('link', { name: 'Abrir detalhes da equipe' })).toBeNull()
  })

  it('Modal de Integrantes: o técnico vê a composição, sem carga', async () => {
    abrirComo(U.camila, '/consulta?aba=equipes')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Ver integrantes de Suporte Interno' }),
    )
    const modal = await screen.findByRole('dialog', { name: 'Suporte Interno' })
    expect(await within(modal).findByText('Marina Costa')).toBeTruthy()
    expect(modal.textContent).not.toMatch(/demandas? ativas?/i)
    expect(within(modal).queryByRole('link')).toBeNull()
  })

  it('as 4 abas da Consulta usam grade de cards, sem tabelas', async () => {
    for (const aba of ['tickets', 'demandas', 'departamentos', 'equipes']) {
      abrirComo(U.helena, `/consulta?aba=${aba}`)
      expect((await screen.findAllByRole('article')).length).toBeGreaterThan(0)
      expect(screen.queryByRole('table')).toBeNull()
      cleanup()
    }
  })
})

describe('Relatórios', () => {
  const desde = (dias) => AGORA.getTime() - dias * DIA_MS
  const valorDe = (cards, rotulo) =>
    within(cards).getByText(rotulo).parentElement.textContent.replace(rotulo, '')

  it('Gerente vê os indicadores do período, sem exportação disponível', async () => {
    abrirComo(U.helena, '/gerenciamento/consulta/relatorios')
    const cards = await regiao('Indicadores do período')
    const geradas30 = getDb().demandas.filter(
      (d) => new Date(d.data_criacao).getTime() >= desde(30),
    ).length
    const tickets30 = getDb().tickets.filter(
      (t) => new Date(t.data_abertura).getTime() >= desde(30),
    ).length
    expect(valorDe(cards, 'Demandas geradas')).toMatch(new RegExp(`^${geradas30}`))
    expect(valorDe(cards, 'Tickets recebidos')).toMatch(new RegExp(`^${tickets30}`))
    expect(screen.getByRole('button', { name: 'Exportar PDF' }).disabled).toBe(true)
    expect(screen.getByRole('button', { name: 'Exportar Excel' }).disabled).toBe(true)

    const categorias = within(
      screen.getByRole('region', { name: 'Desempenho por categoria de serviço' }),
    )
    expect(categorias.getByRole('table')).toBeTruthy()

    fireEvent.change(screen.getByRole('combobox', { name: 'Período' }), { target: { value: '7' } })
    const geradas7 = getDb().demandas.filter(
      (d) => new Date(d.data_criacao).getTime() >= desde(7),
    ).length
    expect(valorDe(cards, 'Demandas geradas')).toMatch(new RegExp(`^${geradas7}`))
  })

  it('Supervisor de Equipe vê apenas o próprio escopo', async () => {
    abrirComo(U.bruno, '/gerenciamento/consulta/relatorios')
    const cards = await regiao('Indicadores do período')
    const geradas = getDb().demandas.filter(
      (d) => d.id_equipe === 3 && new Date(d.data_criacao).getTime() >= desde(30),
    ).length
    expect(valorDe(cards, 'Demandas geradas')).toMatch(new RegExp(`^${geradas}`))
    const departamento = screen.getByRole('combobox', { name: 'Departamento' })
    expect(
      within(departamento)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Todo o meu escopo', 'Tecnologia da Informação'])
    expect(
      screen.getByText('Indicadores restritos às equipes do seu escopo de supervisão.'),
    ).toBeTruthy()
  })
})

describe('Relatório de produtividade de Serviços realizados', () => {
  afterEach(() => vi.restoreAllMocks())

  // Relatórios em abas: "Serviços realizados" é a segunda aba.
  const secao = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Serviços realizados' }))
    return screen.findByRole('region', { name: 'Serviços realizados' })
  }
  const valorDe = (cards, rotulo) =>
    within(cards).getByText(rotulo).parentElement.textContent.replace(rotulo, '')
  const periodo = (valor) =>
    fireEvent.change(screen.getByRole('combobox', { name: 'Período de Serviços realizados' }), {
      target: { value: valor },
    })
  const tabelaDe = (nome) => within(screen.getByRole('region', { name: nome })).getByRole('table')
  const celulas = (tabela) =>
    linhas(tabela).map((l) =>
      within(l)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    )

  function capturarDownloads() {
    const arquivos = []
    URL.createObjectURL = vi.fn((blob) => {
      arquivos.push({ blob })
      return 'blob:relatorio'
    })
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      arquivos.at(-1).nome = this.download
    })
    return arquivos
  }

  it('Gerente acompanha por profissional e por Grupo de serviços no mês corrente', async () => {
    abrirComo(U.helena, '/gerenciamento/consulta/relatorios')
    const regiaoSecao = await secao()
    const cards = await within(regiaoSecao).findByRole('region', {
      name: 'Indicadores de Serviços realizados',
    })
    expect(screen.getByRole('combobox', { name: 'Período de Serviços realizados' }).value).toBe(
      'este-mes',
    )
    expect(within(regiaoSecao).getByText('01/12/2026 a 04/12/2026')).toBeTruthy()
    expect(valorDe(cards, 'Serviços concluídos')).toBe('5')
    expect(valorDe(cards, 'Profissionais')).toBe('3')
    expect(valorDe(cards, 'Serviço mais frequente')).toBe('Atualização de drivers2 vezes')

    expect(celulas(tabelaDe('Produtividade por profissional'))).toEqual([
      [
        'Camila Duarte',
        '3',
        'Atualização de drivers · Estações de trabalho e periféricos × 2' +
          'Substituição de cabo de rede · Redes e conectividade × 1',
      ],
      [
        'Marina Costa',
        '1',
        'Substituição de teclado ou mouse · Estações de trabalho e periféricos × 1',
      ],
      [
        'Rafael Lima',
        '1',
        'Ajuste de permissões de pasta compartilhada · Acessos e permissões × 1',
      ],
    ])
    expect(
      celulas(tabelaDe('Produtividade por Grupo de serviços')).map((c) => c.slice(0, 3)),
    ).toEqual([
      ['Estações de trabalho e periféricos', '3', '60,0%'],
      ['Acessos e permissões', '1', '20,0%'],
      ['Redes e conectividade', '1', '20,0%'],
    ])
    expect(celulas(tabelaDe('Serviços mais frequentes'))[0]).toEqual([
      'Atualização de drivers',
      'Estações de trabalho e periféricos',
      '2',
    ])
    // Exportação geral continua indisponível.
    expect(screen.getByRole('button', { name: 'Exportar PDF' }).disabled).toBe(true)
    expect(screen.getByRole('button', { name: 'Exportar Excel' }).disabled).toBe(true)
  })

  it('os cinco filtros atualizam indicadores e tabelas', async () => {
    abrirComo(U.helena, '/gerenciamento/consulta/relatorios')
    const regiaoSecao = await secao()
    await within(regiaoSecao).findByRole('region', {
      name: 'Indicadores de Serviços realizados',
    })
    expect(
      within(screen.getByRole('combobox', { name: 'Período de Serviços realizados' }))
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([
      'Hoje',
      'Últimos 7 dias',
      'Este mês',
      'Mês anterior',
      'Mês e ano',
      'Período personalizado',
    ])

    periodo('hoje')
    await waitFor(() => expect(valorDe(cards(), 'Serviços concluídos')).toBe('2'))
    expect(celulas(tabelaDe('Produtividade por profissional')).map((c) => c[0])).toEqual([
      'Camila Duarte',
      'Rafael Lima',
    ])

    periodo('ultimos-7-dias')
    await waitFor(() => expect(valorDe(cards(), 'Serviços concluídos')).toBe('5'))

    periodo('mes-anterior')
    expect(await within(regiaoSecao).findByText('Sem serviços realizados no período')).toBeTruthy()
    expect(valorDe(cards(), 'Serviços concluídos')).toBe('0')

    // Mês e ano: começa no mês corrente; meses anteriores sem o período personalizado.
    periodo('mes-ano')
    const mesSelect = screen.getByRole('combobox', { name: 'Mês' })
    const anoSelect = screen.getByRole('combobox', { name: 'Ano' })
    expect([mesSelect.value, anoSelect.value]).toEqual(['12', '2026'])
    expect(
      within(anoSelect)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['2026', '2025', '2024', '2023', '2022'])
    await waitFor(() => expect(valorDe(cards(), 'Serviços concluídos')).toBe('5'))
    expect(within(regiaoSecao).getByText('01/12/2026 a 31/12/2026')).toBeTruthy()
    fireEvent.change(mesSelect, { target: { value: '11' } })
    expect(await within(regiaoSecao).findByText('Sem serviços realizados no período')).toBeTruthy()
    expect(within(regiaoSecao).getByText('01/11/2026 a 30/11/2026')).toBeTruthy()
    fireEvent.change(anoSelect, { target: { value: '2025' } })
    expect(await within(regiaoSecao).findByText('01/11/2025 a 30/11/2025')).toBeTruthy()

    // Voltar a Este mês restabelece o filtro padrão.
    periodo('este-mes')
    await waitFor(() => expect(valorDe(cards(), 'Serviços concluídos')).toBe('5'))
    expect(screen.queryByRole('combobox', { name: 'Mês' })).toBeNull()

    periodo('personalizado')
    expect(within(regiaoSecao).getByRole('alert').textContent).toBe(
      'Informe a data inicial e a data final.',
    )
    expect(
      screen.getByRole('button', { name: 'Exportar PDF de Serviços realizados' }).disabled,
    ).toBe(true)
    fireEvent.change(screen.getByLabelText('Data inicial'), { target: { value: '2026-12-03' } })
    fireEvent.change(screen.getByLabelText('Data final'), { target: { value: '2026-12-03' } })
    await waitFor(() => expect(valorDe(cards(), 'Serviços concluídos')).toBe('1'))
    expect(celulas(tabelaDe('Serviços mais frequentes'))).toEqual([
      ['Substituição de cabo de rede', 'Redes e conectividade', '1'],
    ])

    function cards() {
      return within(regiaoSecao).getByRole('region', { name: 'Indicadores de Serviços realizados' })
    }
  })

  it('exporta PDF e Excel do período ativo, com os dados da tela', async () => {
    const arquivos = capturarDownloads()
    abrirComo(U.helena, '/gerenciamento/consulta/relatorios')
    await secao()
    periodo('hoje')
    await waitFor(() =>
      expect(celulas(tabelaDe('Produtividade por profissional')).map((c) => c[0])).toEqual([
        'Camila Duarte',
        'Rafael Lima',
      ]),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Exportar Excel de Serviços realizados' }))
    fireEvent.click(screen.getByRole('button', { name: 'Exportar PDF de Serviços realizados' }))
    expect(arquivos.map((a) => [a.nome, a.blob.type])).toEqual([
      [
        'servicos-realizados_2026-12-04.xlsx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ],
      ['servicos-realizados_2026-12-04.pdf', 'application/pdf'],
    ])

    const xlsx = lerZipSemCompressao(new Uint8Array(await arquivos[0].blob.arrayBuffer()))
    const porProfissional = xlsx['xl/worksheets/sheet2.xml']
    expect(xlsx['xl/worksheets/sheet1.xml']).toContain('Período: 04/12/2026')
    expect(porProfissional).toContain('Total de Camila Duarte')
    expect(porProfissional).toContain('Total de Rafael Lima')
    expect(porProfissional).not.toContain('Marina Costa')
    expect(porProfissional).toContain('<v>2</v>')

    const pdf = textoDoPdf(new Uint8Array(await arquivos[1].blob.arrayBuffer()))
    expect(pdf).toContain('(Período: 04/12/2026)')
    expect(pdf).toContain('(Serviços concluídos: 2)')
    expect(pdf).toContain('(Total de Rafael Lima)')
    expect(pdf).not.toContain('Marina Costa')
  })

  it('Supervisor vê os Serviços realizados das equipes do seu escopo', async () => {
    abrirComo(U.bruno, '/gerenciamento/consulta/relatorios')
    const regiaoSecao = await secao()
    const cards = await within(regiaoSecao).findByRole('region', {
      name: 'Indicadores de Serviços realizados',
    })
    expect(valorDe(cards, 'Serviços concluídos')).toBe('3')
    expect(celulas(tabelaDe('Produtividade por profissional')).map((c) => c[0])).toEqual([
      'Camila Duarte',
    ])
    expect(
      within(regiaoSecao).getByText('Serviços realizados nas equipes do seu escopo de supervisão.'),
    ).toBeTruthy()
  })
})

describe('Estrutura e alocação', () => {
  const textos = (select) =>
    within(select)
      .getAllByRole('option')
      .map((o) => o.textContent)

  it('Alocação mostra perfil, função e pendências; ações do Gerente (IS-12)', async () => {
    abrirComo(U.helena, '/gerenciamento/operacional/alocacoes')
    const tabela = within(await regiao('Usuários e alocações')).getByRole('table')
    const linha = (nome) => linhas(tabela).find((l) => l.textContent.includes(nome))

    const beatriz = linha('Beatriz Costa')
    expect(beatriz.textContent).toContain('Não alocado')
    expect(beatriz.textContent).toContain('Sem vínculo')
    expect(
      within(beatriz).getByRole('button', { name: 'Alocar função de Beatriz Costa' }).disabled,
    ).toBe(false)

    expect(linha('Lucas Ferreira').textContent).toContain('Central')
    expect(linha('Camila Duarte').textContent).toContain(
      'Tecnologia da Informação · Infraestrutura & Redes',
    )
    expect(linha('Carlos Menezes').textContent).toContain(
      'Supervisor de departamento: Tecnologia da Informação',
    )
    expect(
      within(linha('Lucas Ferreira')).getByRole('button', {
        name: 'Editar alocação de Lucas Ferreira',
      }).disabled,
    ).toBe(false)
    // Conta inativa não é alocada (reativação antes, na Administração).
    expect(
      within(linha('Thiago Mendes')).getByRole('button', { name: 'Alocar função de Thiago Mendes' })
        .disabled,
    ).toBe(true)

    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por função' }), {
      target: { value: 'nao-alocado' },
    })
    expect(linhas(tabela).map((l) => within(l).getAllByRole('cell')[0].textContent)).toEqual([
      'Beatriz Costabeatriz.costa@empresa.com.br',
      'Thiago Mendesthiago.mendes@empresa.com.br',
    ])
  })

  it('Gerente aloca função e Equipe a um usuário Não alocado (IS-12)', async () => {
    abrirComo(U.helena, '/gerenciamento/operacional/alocacoes')
    const tabela = within(await regiao('Usuários e alocações')).getByRole('table')
    const beatriz = linhas(tabela).find((l) => l.textContent.includes('Beatriz Costa'))
    fireEvent.click(within(beatriz).getByRole('button', { name: 'Alocar função de Beatriz Costa' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Alocar função' })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Alocar função' }))
    expect(within(dialogo).getByText('Selecione a função operacional.')).toBeTruthy()

    fireEvent.change(within(dialogo).getByLabelText('Função operacional', { exact: false }), {
      target: { value: 'tecnico' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Alocar função' }))
    expect(within(dialogo).getByText('Selecione o departamento.')).toBeTruthy()
    expect(within(dialogo).getByText('Selecione a equipe.')).toBeTruthy()
    const departamento = within(dialogo).getByLabelText('Departamento', { exact: false })
    const equipe = within(dialogo).getByLabelText('Equipe', { exact: false })
    expect(equipe.disabled).toBe(true)
    // Somente departamentos operacionais (a Central não aparece para o Técnico).
    expect(textos(departamento)).toEqual([
      'Selecione o departamento',
      'Tecnologia da Informação',
      'Sistemas Corporativos',
    ])
    // A Equipe depende do Departamento; trocá-lo limpa a escolha.
    fireEvent.change(departamento, { target: { value: '3' } })
    expect(textos(equipe)).toEqual(['Selecione a equipe', 'ERP & Fiscal', 'Acessos e Permissões'])
    fireEvent.change(equipe, { target: { value: '6' } })
    fireEvent.change(departamento, { target: { value: '2' } })
    expect(equipe.value).toBe('')
    fireEvent.change(equipe, { target: { value: '4' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Alocar função' }))
    expect(await screen.findByText('Alocação de Beatriz Costa atualizada.')).toBeTruthy()
    await waitFor(() =>
      expect(
        linhas(tabela).find((l) => l.textContent.includes('Beatriz Costa')).textContent,
      ).toContain('Suporte Estações de Trabalho'),
    )
  })

  it('Editar alocação com mudança de função mostra e aplica a desatribuição (IS-6)', async () => {
    // Mudança de função exige perfil compatível: Camila com perfis Técnico e Triagem.
    getDb().usuarios.find((u) => u.id_usuario === U.camila).ids_perfil_acesso = [4, 5]
    abrirComo(U.helena, '/gerenciamento/operacional/alocacoes')
    const tabela = within(await regiao('Usuários e alocações')).getByRole('table')
    const camila = linhas(tabela).find((l) => l.textContent.includes('Camila Duarte'))
    fireEvent.click(
      within(camila).getByRole('button', { name: 'Editar alocação de Camila Duarte' }),
    )
    const dialogo = await screen.findByRole('dialog', { name: 'Editar alocação' })
    fireEvent.change(within(dialogo).getByLabelText('Função operacional', { exact: false }), {
      target: { value: 'triagem' },
    })
    const impacto = within(dialogo).getByRole('region', {
      name: 'Demandas afetadas pela mudança de função',
    })
    await waitFor(() => expect(impacto.textContent).toContain('4 demandas ficarão sem responsável'))
    expect(impacto.textContent).toContain('Em validação): DM-7799')
    expect(impacto.textContent).toMatch(/Para retomada: .*DM-7811/)
    // Vínculo automático com a Central, sem campo de Equipe.
    expect(within(dialogo).getByLabelText('Departamento', { exact: false }).value).toBe('Central')
    expect(within(dialogo).queryByLabelText('Equipe', { exact: false })).toBeNull()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Salvar alocação' }))
    expect(
      await screen.findByText(
        'Alocação de Camila Duarte atualizada; 4 demandas desatribuídas pela mudança de função.',
      ),
    ).toBeTruthy()
    const db = getDb()
    const dm = (n) => db.demandas.find((d) => d.numero_demanda === n)
    const status = (n) =>
      db.statusDemanda.find((s) => s.id_status_demanda === dm(n).id_status_demanda).codigo
    expect(status(7799)).toBe('aguardando-validacao')
    expect(status(7811)).toBe('pendente-em-atendimento')
    expect(dm(7811).id_usuario_responsavel).toBeNull()
    expect(
      db.equipeAtendentes.find((v) => v.id_usuario === U.camila && v.data_fim_vinculo == null),
    ).toMatchObject({ id_equipe: 1 })
    expect(db.eventos.some((e) => e.descricao === 'Alocação de Camila Duarte alterada')).toBe(true)
  })

  const abrirAlocacao = async (nome) => {
    abrirComo(U.helena, '/gerenciamento/alocacoes')
    const tabela = within(await regiao('Usuários e alocações')).getByRole('table')
    const linha = linhas(tabela).find((l) => l.textContent.includes(nome))
    fireEvent.click(within(linha).getByRole('button', { name: new RegExp(`de ${nome}$`) }))
    const dialogo = await screen.findByRole('dialog')
    const campo = (rotulo) => within(dialogo).queryByLabelText(rotulo, { exact: false })
    const mudar = (rotulo, value) => fireEvent.change(campo(rotulo), { target: { value } })
    return { dialogo, campo, mudar }
  }

  it('modal mostra nome, e-mail e Perfil de Acesso somente leitura', async () => {
    const { dialogo } = await abrirAlocacao('Beatriz Costa')
    const pessoa = within(dialogo).getByRole('region', { name: 'Usuário' })
    expect(pessoa.textContent).toContain('Beatriz Costa')
    expect(pessoa.textContent).toContain('beatriz.costa@empresa.com.br')
    expect(pessoa.textContent).toContain('Perfil de AcessoAtendente Técnico')
    expect(within(pessoa).queryByRole('combobox')).toBeNull()
  })

  it('Supervisor: o nível define os campos e a alocação por departamento é gravada', async () => {
    const { dialogo, campo, mudar } = await abrirAlocacao('Beatriz Costa')
    expect(campo('Nível de supervisão')).toBeNull()
    mudar('Função operacional', 'supervisor')
    expect(textos(campo('Nível de supervisão'))).toEqual([
      'Supervisor de departamento',
      'Supervisor de equipe',
    ])
    expect(campo('Departamento')).toBeTruthy()
    expect(campo('Equipe')).toBeNull()
    mudar('Nível de supervisão', 'equipe')
    expect(campo('Equipe')).toBeTruthy()
    mudar('Nível de supervisão', 'departamento')
    mudar('Departamento', '3')
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Alocar função' }))
    expect(await screen.findByText('Alocação de Beatriz Costa atualizada.')).toBeTruthy()
    const db = getDb()
    expect(db.departamentoSupervisores.filter((v) => v.id_usuario === U.beatriz)).toMatchObject([
      { id_departamento: 3, data_fim_vinculo: null },
    ])
    expect(db.equipeSupervisores.some((v) => v.id_usuario === U.beatriz)).toBe(false)
  })

  it('Supervisor com duas equipes: as demais aparecem e só são encerradas se desmarcadas', async () => {
    const vigentes = () =>
      getDb()
        .equipeSupervisores.filter((v) => v.id_usuario === U.rafael && v.data_fim_vinculo == null)
        .map((v) => v.id_equipe)
    const primeira = await abrirAlocacao('Rafael Lima')
    expect(primeira.campo('Nível de supervisão').value).toBe('equipe')
    expect(
      within(primeira.dialogo).getByRole('checkbox', { name: 'Acessos e Permissões' }).checked,
    ).toBe(true)
    fireEvent.click(within(primeira.dialogo).getByRole('button', { name: 'Salvar alocação' }))
    expect(await screen.findByText('Alocação de Rafael Lima atualizada.')).toBeTruthy()
    expect(vigentes()).toEqual([6, 7])
    cleanup()
    const segunda = await abrirAlocacao('Rafael Lima')
    fireEvent.click(within(segunda.dialogo).getByRole('checkbox', { name: 'Acessos e Permissões' }))
    fireEvent.click(within(segunda.dialogo).getByRole('button', { name: 'Salvar alocação' }))
    // Há demanda ativa na equipe desmarcada: a API recusa e nada muda.
    expect(
      await within(segunda.dialogo).findByText(
        /tem Demandas ativas em Equipes fora do novo escopo/,
      ),
    ).toBeTruthy()
    expect(vigentes()).toEqual([6, 7])
    for (const d of getDb().demandas) {
      if (d.id_usuario_responsavel === U.rafael) d.id_usuario_responsavel = null
    }
    fireEvent.click(within(segunda.dialogo).getByRole('button', { name: 'Salvar alocação' }))
    await waitFor(() => expect(vigentes()).toEqual([6]))
  })

  it('oferece as três funções básicas, independentemente dos perfis (M-17); Gerente e Administrador nunca', async () => {
    const opcoes = async (nome) => {
      const tabela = within(await regiao('Usuários e alocações')).getByRole('table')
      const linha = linhas(tabela).find((l) => l.textContent.includes(nome))
      fireEvent.click(within(linha).getByRole('button', { name: new RegExp(`de ${nome}$`) }))
      const dialogo = await screen.findByRole('dialog')
      const valores = within(within(dialogo).getByLabelText('Função operacional', { exact: false }))
        .getAllByRole('option')
        .map((o) => o.textContent)
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      return valores
    }
    const todas = ['Selecione a função', 'Supervisor', 'Atendente Técnico', 'Atendente de Triagem']
    // Conta sem perfil de acesso: as três funções básicas.
    getDb().usuarios.find((u) => u.id_usuario === U.beatriz).ids_perfil_acesso = []
    abrirComo(U.helena, '/gerenciamento/operacional/alocacoes')
    expect(await opcoes('Beatriz Costa')).toEqual(todas)
    // Perfil Atendente Técnico: as mesmas três (a função não depende do perfil).
    expect(await opcoes('Paulo Henrique')).toEqual(todas)
  })

  it('perfil Administrador/Gerente e função de Gestão não são alterados: o modal explica o bloqueio', async () => {
    // Beatriz: perfil Técnico, mas com função de Gestão (Gerente) — bloqueio pela função.
    getDb().usuarios.find((u) => u.id_usuario === U.beatriz).id_funcao_operacional = 2
    abrirComo(U.helena, '/gerenciamento/operacional/alocacoes')
    const tabela = within(await regiao('Usuários e alocações')).getByRole('table')
    const abrir = async (nome) => {
      const linha = linhas(tabela).find((l) => l.textContent.includes(nome))
      fireEvent.click(within(linha).getByRole('button', { name: `Editar alocação de ${nome}` }))
      return screen.findByRole('dialog', { name: 'Editar alocação' })
    }
    // Renata: perfil Administrador (proteção).
    let dialogo = await abrir('Renata Almeida')
    expect(within(dialogo).getByRole('alert').textContent).toBe(
      'A função operacional de contas com perfil Administrador não é alterada pela Alocação.',
    )
    expect(within(dialogo).getByLabelText('Alcance').value).toBe('Toda a operação')
    expect(within(dialogo).queryByRole('combobox')).toBeNull()
    expect(within(dialogo).queryByRole('button', { name: 'Salvar alocação' })).toBeNull()
    fireEvent.click(within(dialogo).getAllByRole('button', { name: 'Fechar' }).at(-1))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    dialogo = await abrir('Beatriz Costa')
    expect(within(dialogo).getByRole('alert').textContent).toBe(
      'A função de Gestão (Gerente) não é atribuída nem alterada pela Alocação.',
    )
    expect(within(dialogo).queryByRole('button', { name: 'Salvar alocação' })).toBeNull()
  })

  it('mudança de função que deixaria Demandas fora do escopo mostra a recusa e não altera nada', async () => {
    const db = getDb()
    db.usuarios.find((u) => u.id_usuario === U.camila).ids_perfil_acesso = [4, 3]
    const antes = JSON.stringify([db.demandas, db.atribuicoesDemanda, historicoFluxo(db)])
    abrirComo(U.helena, '/gerenciamento/operacional/alocacoes')
    const tabela = within(await regiao('Usuários e alocações')).getByRole('table')
    const camila = linhas(tabela).find((l) => l.textContent.includes('Camila Duarte'))
    fireEvent.click(
      within(camila).getByRole('button', { name: 'Editar alocação de Camila Duarte' }),
    )
    const dialogo = await screen.findByRole('dialog', { name: 'Editar alocação' })
    fireEvent.change(within(dialogo).getByLabelText('Função operacional', { exact: false }), {
      target: { value: 'supervisor' },
    })
    fireEvent.change(within(dialogo).getByLabelText('Nível de supervisão', { exact: false }), {
      target: { value: 'equipe' },
    })
    fireEvent.change(within(dialogo).getByLabelText('Equipe', { exact: false }), {
      target: { value: '5' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Salvar alocação' }))
    expect(
      await within(dialogo).findByText(/tem Demandas ativas em Equipes fora do novo escopo/),
    ).toBeTruthy()
    expect(JSON.stringify([db.demandas, db.atribuicoesDemanda, historicoFluxo(db)])).toBe(antes)
    expect(db.usuarios.find((u) => u.id_usuario === U.camila).id_funcao_operacional).toBe(4)
  })

  it('Editar alocação mantém a Equipe atual do atendente (movimentação pendente)', async () => {
    abrirComo(U.helena, '/gerenciamento/operacional/alocacoes')
    const tabela = within(await regiao('Usuários e alocações')).getByRole('table')
    const paulo = linhas(tabela).find((l) => l.textContent.includes('Paulo Henrique'))
    fireEvent.click(
      within(paulo).getByRole('button', { name: 'Editar alocação de Paulo Henrique' }),
    )
    const dialogo = await screen.findByRole('dialog', { name: 'Editar alocação' })
    expect(within(dialogo).getByLabelText('Equipe', { exact: false }).disabled).toBe(true)
    expect(dialogo.textContent).toContain('ainda depende de decisão (RN §9.1)')
  })

  it('Supervisor consulta a alocação sem ações', async () => {
    abrirComo(U.carlos, '/gerenciamento/operacional/alocacoes')
    const tabela = within(await regiao('Usuários e alocações')).getByRole('table')
    expect(within(tabela).queryByRole('columnheader', { name: 'Ações' })).toBeNull()
  })

  it('Supervisor vê só o próprio escopo em Alocação, Departamentos, Equipes e Limites', async () => {
    const nomesDe = async (path, nome) => {
      abrirComo(U.bruno, path)
      const tabela = within(await regiao(nome)).getByRole('table')
      const valores = linhas(tabela).map(
        (l) => within(l).getAllByRole('cell')[0].firstChild.textContent,
      )
      cleanup()
      return valores
    }
    expect(await nomesDe('/gerenciamento/alocacoes', 'Usuários e alocações')).toEqual([
      'Bruno Santos',
      'Camila Duarte',
    ])
    expect(await nomesDe('/gerenciamento/departamentos', 'Departamentos')).toEqual([
      'Tecnologia da Informação',
    ])
    expect(await nomesDe('/gerenciamento/equipes', 'Equipes')).toEqual(['Infraestrutura & Redes'])
    expect(await nomesDe('/gerenciamento/configuracoes/limites', 'Limites por equipe')).toEqual([
      'Infraestrutura & Redes',
    ])
    // Equipe fora do escopo, direto pela URL.
    abrirComo(U.bruno, '/gerenciamento/equipes/6')
    expect(await screen.findByText('Registro fora do seu escopo')).toBeTruthy()
    expect(screen.queryByText('ERP & Fiscal')).toBeNull()
  })

  it('Departamentos e Equipes (operacional) mostram vínculos e estruturas protegidas', async () => {
    abrirComo(U.helena, '/gerenciamento/departamentos')
    const departamentos = within(await regiao('Departamentos')).getByRole('table')
    const triagem = linhas(departamentos)[0]
    expect(triagem.textContent).toContain('Central de Triagem')
    expect(within(triagem).getByText('Padrão')).toBeTruthy()
    expect(within(linhas(departamentos)[1]).getAllByRole('cell')[1].textContent).toBe('3')

    fireEvent.click(screen.getByRole('link', { name: 'Tecnologia da Informação' }))
    await waitFor(() =>
      expect(linhas(screen.getByRole('region', { name: 'Departamentos' }))).toHaveLength(1),
    )
    expect(screen.getByRole('link', { name: 'Ver todos os departamentos' })).toBeTruthy()

    fireEvent.click(within(nav('Menu rápido')).getByRole('link', { name: /^Equipes/ }))
    const equipes = within(await regiao('Equipes')).getByRole('table')
    const infra = linhas(equipes).find((l) => l.textContent.startsWith('Infraestrutura & Redes'))
    expect(infra.textContent).toContain(
      'VPN Corporativa, Wi-Fi Corporativo, Switches e Cabeamento, Firewall, Certificados Digitais',
    )
    expect(within(infra).getByRole('button', { name: 'Ajustar escopo' }).disabled).toBe(true)
    const central = linhas(equipes).find((l) => l.textContent.startsWith('Triagem'))
    expect(central.textContent).toContain('Equipe padrão da Central')
    expect(within(central).queryByRole('button', { name: 'Ajustar escopo' })).toBeNull()
  })
})

describe('Catálogo de classificação', () => {
  it('navega pela hierarquia Categoria → Subcategoria → Tipo → Serviço', async () => {
    abrirComo(U.helena, '/gerenciamento/configuracoes/categorias')
    const categorias = within(await regiao('Categorias')).getByRole('table')
    expect(primeiraColuna(categorias)).toEqual([
      'Redes e Conectividade',
      'Estações de Trabalho',
      'Sistemas Corporativos',
    ])
    expect(screen.getByRole('button', { name: 'Nova categoria' }).disabled).toBe(true)

    fireEvent.click(screen.getByRole('link', { name: 'Subcategorias de Redes e Conectividade' }))
    const subcategorias = within(await regiao('Subcategorias')).getByRole('table')
    expect(screen.getByRole('combobox', { name: 'Categoria' }).value).toBe('1')
    expect(primeiraColuna(subcategorias)).toEqual([
      'VPN Corporativa',
      'Wi-Fi Corporativo',
      'Switches e Cabeamento',
      'Firewall',
    ])
    expect(linhas(subcategorias)[0].textContent).toContain('Infraestrutura & Redes')

    fireEvent.click(screen.getByRole('link', { name: 'Tipos de serviço de VPN Corporativa' }))
    const tipos = within(await regiao('Tipos de Serviço')).getByRole('table')
    expect(primeiraColuna(tipos)).toEqual(['Incidente', 'Requisição'])

    fireEvent.click(screen.getByRole('link', { name: 'Serviços de VPN Corporativa — Incidente' }))
    const servicos = within(await regiao('Serviços')).getByRole('table')
    expect(primeiraColuna(servicos)).toEqual(['Reinstalação de cliente VPN'])
  })

  it('busca sem resultado e consulta sem ações para o técnico', async () => {
    abrirComo(U.bruno, '/gerenciamento/configuracoes/classificacao/servicos')
    await regiao('Serviços')
    expect(screen.queryByRole('button', { name: 'Novo serviço' })).toBeNull()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar serviços' }), {
      target: { value: 'inexistente' },
    })
    expect(screen.getByText('Nenhum serviço encontrado')).toBeTruthy()
  })

  it('mostra o carregamento enquanto o catálogo é consultado', async () => {
    abrirComo(U.helena, '/gerenciamento/configuracoes/tipos-servico')
    expect(await screen.findByText('Carregando o catálogo')).toBeTruthy()
    expect(await regiao('Tipos de Serviço')).toBeTruthy()
    expect(screen.queryByText('Carregando o catálogo')).toBeNull()
  })

  it('falha da API mostra o erro', async () => {
    server.use(
      http.get('*/api/catalogo', () =>
        HttpResponse.json({ mensagem: 'Catálogo indisponível.' }, { status: 403 }),
      ),
    )
    abrirComo(U.helena, '/gerenciamento/configuracoes/categorias')
    expect(await screen.findByText('Não foi possível carregar o catálogo')).toBeTruthy()
    expect(screen.getByText('Catálogo indisponível.')).toBeTruthy()
  })
})

describe('Configuração de SLA', () => {
  const prazoVpnAlta = 'Prazo Alta: VPN Corporativa — Incidente'
  const prazoDb = () =>
    getDb().configuracaoSla.prazos.find((p) => p.id_tipo_servico === 1 && p.id_prioridade === 3)
      .prazo_resolucao_horas

  it('Gerente altera prazos e calendário; nova versão sem reiniciar o SLA das demandas', async () => {
    const vencimentoAntes = getDb().demandas.find((d) => d.numero_demanda === 7811).sla_vencimento
    // Calendário Operacional: tela própria, mesma configuração versionada.
    abrirComo(U.helena, '/gerenciamento/configuracoes/calendario')
    await heading('Gerenciamento — Calendário Operacional')
    expect(screen.queryByRole('spinbutton', { name: prazoVpnAlta })).toBeNull()
    fireEvent.click(await screen.findByRole('button', { name: 'Adicionar intervalo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Salvar configuração' }))
    expect(await screen.findByText('Configuração de SLA salva (versão 3).')).toBeTruthy()
    cleanup()

    abrirComo(U.helena, '/gerenciamento/configuracoes/sla')
    const campo = await screen.findByRole('spinbutton', { name: prazoVpnAlta })
    expect(campo.value).toBe('4')
    expect(screen.queryByRole('button', { name: 'Adicionar intervalo' })).toBeNull()
    fireEvent.change(campo, { target: { value: '5' } })
    fireEvent.change(screen.getByLabelText('Descrição da alteração'), {
      target: { value: 'VPN Alta ajustada para 5h' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar configuração' }))

    expect(await screen.findByText('Configuração de SLA salva (versão 4).')).toBeTruthy()
    expect(prazoDb()).toBe(5)
    expect(getDb().configuracaoSla.calendario.intervalos).toEqual([
      { inicio: '12:00', fim: '13:00' },
    ])
    const versoes = screen.getByRole('list', { name: 'Versões da configuração' })
    expect(within(versoes).getAllByRole('listitem')[0].textContent).toContain(
      'VPN Alta ajustada para 5h',
    )
    expect(getDb().demandas.find((d) => d.numero_demanda === 7811).sla_vencimento).toBe(
      vencimentoAntes,
    )
  })

  it('prazo inválido mostra a recusa da API', async () => {
    abrirComo(U.helena, '/gerenciamento/configuracoes/sla')
    fireEvent.change(await screen.findByRole('spinbutton', { name: prazoVpnAlta }), {
      target: { value: '0' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar configuração' }))
    expect(await screen.findByText('Os prazos devem ser maiores que zero.')).toBeTruthy()
    expect(prazoDb()).toBe(4)
  })

  it('restaura a configuração padrão em nova versão', async () => {
    abrirComo(U.helena, '/gerenciamento/configuracoes/sla')
    await screen.findByRole('spinbutton', { name: prazoVpnAlta })
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))
    const dialogo = await screen.findByRole('dialog', {
      name: 'Restaurar a configuração padrão de SLA?',
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Restaurar padrões' }))
    expect(await screen.findByText('Configuração padrão de SLA restaurada.')).toBeTruthy()
    expect(prazoDb()).toBe(6)
    await waitFor(() =>
      expect(screen.getByRole('spinbutton', { name: prazoVpnAlta }).value).toBe('6'),
    )
    expect(screen.getByText('Configuração padrão restaurada')).toBeTruthy()
  })

  it('demais perfis apenas consultam', async () => {
    abrirComo(U.bruno, '/gerenciamento/configuracoes/sla')
    await regiao('Prazos de resolução')
    expect(screen.queryByRole('spinbutton')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Salvar configuração' })).toBeNull()
    expect(screen.getByText(/responsabilidade do Gerente/)).toBeTruthy()
    cleanup()
    abrirComo(U.bruno, '/gerenciamento/configuracoes/calendario')
    expect((await screen.findByRole('checkbox', { name: 'Seg' })).disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'Salvar configuração' })).toBeNull()
  })
})

describe('Limite de Demandas', () => {
  it('Gerente reduz o limite da equipe; ocupação e histórico são atualizados', async () => {
    abrirComo(U.helena, '/gerenciamento/configuracoes/limites')
    const ocupacao = await regiao('Ocupação atual dos técnicos')
    expect(within(ocupacao).getByText('Camila Duarte').nextSibling.textContent).toBe('4 / 5')

    fireEvent.change(screen.getByLabelText('Máximo de demandas simultâneas'), {
      target: { value: '4' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar limite' }))
    expect(
      await screen.findByText(
        'Limite da equipe Infraestrutura & Redes atualizado para 4 demandas.',
      ),
    ).toBeTruthy()
    expect(getDb().equipes.find((e) => e.id_equipe === 3).limite_demandas_simultaneas).toBe(4)
    await waitFor(() =>
      expect(within(ocupacao).getByText('Camila Duarte').nextSibling.textContent).toBe('4 / 4'),
    )
    expect(within(ocupacao).getByText('Técnicos no limite (4/4)')).toBeTruthy()
    const historico = screen.getByRole('region', { name: 'Histórico de alterações do limite' })
    expect(historico.textContent).toContain('Infraestrutura & Redes: 5 → 4')
    expect(historico.textContent).toContain('Helena Oliveira')
  })

  it('valor inválido é recusado pela API', async () => {
    abrirComo(U.helena, '/gerenciamento/configuracoes/limites')
    fireEvent.change(await screen.findByLabelText('Máximo de demandas simultâneas'), {
      target: { value: '0' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar limite' }))
    expect(
      await screen.findByText('O limite deve ser um número inteiro maior que zero.'),
    ).toBeTruthy()
  })

  it('troca de equipe e consulta sem edição para o Supervisor', async () => {
    abrirComo(U.carlos, '/gerenciamento/configuracoes/limites')
    const seletor = await screen.findByRole('combobox', { name: 'Equipe' })
    expect(screen.queryByLabelText('Máximo de demandas simultâneas')).toBeNull()
    fireEvent.change(seletor, { target: { value: '5' } })
    const ocupacao = screen.getByRole('region', { name: 'Ocupação atual dos técnicos' })
    expect(ocupacao.textContent).toContain('Suporte Interno')
    expect(ocupacao.textContent).toContain('Marina Costa')
    expect(screen.getByText(/responsabilidade do Gerente/)).toBeTruthy()
  })
})

describe('Catálogo de Serviços', () => {
  it('lista Grupos de Serviços, Serviços e os pendentes de classificação', async () => {
    const db = getDb()
    const pendentes = db.servicosCatalogo.filter((s) => s.id_grupo_servico == null)
    abrirComo(U.helena, '/gerenciamento/configuracoes/catalogo')
    await heading('Gerenciamento — Catálogo de Serviços')
    const grupos = await screen.findByRole('table', { name: 'Grupos de Serviços' })
    expect(linhas(grupos)).toHaveLength(db.gruposServicos.length)

    fireEvent.click(screen.getByRole('button', { name: /^Serviços/ }))
    expect(linhas(screen.getByRole('table', { name: 'Serviços do catálogo' }))).toHaveLength(
      db.servicosCatalogo.length,
    )

    fireEvent.click(screen.getByRole('button', { name: /^Pendentes de classificação/ }))
    if (pendentes.length) {
      const tabela = screen.getByRole('table', { name: 'Serviços do catálogo' })
      expect(primeiraColuna(tabela).sort()).toEqual(pendentes.map((s) => s.nome).sort())
    } else {
      expect(screen.getByText('Nenhum item encontrado')).toBeTruthy()
    }
  })
})
