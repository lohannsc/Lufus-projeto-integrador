// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import ToastProvider from '@/components/ui/ToastProvider'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'
import SessionProvider from '@/app/session/SessionProvider'
import { getDb } from '@/mocks/db'
import { TIPOS_EVENTO } from '@/mocks/domain/auditoria'
import { criarDemanda } from '@/mocks/domain/tickets'
import { AGORA, U } from '@/test/fixtures'

/*
 * Visão Geral (telas 10 a 16): o dashboard segue a função operacional, o
 * escopo do usuário e os dados da carga simulada (src/mocks/seed.js).
 * O relógio do navegador é fixado no mesmo instante da API simulada.
 */

function abrirComo(userId, path = '/') {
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
/** Valor e texto auxiliar de um indicador do topo, pelo rótulo. */
const indicador = (label) =>
  screen.getByText(label).closest('article').textContent.replace(label, '')
const linha = (tabela, inicio) =>
  within(tabela)
    .getAllByRole('row')
    .find((tr) => tr.textContent.startsWith(inicio)).textContent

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

describe('Visão Geral por função operacional', () => {
  it('Administrador: resumo estrutural, sem desempenho pessoal', async () => {
    abrirComo(U.renata)
    await heading('Oi, Renata Almeida')
    expect(
      screen.getByText(
        'Administrador · Resumo estrutural de contas, departamentos, equipes e perfis de acesso.',
      ),
    ).toBeTruthy()
    await screen.findByText('Contas ativas')
    // "Departamentos" e "Equipes" também nomeiam atalhos do Menu rápido: busca na faixa.
    const faixa = within(screen.getByRole('region', { name: 'Indicadores estruturais' }))
    const indicador = (label) =>
      faixa.getByText(label).closest('article').textContent.replace(label, '')

    expect(indicador('Contas ativas')).toBe('112 não alocadas')
    expect(indicador('Departamentos')).toBe('3Inclui Central de Triagem')
    expect(indicador('Equipes')).toBe('85 técnicas · 3 da Central')
    expect(indicador('Perfis de acesso')).toMatch(/^\d+\d+ ativos?$/)
    // Dois gráficos reais lado a lado.
    expect(
      screen.getByRole('img', { name: /^Contas por função operacional, 12 contas/ }),
    ).toBeTruthy()
    expect(
      screen.getByRole('img', { name: 'Atendente Técnico: 4 ativas, 1 inativas' }),
    ).toBeTruthy()
    // Sem métricas operacionais de Tickets e Demandas.
    expect(screen.queryByText(/Tickets abertos|Demandas em andamento|SLA global/)).toBeNull()
    expect(screen.queryByRole('region', { name: /desempenho/i })).toBeNull()
    // Registros recentes: os 5 eventos mais recentes da Auditoria Geral (IS-13).
    const recentes = await screen.findByRole('list', { name: 'Registros recentes de auditoria' })
    const itens = within(recentes).getAllByRole('listitem')
    expect(itens).toHaveLength(5)
    const [ultimo] = [...getDb().eventos].sort(
      (a, b) => b.data_hora.localeCompare(a.data_hora) || b.id_evento - a.id_evento,
    )
    expect(itens[0].textContent).toContain(TIPOS_EVENTO[ultimo.tipo].nome)

    expect(
      within(screen.getByRole('link', { name: 'Ver tudo' }))
        .getByText('Ver tudo')
        .closest('a')
        .getAttribute('href'),
    ).toBe('/administracao/auditoria')

    // Menu rápido: as 6 áreas da Administração.
    const menu = within(screen.getByRole('navigation', { name: 'Menu rápido' }))
    const atalhos = menu.getAllByRole('link')
    expect(atalhos.map((l) => l.getAttribute('href'))).toEqual([
      '/administracao/usuarios',
      '/administracao/departamentos',
      '/administracao/equipes',
      '/administracao/perfis',
      '/administracao/status',
      '/administracao/auditoria',
    ])
    const titulos = [
      'Usuários',
      'Departamentos',
      'Equipes',
      'Perfis de Acesso',
      'Status de Atendimento',
      'Auditoria e Registros',
    ]
    atalhos.forEach((link, i) => expect(link.textContent).toContain(titulos[i]))
    fireEvent.click(menu.getByRole('link', { name: /^Usuários/ }))
    expect(await heading('Administração — Usuários')).toBeTruthy()
  })

  it('Gerente: operação de todos os departamentos, sem o bloco Meu desempenho', async () => {
    abrirComo(U.helena)
    await heading('Oi, Helena Oliveira')
    expect(
      screen.getByText('Gerente · Visão consolidada da operação em todos os departamentos.'),
    ).toBeTruthy()
    const tabela = await regiao('Distribuição operacional por departamento')

    // TK-2494 tem responsável na Central: Em triagem (PA-3.2); só TK-2495 está Na fila.
    expect(indicador('Tickets abertos')).toBe('121 na fila')
    expect(indicador('Demandas em andamento')).toBe('10Em 2 departamentos')
    expect(indicador('Demandas vencidas')).toBe('2Requer priorização')
    expect(indicador('SLA global')).toBe('83%10 de 12 demandas no prazo')
    expect(linha(tabela, 'Tecnologia da Informação')).toBe(
      // O motivo do tom âmbar acompanha o percentual (texto para leitores de tela).
      'Tecnologia da Informação8190% — 1 demanda em atraso',
    )
    expect(linha(tabela, 'Sistemas Corporativos')).toBe(
      'Sistemas Corporativos2150% — 1 demanda em atraso',
    )
    // A Central de Triagem recebe Tickets, não Demandas.
    expect(within(tabela).queryByText('Central de Triagem')).toBeNull()

    // "Meu desempenho" é exclusivo de Supervisor, Triagem e Técnico (13/12/2026).
    expect(screen.queryByRole('region', { name: /desempenho/i })).toBeNull()
  })

  it('Supervisor de Equipe: indicadores limitados à própria equipe', async () => {
    abrirComo(U.bruno)
    await heading('Oi, Bruno Santos')
    expect(
      screen.getByText(
        'Supervisor · Acompanhamento das demandas e carga da equipe Infraestrutura & Redes.',
      ),
    ).toBeTruthy()
    const membros = await regiao('Distribuição entre membros')

    expect(indicador('Demandas da equipe')).toBe('62 não atribuídas')
    expect(indicador('Em atendimento')).toBe('2Distribuídas entre 1 técnico')
    expect(indicador('Atenção urgente (SLA)')).toBe('1Próximas do vencimento ou vencidas')
    expect(indicador('SLA da equipe')).toBe('100%7 de 7 demandas no prazo')
    expect(linha(membros, 'Camila Duarte')).toBe('Camila Duarte4 / 51Disponível')
    expect(screen.queryByRole('region', { name: 'Distribuição por equipe' })).toBeNull()
    // Nomenclatura aprovada: "Fila da equipe" (antes "Fila Geral da Equipe").
    expect(within(membros).getByRole('link', { name: 'Fila da equipe' })).toBeTruthy()
    // No celular a tabela vira blocos "rótulo: valor", sem omitir colunas.
    const tabela = within(membros).getByRole('table')
    expect(tabela.parentElement.hasAttribute('data-empilhar')).toBe(true)
    expect(
      [...tabela.querySelectorAll('tbody td[data-rotulo]')].map((td) => td.dataset.rotulo),
    ).toEqual(['Ativas', 'Em revisão', 'Capacidade'])

    const atencao = screen.getByRole('region', { name: 'Requerem atenção' })
    expect(
      within(atencao)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      'DM-7811Restabelecer acesso à VPN corporativa · Camila DuarteAbrir',
      'DM-7818Trocar porta do switch da sala 12 · Sem responsávelAlocar',
      'DM-7802Liberar regra de firewall do ERP · Sem responsávelAlocar',
    ])
  })

  it('Supervisor de Equipe com duas equipes não vê dados fora do escopo', async () => {
    abrirComo(U.rafael)
    await heading('Oi, Rafael Lima')
    await regiao('Distribuição entre membros')
    // DM-7797 venceu o SLA: está na fila Vencida, sem responsável atual.
    expect(indicador('Demandas da equipe')).toBe('21 não atribuídas')
    expect(indicador('SLA da equipe')).toBe('50%1 de 2 demandas no prazo')
    expect(screen.queryByText(/Camila Duarte/)).toBeNull()
    expect(
      within(screen.getByRole('region', { name: 'Meu desempenho' })).getByText('1'),
    ).toBeTruthy()
  })

  it('Supervisor de Departamento: departamento e distribuição por equipe', async () => {
    abrirComo(U.carlos)
    await heading('Oi, Carlos Menezes')
    const equipes = await regiao('Distribuição por equipe')

    expect(indicador('Demandas do departamento')).toBe('83 não atribuídas')
    expect(indicador('SLA do departamento')).toBe('90%9 de 10 demandas no prazo')
    expect(linha(equipes, 'Infraestrutura & Redes')).toBe(
      'Infraestrutura & Redes60100% — 1 demanda próxima do vencimento',
    )
    expect(linha(equipes, 'Suporte Estações de Trabalho')).toBe('Suporte Estações de Trabalho00—')
    const membros = screen.getByRole('region', { name: 'Distribuição entre membros' })
    expect(within(membros).getAllByRole('row')).toHaveLength(4) // cabeçalho + 3 técnicos
    expect(within(membros).getByText(/Paulo Henrique/)).toBeTruthy() // Suporte Interno
    expect(screen.queryByText(/Rafael Lima/)).toBeNull() // Sistemas Corporativos
  })

  it('Atendente de Triagem: operação da Central', async () => {
    abrirComo(U.lucas)
    await heading('Oi, Lucas Ferreira')
    const analise = await regiao('Tickets aguardando análise')

    // TK-2494 já está Em triagem (PA-3.2): aguarda análise somente TK-2495.
    expect(indicador('Aguardando análise')).toBe('1Status: Na fila')
    // Em acompanhamento inclui Em triagem e Demandas geradas (M-01): TK-2494 conta.
    expect(indicador('Em acompanhamento')).toBe('11Na minha fila de tickets')
    expect(indicador('Em validação')).toBe('2Prontas para revisão')
    expect(indicador('Encerrados (7 dias)')).toBe('1Tickets encerrados pela Central')
    const aguardando = within(analise).getAllByRole('listitem')
    expect(aguardando.map((li) => li.textContent.slice(0, 7)).sort()).toEqual(['TK-2495'])
    expect(aguardando.find((li) => li.textContent.startsWith('TK-2495')).textContent).toBe(
      'TK-2495Impressora do financeiro sem conexãoluana.freitas@empresa.com.br · Hoje, 10:10Analisar',
    )
    const validar = screen.getByRole('region', { name: 'Validar demandas' })
    expect(within(validar).getAllByRole('listitem')).toHaveLength(2)

    // Proposta Stitch: texto auxiliar em pílula e "Meu desempenho" em lista com etiqueta.
    expect(screen.getByText('Status: Na fila').className).toContain('rounded-full')
    const desempenho = screen.getByRole('region', { name: 'Meu desempenho' })
    expect(within(desempenho).getByText('Central de Triagem')).toBeTruthy()
    expect(desempenho.textContent).toContain('Tempo médio')
    expect(desempenho.textContent).toContain('—')

    const emTriagem = screen.getByRole('region', { name: 'Tickets em triagem' })
    const itens = within(emTriagem).getAllByRole('listitem')
    expect(itens.map((li) => li.textContent.slice(0, 7))).toEqual(['TK-2494'])
    expect(itens[0].textContent).toContain('Em triagem')

    fireEvent.click(within(analise).getByRole('link', { name: 'Analisar TK-2495' }))
    expect(await heading('TK-2495 — Impressora do financeiro sem conexão')).toBeTruthy()
  })

  it('Atendente de Triagem: Ticket com Demandas geradas segue em triagem até o encaminhamento', async () => {
    const db = getDb()
    const lucas = db.usuarios.find((u) => u.id_usuario === U.lucas)
    const ticket = db.tickets.find((t) => t.numero_ticket === 2494)
    criarDemanda({ db, usuario: lucas, agora: AGORA.toISOString() }, ticket.id_ticket, {
      titulo: 'Conceder perfil fiscal à equipe contábil',
      id_subcategoria: 9,
      id_tipo_servico: 18,
      id_servico: 9,
      id_prioridade: 3,
      encaminhar: false,
    })
    abrirComo(U.lucas)
    await heading('Oi, Lucas Ferreira')
    const emTriagem = await regiao('Tickets em triagem')
    const [item] = within(emTriagem).getAllByRole('listitem')
    expect(item.textContent).toContain('TK-2494')
    expect(item.textContent).toContain('Demandas geradas')
    expect(indicador('Em acompanhamento')).toBe('11Na minha fila de tickets')
    fireEvent.click(within(emTriagem).getByRole('link', { name: 'Continuar TK-2494' }))
    expect(await heading(/^TK-2494 — /)).toBeTruthy()
  })

  it('Atendente Técnico: demandas próprias, prazos e fila da equipe', async () => {
    abrirComo(U.camila)
    await heading('Oi, Camila Duarte')
    const prazos = await regiao('Próximos prazos')
    expect(
      screen.getByText(
        'Atendente · Suas demandas atribuídas, prazos próximos e situação da equipe.',
      ),
    ).toBeTruthy()

    expect(indicador('Em atendimento')).toBe('2Limite simultâneo: 4 / 5')
    expect(indicador('Em revisão')).toBe('1Devolvidas pela Central de Triagem')
    expect(indicador('Meu SLA')).toBe('100%Encerradas nos últimos 30 dias')
    // Ordenadas pelo vencimento; a aguardando validação não entra.
    expect(
      within(prazos)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      'DM-7811 · TK-2483Restabelecer acesso à VPN corporativaSLA: 96% consumido · 10 min restantesExecutar',
      'DM-7814 · TK-2489Reinstalar certificado do Wi-Fi corporativoSLA: 16% consumido · 13h 30min restantesExecutar',
      'DM-7815 · TK-2486Liberar acesso à VPN para pasta de projetosSLA: 10% consumido · 21h 30min restantesExecutar',
    ])
    expect(
      screen.getByText('Há 2 demandas disponíveis na fila da equipe aguardando técnico.'),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: 'Minha Fila' }))
    expect(await heading('Minha Fila de Demandas')).toBeTruthy()
  })

  it('Atendente Técnico sem equipe: não consulta demandas de outras equipes', async () => {
    // Encerra o vínculo de Camila com a equipe (só no banco em memória do teste).
    for (const vinculo of getDb().equipeAtendentes) {
      if (vinculo.id_usuario === U.camila) vinculo.data_fim_vinculo = AGORA.toISOString()
    }
    const fetchOriginal = globalThis.fetch
    const consultas = []
    globalThis.fetch = (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input), 'http://localhost')
      if (url.pathname.endsWith('/demandas')) consultas.push(url.searchParams)
      return fetchOriginal(input, init)
    }
    try {
      abrirComo(U.camila)
      await heading('Oi, Camila Duarte')
      await regiao('Próximos prazos')

      expect(screen.getByText('Você ainda não está vinculado a uma equipe.')).toBeTruthy()
      expect(screen.queryByRole('link', { name: 'Ver fila da equipe' })).toBeNull()
      // Só a fila pessoal é consultada: nenhuma consulta de Demandas sem escopo.
      expect(consultas.length).toBeGreaterThan(0)
      expect(consultas.every((q) => q.get('responsavel') === 'eu')).toBe(true)
    } finally {
      globalThis.fetch = fetchOriginal
    }
  })

  it('Não Atribuído: situação da conta, sem indicadores e com áreas bloqueadas', async () => {
    abrirComo(U.beatriz)
    await heading('Oi, Beatriz Costa')
    expect(
      screen.getByText('Não alocado · Acompanhe o status da sua conta e alocação operacional.'),
    ).toBeTruthy()
    expect(screen.getByText('Nenhuma função operacional atribuída')).toBeTruthy()
    const conta = screen.getByRole('region', { name: 'Dados da conta' })
    expect(conta.textContent).toContain('StatusAtivo')
    expect(conta.textContent).toContain('DepartamentoNão definido')
    expect(conta.textContent).toContain('EquipeNão definida')
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    // Proposta Stitch: etiqueta "Não alocado" e atalho para a Central de Ajuda (PA-11.1).
    const situacao = screen.getByRole('region', { name: 'Situação da conta' })
    expect(within(situacao).getByText('Não alocado')).toBeTruthy()
    expect(
      within(situacao)
        .getByRole('link', { name: /Central de Ajuda/ })
        .getAttribute('href'),
    ).toBe('/ajuda')

    fireEvent.click(screen.getByRole('link', { name: /Acessar Meu Perfil/ }))
    expect(await heading('Meu Perfil')).toBeTruthy()
  })

  it('Não Atribuído não acessa as áreas operacionais', async () => {
    abrirComo(U.beatriz, '/demandas')
    expect(await heading('Acesso negado')).toBeTruthy()
  })
})
