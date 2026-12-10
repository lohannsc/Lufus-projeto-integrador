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
    await heading('Visão Geral — Administrador')
    const tabela = await regiao('Contas por perfil de acesso')

    expect(indicador('Usuários cadastrados')).toBe('1211 contas ativas · 1 inativa')
    expect(indicador('Departamentos')).toBe('3Inclui Central de Atendimento')
    expect(indicador('Equipes técnicas')).toBe('55 ativas · 0 inativas')
    expect(linha(tabela, 'Atendente Técnico')).toBe('Atendente Técnico41Ver contas')
    expect(linha(tabela, 'Usuário não alocado')).toBe('Usuário não alocado11Ver contas')
    expect(screen.queryByRole('region', { name: /desempenho/i })).toBeNull()
    expect(screen.getByText('Nenhum registro de auditoria disponível.')).toBeTruthy()

    fireEvent.click(within(tabela).getByRole('link', { name: 'Ver contas: Gerente' }))
    expect(await heading('Administração — Usuários')).toBeTruthy()
  })

  it('Gerente: operação de todos os departamentos e desempenho sem fonte de dados', async () => {
    abrirComo(U.helena)
    await heading('Visão Geral — Gerente')
    const tabela = await regiao('Distribuição operacional por departamento')

    expect(indicador('Tickets abertos')).toBe('112 na fila')
    expect(indicador('Demandas em andamento')).toBe('9Em 2 departamentos')
    expect(indicador('Demandas vencidas')).toBe('1Requer priorização')
    expect(indicador('SLA global')).toBe('91%10 de 11 demandas no prazo')
    expect(linha(tabela, 'Tecnologia da Informação')).toBe(
      // O motivo do tom âmbar acompanha o percentual (texto para leitores de tela).
      'Tecnologia da Informação70100% — 1 demanda próxima do vencimento',
    )
    expect(linha(tabela, 'Sistemas Corporativos')).toBe(
      'Sistemas Corporativos2150% — 1 demanda em atraso',
    )
    // A Central de Atendimento recebe Tickets, não Demandas.
    expect(within(tabela).queryByText('Central de Atendimento')).toBeNull()

    const desempenho = screen.getByRole('region', { name: 'Desempenho pessoal' })
    expect(within(desempenho).getAllByText('Sem dados disponíveis')).toHaveLength(2)
  })

  it('Supervisor de Equipe: indicadores limitados à própria equipe', async () => {
    abrirComo(U.bruno)
    await heading('Visão Geral — Supervisor')
    expect(
      screen.getByText('Acompanhamento das demandas e carga da equipe Infraestrutura & Redes.'),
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
      'DM-7818Trocar porta do switch da sala 12 · Não atribuídoAlocar',
      'DM-7802Liberar regra de firewall do ERP · Não atribuídoAlocar',
    ])
  })

  it('Supervisor de Equipe com duas equipes não vê dados fora do escopo', async () => {
    abrirComo(U.rafael)
    await heading('Visão Geral — Supervisor')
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
    await heading('Visão Geral — Supervisor')
    const equipes = await regiao('Distribuição por equipe')

    expect(indicador('Demandas do departamento')).toBe('72 não atribuídas')
    expect(indicador('SLA do departamento')).toBe('100%9 de 9 demandas no prazo')
    expect(linha(equipes, 'Infraestrutura & Redes')).toBe(
      'Infraestrutura & Redes60100% — 1 demanda próxima do vencimento',
    )
    expect(linha(equipes, 'Suporte Estações de Trabalho')).toBe('Suporte Estações de Trabalho00—')
    const membros = screen.getByRole('region', { name: 'Distribuição entre membros' })
    expect(within(membros).getAllByRole('row')).toHaveLength(3) // cabeçalho + 2 técnicos
    expect(screen.queryByText(/Paulo Henrique/)).toBeNull() // Sistemas Corporativos
  })

  it('Atendente de Triagem: operação da Central', async () => {
    abrirComo(U.lucas)
    await heading('Visão Geral — Atendente de Triagem')
    const analise = await regiao('Tickets aguardando análise')

    expect(indicador('Aguardando análise')).toBe('2Status: Na fila')
    expect(indicador('Em acompanhamento')).toBe('9Na minha fila de tickets')
    expect(indicador('Aguardando validação')).toBe('2Prontas para revisão')
    expect(indicador('Encerrados (7 dias)')).toBe('1Tickets encerrados pela Central')
    const aguardando = within(analise).getAllByRole('listitem')
    expect(aguardando.map((li) => li.textContent.slice(0, 7)).sort()).toEqual([
      'TK-2494',
      'TK-2495',
    ])
    expect(aguardando.find((li) => li.textContent.startsWith('TK-2495')).textContent).toBe(
      'TK-2495Impressora do financeiro sem conexãoluana.freitas@empresa.com.br · Hoje, 10:10Analisar',
    )
    const validar = screen.getByRole('region', { name: 'Validar demandas' })
    expect(within(validar).getAllByRole('listitem')).toHaveLength(2)

    fireEvent.click(within(analise).getByRole('link', { name: 'Analisar TK-2495' }))
    expect(await heading('TK-2495 — Impressora do financeiro sem conexão')).toBeTruthy()
  })

  it('Atendente Técnico: demandas próprias, prazos e fila da equipe', async () => {
    abrirComo(U.camila)
    await heading('Visão Geral — Atendente Técnico')
    const prazos = await regiao('Próximos prazos')

    expect(indicador('Em atendimento')).toBe('2Limite simultâneo: 4 / 5')
    expect(indicador('Em revisão')).toBe('1Devolvidas pela Central de Atendimento')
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
      await heading('Visão Geral — Atendente Técnico')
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
    await heading('Visão Geral')
    expect(screen.getByText('Nenhuma função operacional atribuída')).toBeTruthy()
    const conta = screen.getByRole('region', { name: 'Dados da conta' })
    expect(conta.textContent).toContain('StatusAtivo')
    expect(conta.textContent).toContain('DepartamentoNão definido')
    expect(conta.textContent).toContain('EquipeNão definida')
    expect(screen.queryAllByRole('article')).toHaveLength(0)

    fireEvent.click(screen.getByRole('link', { name: 'Acessar Meu Perfil' }))
    expect(await heading('Meu Perfil')).toBeTruthy()
  })

  it('Não Atribuído não acessa as áreas operacionais', async () => {
    abrirComo(U.beatriz, '/demandas')
    expect(await heading('Acesso negado')).toBeTruthy()
  })
})
