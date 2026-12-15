// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import ToastProvider from '@/components/ui/ToastProvider'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'
import SessionProvider from '@/app/session/SessionProvider'
import { getDb } from '@/mocks/db'
import { byId } from '@/mocks/domain/base'
import { solicitarCancelamento } from '@/mocks/domain/demandas'
import { criarDemanda } from '@/mocks/domain/tickets'
import { AGORA, U } from '@/test/fixtures'
import { historicoFluxo } from '@/mocks/domain/auditoria'

/*
 * Triagem (Etapa 7): consulta de Tickets, Minha Fila, Detalhes do Ticket,
 * criação/encaminhamento de Demandas, encerramento, cancelamento e validação.
 * Os dados vêm da carga simulada (src/mocks/seed.js) e as operações passam
 * pela API simulada, que aplica as regras de negócio.
 */

function abrirComo(userId, path = '/triagem') {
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

const idTicket = (numero) => getDb().tickets.find((t) => t.numero_ticket === numero).id_ticket
const ticketPath = (numero) => `/triagem/tickets/${idTicket(numero)}`
const heading = (name) => screen.findByRole('heading', { level: 1, name })
const linhas = (tabela) => within(tabela).getAllByRole('row').slice(1)
const codigos = (tabela) =>
  linhas(tabela).map((tr) => within(tr).getAllByRole('cell')[0].textContent)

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

describe('Triagem e Monitoramento', () => {
  it('Assumir Ticket: indica o responsável e mantém o Ticket na fila compartilhada', async () => {
    abrirComo(U.fernanda)
    const tabela = await screen.findByRole('table')
    const linha = (codigo) => linhas(tabela).find((tr) => tr.textContent.includes(codigo))

    expect(linha('TK-2494').textContent).toContain('Lucas FerreiraEm atendimento')
    fireEvent.click(
      within(linha('TK-2494')).getByRole('button', { name: 'Assumir Ticket TK-2494' }),
    )

    await screen.findByText('TK-2494 assumido. Você é o Responsável pelo Ticket.')
    await waitFor(() =>
      expect(linha('TK-2494').textContent).toContain('Fernanda AlvesEm atendimento'),
    )
    expect(within(linha('TK-2494')).queryByRole('button', { name: /Assumir Ticket/ })).toBeNull()
    expect(linhas(tabela)).toHaveLength(14)
    // Ticket finalizado não oferece a ação.
    expect(within(linha('TK-2461')).queryByRole('button', { name: /Assumir Ticket/ })).toBeNull()
  })

  it('Prioridade do Ticket: maior prioridade das Demandas ou "Sem prioridade"', async () => {
    abrirComo(U.lucas)
    const tabela = await screen.findByRole('table')
    const linha = (codigo) => linhas(tabela).find((tr) => tr.textContent.includes(codigo))
    expect(within(linha('TK-2483')).getByText('Alta')).toBeTruthy()
    expect(within(linha('TK-2494')).getByText('Sem prioridade')).toBeTruthy()
    cleanup()

    abrirComo(U.lucas, ticketPath(2494))
    const resumo = await screen.findByRole('region', { name: 'Dados do ticket' })
    expect(within(resumo).getByText('Sem prioridade')).toBeTruthy()
    // Somente leitura: não há campo para editar a prioridade do Ticket.
    expect(within(resumo).queryByRole('combobox')).toBeNull()
  })

  it('Detalhes do Ticket mostram o histórico de responsáveis', async () => {
    abrirComo(U.fernanda, ticketPath(2494))
    await heading(/TK-2494/)
    fireEvent.click(await screen.findByRole('button', { name: 'Assumir Ticket TK-2494' }))
    fireEvent.click(screen.getByRole('button', { name: 'Detalhes' }))
    const historico = await screen.findByRole('region', { name: 'Histórico de responsáveis' })
    await waitFor(() => expect(within(historico).getAllByRole('listitem')).toHaveLength(2))
    const [atual, anterior] = within(historico).getAllByRole('listitem')
    expect(atual.textContent).toContain('Fernanda AlvesAtual')
    expect(anterior.textContent).toContain('Lucas Ferreira')
    expect(anterior.textContent).toContain(' até ')
  })

  it('funções sem operação na Triagem não veem a ação Assumir Ticket', async () => {
    abrirComo(U.helena)
    await screen.findByRole('table')
    expect(screen.queryByRole('button', { name: /Assumir Ticket/ })).toBeNull()
  })

  it('lista os tickets com status, responsável e filtros por status e busca', async () => {
    abrirComo(U.lucas)
    await heading('Triagem e Monitoramento')
    const tabela = await screen.findByRole('table')

    expect(linhas(tabela)).toHaveLength(14)
    expect(screen.getByRole('link', { name: 'Triagem e Monitoramento (14)' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Validação de Demandas (2)' })).toBeTruthy()

    const primeira = linhas(tabela)[0]
    expect(primeira.textContent).toContain('TK-2495')
    expect(primeira.textContent).toContain('Sem responsável')
    expect(primeira.textContent).toContain('Na fila')
    // Lista de Tickets (formato de lista preservado): dias corridos desde a criação.
    expect(primeira.textContent).toContain('Aberto hoje')
    expect(
      within(screen.getByRole('table')).getAllByText(/· Aberto (hoje|há [0-9]+ dias?)/),
    ).toHaveLength(14)
    expect(within(primeira).getByRole('link', { name: 'Analisar TK-2495' })).toBeTruthy()

    const filtros = screen.getByRole('group', { name: 'Status do ticket' })
    fireEvent.click(within(filtros).getByRole('button', { name: 'Cancelado (1)' }))
    expect(codigos(screen.getByRole('table'))).toEqual(['TK-2459'])

    fireEvent.click(within(filtros).getByRole('button', { name: 'Todos (14)' }))
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar tickets' }), {
      target: { value: 'módulo fiscal' },
    })
    expect(codigos(screen.getByRole('table'))).toEqual(['TK-2494'])
    // Com responsável na Central, TK-2494 está Em triagem (PA-3.2).
    expect(within(filtros).getByRole('button', { name: 'Em triagem (1)' })).toBeTruthy()
    expect(within(filtros).getByRole('button', { name: 'Na fila (0)' })).toBeTruthy()
    expect(within(filtros).getByRole('button', { name: 'Sem status (0)' })).toBeTruthy()

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar tickets' }), {
      target: { value: 'inexistente' },
    })
    expect(screen.getByText('Nenhum ticket encontrado')).toBeTruthy()
  })

  it('a ação da linha abre os Detalhes do Ticket', async () => {
    abrirComo(U.lucas)
    fireEvent.click(await screen.findByRole('link', { name: 'Analisar TK-2495' }))
    expect(await heading('TK-2495 — Impressora do financeiro sem conexão')).toBeTruthy()
    const trilha = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(trilha).getByRole('link', { name: 'Triagem' })).toBeTruthy()
  })
})

describe('Minha Fila de Tickets', () => {
  it('mostra os tickets do usuário em acompanhamento, sem encerrados ou cancelados', async () => {
    abrirComo(U.lucas, '/triagem/minha-fila')
    await heading('Minha Fila de Tickets')
    // Proposta v2: a fila é uma tabela; cada linha leva o código do Ticket.
    const cards = await screen.findByRole('region', { name: 'Minha fila de tickets' })
    const linhas = within(cards).getAllByRole('row').slice(1)
    const nomes = linhas.map((a) => a.getAttribute('aria-label'))

    expect(nomes).not.toContain('TK-2461') // encerrado
    expect(nomes).not.toContain('TK-2459') // cancelado
    expect(nomes).not.toContain('TK-2495') // sem responsável na Central

    // Todas as demandas finalizadas: pronto para a Triagem encerrar.
    const pronto = within(cards).getByRole('row', { name: 'TK-2472' })
    expect(pronto.textContent).toContain('Pronto para encerrar')
    expect(pronto.textContent).toContain('Todas finalizadas')
    expect(within(pronto).getByRole('link', { name: 'Encerrar TK-2472' })).toBeTruthy()
    // Card do Ticket: idade do registro em dias.
    expect(pronto.textContent).toMatch(/Aberto (hoje|há [0-9]+ dias?)/)

    const emAndamento = within(cards).getByRole('row', { name: 'TK-2483' })
    expect(emAndamento.textContent).toContain('Em andamento')
    expect(within(cards).getByRole('row', { name: 'TK-2478' }).textContent).toContain(
      'Em validação',
    )

    const semDemandas = within(cards).getByRole('row', { name: 'TK-2494' })
    expect(semDemandas.textContent).toContain('Aguardando encaminhamento')
  })
})

describe('Detalhes do Ticket', () => {
  it('exibe e-mail, demandas derivadas, assentamentos, resumo e regras', async () => {
    abrirComo(U.lucas, ticketPath(2483))
    await heading('TK-2483 — Falha de autenticação na VPN corporativa')

    const email = await screen.findByRole('region', {
      name: 'Mensagem original recebida por e-mail',
    })
    expect(email.textContent).toContain('marcos.silva@empresa.com.br')

    const demandas = screen.getByRole('region', { name: 'Demandas vinculadas ao ticket' })
    expect(within(demandas).getByRole('heading', { name: 'Demandas criadas' })).toBeTruthy()
    expect(within(demandas).getAllByRole('listitem')).toHaveLength(2)
    expect(within(demandas).getByRole('link', { name: 'Validar demanda DM-7804' })).toBeTruthy()

    // Responsáveis e regras ficam na aba "Detalhes" (proposta v2).
    fireEvent.click(screen.getByRole('button', { name: 'Detalhes' }))
    const regras = screen.getByRole('region', { name: 'Regras deste ticket' })
    expect(regras.textContent).toContain('O cancelamento direto está bloqueado')
    // PA-1.5: sem encerramento nem cancelamento automáticos.
    expect(regras.textContent).toContain('não é encerrado nem cancelado automaticamente')
    expect(regras.textContent).not.toContain('passa automaticamente a Cancelado')
    expect(regras.textContent).toContain('todas as 2 demandas estiverem validadas')
    expect(screen.getByRole('button', { name: 'Encerrar ticket' }).disabled).toBe(true)
    // Prazo de SLA individual por Demanda, sem prazo geral do Ticket.
    const demandas2483 = screen.getByRole('region', { name: 'Demandas vinculadas ao ticket' })
    expect(within(demandas2483).getAllByText(/Prazo restante: /)).toHaveLength(2)

    expect(screen.getByRole('button', { name: 'Cancelar ticket' }).disabled).toBe(true)
  })

  it('acompanha uma demanda vinculada (somente consulta)', async () => {
    abrirComo(U.lucas, ticketPath(2483))
    fireEvent.click(await screen.findByRole('button', { name: 'Acompanhar DM-7811' }))
    const dialogo = await screen.findByRole('dialog')
    expect(await within(dialogo).findByRole('region', { name: 'Histórico do fluxo' })).toBeTruthy()
    expect(dialogo.textContent).toContain('Infraestrutura & Redes')
    expect(within(dialogo).queryByRole('textbox')).toBeNull()
  })

  it('classifica e encaminha uma nova demanda pela hierarquia do catálogo', async () => {
    abrirComo(U.lucas, ticketPath(2494))
    await heading('TK-2494 — Erro de permissão no módulo fiscal do ERP')
    fireEvent.click(await screen.findByRole('button', { name: 'Criar demanda' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Criar demanda' })
    const campo = (nome) => within(dialogo).getByLabelText(new RegExp(`^${nome}`))

    // Validação: campos obrigatórios.
    fireEvent.click(await within(dialogo).findByRole('button', { name: 'Criar e encaminhar' }))
    expect(within(dialogo).getByText('Informe o título da demanda.')).toBeTruthy()
    expect(campo('Subcategoria').disabled).toBe(true)

    fireEvent.change(campo('Título da demanda'), {
      target: { value: 'Liberar permissão do módulo fiscal' },
    })
    // Classificação em cinco níveis, começando pelo Departamento.
    expect(campo('Categoria').disabled).toBe(true)
    fireEvent.change(campo('Departamento'), { target: { value: '3' } }) // Sistemas Corporativos
    fireEvent.change(campo('Categoria'), { target: { value: '3' } }) // Sistemas Corporativos
    expect(
      within(campo('Subcategoria'))
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([
      'Selecione a subcategoria',
      'Permissões ERP',
      'Emissão Fiscal',
      'Pastas Compartilhadas',
    ])
    fireEvent.change(campo('Subcategoria'), { target: { value: '9' } }) // Permissões ERP
    const destino = within(dialogo).getByRole('region', { name: 'Destino da demanda' })
    expect(destino.textContent).toContain('ERP & Fiscal')
    fireEvent.change(campo('Tipo de serviço'), { target: { value: '18' } }) // Requisição
    fireEvent.change(campo('Prioridade'), { target: { value: '3' } }) // Alta
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar e encaminhar' }))

    expect(await screen.findByText(/criada e encaminhada para ERP & Fiscal/)).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const demandas = screen.getByRole('region', { name: 'Demandas vinculadas ao ticket' })
    expect(await within(demandas).findByText('Liberar permissão do módulo fiscal')).toBeTruthy()
    expect(within(demandas).getByText('Pendente')).toBeTruthy()
    // Encaminhada: o cancelamento passa a ser bloqueado.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cancelar ticket' }).disabled).toBe(true),
    )

    const criada = getDb().demandas.find((d) => d.titulo === 'Liberar permissão do módulo fiscal')
    expect(criada).toMatchObject({ id_equipe: 6, id_usuario_responsavel: null })
  })

  it('cancela um ticket sem demandas mediante justificativa, sem reabertura', async () => {
    abrirComo(U.lucas, ticketPath(2495))
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar ticket' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar TK-2495' })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar ticket' }))
    expect(within(dialogo).getByText('Informe a justificativa do cancelamento.')).toBeTruthy()

    fireEvent.change(within(dialogo).getByLabelText('Justificativa', { exact: false }), {
      target: { value: 'Mensagem enviada por engano.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar ticket' }))

    expect(await screen.findByText('TK-2495 cancelado.')).toBeTruthy()
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Encerrar ticket' })).toBeNull(),
    )
    expect(await screen.findByText('O ticket foi cancelado e não pode ser reaberto.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Criar demanda' })).toBeNull()
  })

  it('encerra um ticket sem demandas somente com motivo', async () => {
    abrirComo(U.lucas, ticketPath(2494))
    fireEvent.click(await screen.findByRole('button', { name: 'Encerrar ticket' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Encerrar TK-2494' })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Encerrar ticket' }))
    expect(
      within(dialogo).getByText('Informe o motivo do encerramento de um ticket sem demandas.'),
    ).toBeTruthy()

    fireEvent.change(within(dialogo).getByLabelText('Motivo do encerramento', { exact: false }), {
      target: { value: 'Orientação enviada por e-mail; não houve necessidade técnica.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Encerrar ticket' }))
    expect(await screen.findByText('TK-2494 encerrado.')).toBeTruthy()
    expect(await screen.findByText('O ticket foi encerrado e não pode ser reaberto.')).toBeTruthy()
  })

  it('encerra manualmente o ticket sem demandas, com motivo e comunicação final', async () => {
    abrirComo(U.lucas, ticketPath(2494))
    fireEvent.click(await screen.findByRole('button', { name: 'Encerrar ticket' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Encerrar TK-2494' })
    fireEvent.change(within(dialogo).getByLabelText('Motivo do encerramento', { exact: false }), {
      target: { value: 'Solicitação resolvida durante a análise.' },
    })
    fireEvent.change(within(dialogo).getByLabelText('Comunicação final ao solicitante'), {
      target: { value: 'Orientação enviada. Obrigado pelo contato.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Encerrar ticket' }))

    expect(await screen.findByText('TK-2494 encerrado.')).toBeTruthy()
    expect(await screen.findByText('Orientação enviada. Obrigado pelo contato.')).toBeTruthy()
  })

  it('não encerra sozinho: a Triagem encerra o ticket com todas as demandas finalizadas', async () => {
    abrirComo(U.lucas, ticketPath(2472))
    await heading(/^TK-2472 — /)
    // Demanda validada: o Ticket fica Em validação até o encerramento explícito (PA-1.3/PA-3.7).
    expect(await screen.findByText('Em validação')).toBeTruthy()
    const encerrar = screen.getByRole('button', { name: 'Encerrar ticket' })
    expect(encerrar.disabled).toBe(false)
    fireEvent.click(encerrar)
    const dialogo = await screen.findByRole('dialog', { name: 'Encerrar TK-2472' })
    fireEvent.change(within(dialogo).getByLabelText('Comunicação final ao solicitante'), {
      target: { value: 'O teclado foi substituído. Obrigado pelo contato.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Encerrar ticket' }))
    expect(await screen.findByText('TK-2472 encerrado.')).toBeTruthy()
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Encerrar ticket' })).toBeNull(),
    )
  })

  it('a Central cancela uma demanda com justificativa, preservando o histórico', async () => {
    const eventosAntes = historicoFluxo(getDb()).filter(
      (h) => h.evento === 'CANCELAMENTO_CENTRAL',
    ).length
    abrirComo(U.lucas, ticketPath(2489))
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar demanda DM-7814' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar DM-7814' })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar demanda' }))
    expect(within(dialogo).getByText('Informe a justificativa do cancelamento.')).toBeTruthy()
    fireEvent.change(within(dialogo).getByLabelText('Justificativa', { exact: false }), {
      target: { value: 'Solicitante resolveu por conta própria.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar demanda' }))
    // Única demanda do Ticket: aviso do último cancelamento (PA-4, S1) antes de prosseguir.
    const aviso = await screen.findByRole('dialog', { name: 'Última demanda não finalizada' })
    // PA-1.5 (14/12/2026): o Ticket não é mais cancelado automaticamente.
    expect(within(aviso).getByRole('alert').textContent).toBe(
      'Esta é a última Demanda não finalizada deste Ticket. Ao cancelá-la, todas as Demandas estarão finalizadas e o Ticket ficará Em validação, pronto para o encerramento pela Central de Triagem ou pelo Gerente. Deseja continuar?',
    )
    fireEvent.click(within(aviso).getByRole('button', { name: 'Continuar com o cancelamento' }))
    // Responsável em atendimento: Confirmar encaminhamento antes do cancelamento.
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar encaminhamento' })
    expect(
      await within(confirmacao).findByText(
        'Nenhum serviço foi registrado por Camila Duarte nesta demanda.',
      ),
    ).toBeTruthy()
    fireEvent.click(within(confirmacao).getByRole('button', { name: 'Confirmar' }))
    expect(await screen.findByText('DM-7814 cancelada pela Central.')).toBeTruthy()
    const db = getDb()
    const dm = db.demandas.find((d) => d.numero_demanda === 7814)
    expect(byId(db, 'statusDemanda', dm.id_status_demanda).codigo).toBe('cancelado')
    // Única demanda cancelada: o Ticket fica Em validação, sem cancelamento automático (PA-1.5).
    expect(
      byId(db, 'statusTicket', byId(db, 'tickets', dm.id_ticket).id_status_ticket).codigo,
    ).toBe('em-validacao')
    // Confirmação após o aviso: exatamente um evento de cancelamento, sem duplicidade.
    const eventos = historicoFluxo(db).filter((h) => h.evento === 'CANCELAMENTO_CENTRAL')
    expect(eventos).toHaveLength(eventosAntes + 1)
    const daDemanda = eventos.filter((h) => h.id_demanda === dm.id_demanda)
    expect(daDemanda).toHaveLength(1)
    expect(daDemanda[0].descricao).toContain('Solicitante resolveu por conta própria.')
  })

  it('sem aviso de último cancelamento quando restam outras demandas não finalizadas', async () => {
    // TK-2483: DM-7811 (Em atendimento) e DM-7804 (Em validação, não finalizada).
    abrirComo(U.lucas, ticketPath(2483))
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar demanda DM-7811' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar DM-7811' })
    fireEvent.change(within(dialogo).getByLabelText('Justificativa', { exact: false }), {
      target: { value: 'Substituída por outra demanda.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar demanda' }))
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar encaminhamento' })
    expect(screen.queryByRole('dialog', { name: 'Última demanda não finalizada' })).toBeNull()
    await within(confirmacao).findByText(/Camila Duarte/)
    await waitFor(() =>
      expect(within(confirmacao).getByRole('button', { name: 'Confirmar' }).disabled).toBe(false),
    )
    fireEvent.click(within(confirmacao).getByRole('button', { name: 'Confirmar' }))
    expect(await screen.findByText('DM-7811 cancelada pela Central.')).toBeTruthy()
    const db = getDb()
    const ticket = byId(db, 'tickets', db.demandas.find((d) => d.numero_demanda === 7811).id_ticket)
    expect(byId(db, 'statusTicket', ticket.id_status_ticket).codigo).not.toBe('cancelado')
  })

  it('desistir no aviso de último cancelamento não altera a demanda nem o ticket', async () => {
    const db = getDb()
    const dm = db.demandas.find((d) => d.numero_demanda === 7814)
    const ticket = byId(db, 'tickets', dm.id_ticket)
    const [statusDemanda, statusTicket] = [dm.id_status_demanda, ticket.id_status_ticket]
    abrirComo(U.lucas, ticketPath(2489))
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar demanda DM-7814' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar DM-7814' })
    fireEvent.change(within(dialogo).getByLabelText('Justificativa', { exact: false }), {
      target: { value: 'Teste de desistência.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar demanda' }))
    const aviso = await screen.findByRole('dialog', { name: 'Última demanda não finalizada' })
    fireEvent.click(within(aviso).getByRole('button', { name: 'Voltar' }))
    // Volta ao formulário, com a justificativa preservada; nada foi enviado.
    const formulario = await screen.findByRole('dialog', { name: 'Cancelar DM-7814' })
    expect(within(formulario).getByLabelText('Justificativa', { exact: false }).value).toBe(
      'Teste de desistência.',
    )
    expect(dm.id_status_demanda).toBe(statusDemanda)
    expect(ticket.id_status_ticket).toBe(statusTicket)
    fireEvent.click(within(formulario).getByRole('button', { name: 'Voltar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(dm.id_status_demanda).toBe(statusDemanda)
    expect(
      historicoFluxo(db).some(
        (h) => h.id_demanda === dm.id_demanda && h.evento === 'CANCELAMENTO_CENTRAL',
      ),
    ).toBe(false)
  })

  it('aviso de último cancelamento com outra demanda encerrada não anuncia Ticket Cancelado', async () => {
    // TK-2483 com DM-7804 já encerrada: cancelar DM-7811 finaliza todas; o Ticket
    // fica Em validação até o encerramento explícito (PA-1.5).
    const db = getDb()
    db.demandas.find((d) => d.numero_demanda === 7804).id_status_demanda = db.statusDemanda.find(
      (s) => s.codigo === 'encerrada',
    ).id_status_demanda
    abrirComo(U.lucas, ticketPath(2483))
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar demanda DM-7811' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar DM-7811' })
    fireEvent.change(within(dialogo).getByLabelText('Justificativa', { exact: false }), {
      target: { value: 'Não será mais atendida.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar demanda' }))
    const aviso = await screen.findByRole('dialog', { name: 'Última demanda não finalizada' })
    expect(within(aviso).getByRole('alert').textContent).toContain(
      'o Ticket ficará Em validação, pronto para o encerramento',
    )
    expect(within(aviso).getByRole('alert').textContent).not.toContain('Cancelado')

    // Continuar: um único cancelamento; o Ticket não passa a Cancelado.
    fireEvent.click(within(aviso).getByRole('button', { name: 'Continuar com o cancelamento' }))
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar encaminhamento' })
    await within(confirmacao).findByText(/Camila Duarte/)
    await waitFor(() =>
      expect(within(confirmacao).getByRole('button', { name: 'Confirmar' }).disabled).toBe(false),
    )
    fireEvent.click(within(confirmacao).getByRole('button', { name: 'Confirmar' }))
    expect(await screen.findByText('DM-7811 cancelada pela Central.')).toBeTruthy()
    const dm = db.demandas.find((d) => d.numero_demanda === 7811)
    expect(
      historicoFluxo(db).filter(
        (h) => h.id_demanda === dm.id_demanda && h.evento === 'CANCELAMENTO_CENTRAL',
      ),
    ).toHaveLength(1)
    expect(
      byId(db, 'statusTicket', byId(db, 'tickets', dm.id_ticket).id_status_ticket).codigo,
    ).toBe('em-validacao')
  })

  it('registra assentamento imutável no ticket', async () => {
    abrirComo(U.lucas, ticketPath(2483))
    const campo = await screen.findByRole('textbox', { name: 'Novo assentamento do ticket' })
    fireEvent.change(campo, { target: { value: 'Solicitante informado sobre o andamento.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(await screen.findByText('Assentamento registrado no ticket.')).toBeTruthy()
    const lista = screen.getByRole('region', { name: 'Assentamentos do ticket' })
    expect(await within(lista).findByText('Solicitante informado sobre o andamento.')).toBeTruthy()
    expect(campo.value).toBe('')
  })
})

describe('Nova demanda pelas filas (Triagem e Gerente em contingência)', () => {
  const FILAS = [
    ['/triagem/minha-fila', 'Minha Fila de Tickets'],
    ['/demandas/equipe', /^Oi, /], // Atendimento em equipe: cabeçalho com saudação
  ]

  it.each([
    ['Atendente de Triagem', U.lucas],
    ['Gerente', U.helena],
  ])('%s vê "Nova demanda" nas filas abrangidas', async (_, usuario) => {
    for (const [path, titulo] of FILAS) {
      abrirComo(usuario, path)
      await heading(titulo)
      expect(await screen.findByRole('button', { name: 'Nova demanda' })).toBeTruthy()
      cleanup()
    }
  })

  it.each([
    ['Supervisor', U.bruno],
    ['Supervisor de Departamento', U.carlos],
    ['Atendente Técnico', U.camila],
  ])('%s não vê "Nova demanda"', async (_, usuario) => {
    abrirComo(usuario, '/demandas/equipe')
    await heading(/^Oi, /)
    await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull())
    expect(screen.queryByRole('button', { name: 'Nova demanda' })).toBeNull()
  })

  it('Gerente cria a demanda com pré-seleção obrigatória do ticket', async () => {
    abrirComo(U.helena, '/demandas/equipe')
    fireEvent.click(await screen.findByRole('button', { name: 'Nova demanda' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Criar demanda' })
    const campo = (nome) => within(dialogo).getByLabelText(new RegExp(`^${nome}`))

    const seletor = await within(dialogo).findByRole('combobox', { name: /^Ticket relacionado/ })
    await waitFor(() => expect(seletor.disabled).toBe(false))
    expect(campo('Departamento').disabled).toBe(true)
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar e encaminhar' }))
    expect(within(dialogo).getByText('Selecione o ticket relacionado.')).toBeTruthy()

    fireEvent.change(seletor, { target: { value: String(idTicket(2494)) } })
    expect(
      await within(dialogo).findByRole('region', { name: 'Dados do ticket relacionado' }),
    ).toBeTruthy()
    fireEvent.change(campo('Título da demanda'), { target: { value: 'Perfil fiscal' } })
    fireEvent.change(campo('Departamento'), { target: { value: '3' } })
    fireEvent.change(campo('Categoria'), { target: { value: '3' } })
    fireEvent.change(campo('Subcategoria'), { target: { value: '9' } })
    fireEvent.change(campo('Tipo de serviço'), { target: { value: '18' } })
    fireEvent.change(campo('Prioridade'), { target: { value: '3' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar e encaminhar' }))

    expect(await screen.findByText(/criada e encaminhada para ERP & Fiscal/)).toBeTruthy()
    expect(getDb().demandas.filter((d) => d.id_ticket === idTicket(2494))).toHaveLength(1)
  })
})

describe('Finalização', () => {
  const abas = () =>
    within(screen.getByRole('navigation', { name: 'Seções da Triagem' })).getAllByRole('link')
  const cards = (nome) =>
    within(screen.getByRole('list', { name: nome }))
      .getAllByRole('article')
      .map((c) => c.getAttribute('aria-label'))

  it('é a 5ª aba e lista só os tickets com todas as demandas validadas', async () => {
    abrirComo(U.lucas, '/triagem/finalizacao')
    await heading('Finalização')
    await screen.findByRole('link', { name: 'Finalização (1)' })
    expect(abas()).toHaveLength(5)
    expect(abas()[4].textContent).toContain('Finalização (1)')
    expect(abas()[4].getAttribute('aria-current')).toBe('page')
    expect(cards('Tickets prontos para encerrar')).toEqual(['TK-2472'])

    // Encerrados recentemente: só consulta, sem alterar o contador da aba.
    fireEvent.click(screen.getByRole('button', { name: /^Encerrados recentemente/ }))
    expect(cards('Tickets encerrados')).toEqual(['TK-2461'])
    expect(screen.queryByRole('button', { name: /^Encerrar ticket/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Finalização (1)' })).toBeTruthy()
  })

  it('uma demanda cancelada ou em aberto tira o ticket da lista', async () => {
    const db = getDb()
    const pendente = db.statusDemanda.find((s) => s.codigo === 'em-revisao')
    db.demandas.find((d) => d.id_ticket === idTicket(2472)).id_status_demanda =
      pendente.id_status_demanda
    abrirComo(U.lucas, '/triagem/finalizacao')
    expect(await screen.findByText('Nenhum ticket pronto para encerrar')).toBeTruthy()
    expect(await screen.findByRole('link', { name: 'Finalização (0)' })).toBeTruthy()
  })

  it('encerra o ticket pela aba, abre os detalhes e o encerrado não reabre', async () => {
    const router = abrirComo(U.lucas, '/triagem/finalizacao')
    fireEvent.click(await screen.findByRole('button', { name: 'Encerrar ticket TK-2472' }))
    const modal = await screen.findByRole('dialog', { name: 'Encerrar TK-2472' })
    expect(modal.textContent).toContain('Tickets encerrados não são reabertos.')
    fireEvent.click(within(modal).getByRole('button', { name: 'Encerrar ticket' }))

    expect(await screen.findByRole('link', { name: 'Finalização (0)' })).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(getDb().tickets.find((t) => t.numero_ticket === 2472).data_encerramento).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /^Encerrados recentemente/ }))
    expect(cards('Tickets encerrados')).toEqual(['TK-2472', 'TK-2461'])
    fireEvent.click(screen.getByRole('link', { name: 'Ver detalhes de TK-2472' }))
    await heading(/^TK-2472 — /)
    expect(router.state.location.pathname).toBe(ticketPath(2472))
    expect(screen.queryByRole('button', { name: /Reabrir|^Encerrar ticket/ })).toBeNull()
  })
})

describe('Fila Vencida', () => {
  it('lista as demandas vencidas com responsável anterior e tempo fora do SLA', async () => {
    abrirComo(U.lucas, '/triagem/vencida')
    expect(await heading('Fila Vencida')).toBeTruthy()
    expect(await screen.findByRole('link', { name: 'Fila Vencida (2)' })).toBeTruthy()
    const lista = await screen.findByRole('region', { name: 'Demandas vencidas' })
    const card = within(lista).getByRole('article', { name: 'DM-7797' })
    expect(card.textContent).toContain('Corrigir rejeição na transmissão de NF-e')
    expect(card.textContent).toContain('Responsável anterior: Rafael Lima')
    expect(card.textContent).toMatch(/Fora do SLA há \d/)
    expect(card.textContent).toMatch(/Criada (hoje|há \d+ dias?)/)
    expect(within(card).getByText('Vencida')).toBeTruthy()
    expect(within(lista).getByRole('article', { name: 'DM-7820' }).textContent).toContain(
      'Responsável anterior: Paulo Henrique',
    )
  })

  it('reencaminha a demanda à fila da equipe', async () => {
    abrirComo(U.lucas, '/triagem/vencida')
    const card = await screen.findByRole('article', { name: 'DM-7797' })
    fireEvent.click(within(card).getByRole('button', { name: 'Reencaminhar à equipe DM-7797' }))
    expect(
      await screen.findByText('DM-7797 reencaminhada à fila da equipe ERP & Fiscal.'),
    ).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('article', { name: 'DM-7797' })).toBeNull())
    // Reencaminhada a última, a fila fica vazia.
    fireEvent.click(screen.getByRole('button', { name: 'Reencaminhar à equipe DM-7820' }))
    expect(await screen.findByText('Nenhuma demanda vencida')).toBeTruthy()
  })

  it('encaminha a demanda a um atendente da equipe', async () => {
    abrirComo(U.lucas, '/triagem/vencida')
    const card = await screen.findByRole('article', { name: 'DM-7820' })
    fireEvent.click(within(card).getByRole('button', { name: 'Encaminhar para atendente DM-7820' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Encaminhar DM-7820 para atendente' })
    const campo = within(dialogo).getByLabelText('Atendente', { exact: false })
    await within(dialogo).findByRole('option', { name: 'Paulo Henrique (responsável anterior)' })
    expect(within(dialogo).getByRole('option', { name: 'Marina Costa' })).toBeTruthy()
    fireEvent.change(campo, { target: { value: String(U.paulo) } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Encaminhar' }))
    expect(await screen.findByText('DM-7820 encaminhada para Paulo Henrique.')).toBeTruthy()
  })

  it('cancela a demanda com justificativa', async () => {
    abrirComo(U.lucas, '/triagem/vencida')
    const card = await screen.findByRole('article', { name: 'DM-7797' })
    fireEvent.click(within(card).getByRole('button', { name: 'Cancelar demanda DM-7797' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar DM-7797' })
    fireEvent.change(within(dialogo).getByLabelText('Justificativa', { exact: false }), {
      target: { value: 'Atendimento não será mais realizado.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar demanda' }))
    // Única demanda do Ticket: aviso do último cancelamento (PA-4, S1).
    const aviso = await screen.findByRole('dialog', { name: 'Última demanda não finalizada' })
    fireEvent.click(within(aviso).getByRole('button', { name: 'Continuar com o cancelamento' }))
    expect(await screen.findByText('DM-7797 cancelada pela Central.')).toBeTruthy()
    const db = getDb()
    const dm = db.demandas.find((d) => d.numero_demanda === 7797)
    expect(
      historicoFluxo(db).filter(
        (h) => h.id_demanda === dm.id_demanda && h.evento === 'CANCELAMENTO_CENTRAL',
      ),
    ).toHaveLength(1)
  })

  it('a Central consulta detalhes e Checklist da demanda vencida', async () => {
    abrirComo(U.lucas, '/triagem/vencida')
    const card = await screen.findByRole('article', { name: 'DM-7797' })
    fireEvent.click(within(card).getByRole('link', { name: 'Ver detalhes DM-7797' }))
    expect(await heading(/^DM-7797 — /)).toBeTruthy()
    expect(await screen.findByRole('region', { name: 'Serviços realizados' })).toBeTruthy()
  })

  it('perfis sem operação na Central apenas consultam', async () => {
    abrirComo(U.helena, '/triagem/vencida')
    const card = await screen.findByRole('article', { name: 'DM-7797' })
    expect(within(card).queryByRole('button', { name: 'Reencaminhar à equipe DM-7797' })).toBeNull()
    expect(within(card).getByRole('link', { name: 'Ver detalhes DM-7797' })).toBeTruthy()
  })

  it('Detalhes do Ticket mostram o prazo de cada demanda e o responsável anterior da vencida', async () => {
    abrirComo(U.lucas, ticketPath(2476))
    const demandas = await screen.findByRole('region', { name: 'Demandas vinculadas ao ticket' })
    expect(demandas.textContent).toContain('Responsável anterior: Rafael Lima')
    expect(demandas.textContent).toMatch(/Fora do SLA há \d/)
  })
})

describe('Validação de Demandas', () => {
  it('mostra o pedido de cancelamento e, aprovado, a demanda fica Cancelada e o ticket Em validação', async () => {
    const db = getDb()
    const dm = db.demandas.find((d) => d.numero_demanda === 7814)
    solicitarCancelamento(
      { db, usuario: byId(db, 'usuarios', U.camila), agora: new Date(AGORA).toISOString() },
      dm.id_demanda,
      { justificativa: 'Solicitante desistiu da solicitação.' },
    )
    abrirComo(U.lucas, `/triagem/validacao?demanda=${dm.id_demanda}`)
    const fila = await screen.findByRole('region', { name: 'Demandas em validação' })
    expect(within(fila).getByText('Pedido de cancelamento')).toBeTruthy()
    const pedido = await screen.findByRole('region', { name: 'Pedido de cancelamento' })
    expect(pedido.textContent).toContain('Solicitante desistiu da solicitação.')

    fireEvent.click(screen.getByRole('button', { name: /^Aprovar validação DM-/ }))
    expect(await screen.findByText('Cancelamento de DM-7814 aprovado.')).toBeTruthy()
    expect(byId(db, 'statusDemanda', dm.id_status_demanda).codigo).toBe('cancelado')
    // PA-1.5: sem cancelamento automático do Ticket; aguarda o encerramento explícito.
    const ticket = db.tickets.find((t) => t.id_ticket === dm.id_ticket)
    expect(byId(db, 'statusTicket', ticket.id_status_ticket).codigo).toBe('em-validacao')
  })

  it('devolve com parecer obrigatório e aprova a demanda seguinte', async () => {
    abrirComo(U.lucas, '/triagem/validacao')
    await heading('Validação de Demandas')
    const fila = await screen.findByRole('region', { name: 'Demandas em validação' })
    expect(within(fila).getAllByRole('listitem')).toHaveLength(2)

    const decisao = screen.getByRole('region', { name: 'Conferência e decisão de validação' })
    const primeira = within(fila).getAllByRole('button')[0]
    const codigo = primeira.textContent.match(/DM-\d+/)[0]
    expect(primeira.getAttribute('aria-pressed')).toBe('true')
    expect(
      await within(decisao).findByRole('heading', { name: 'Serviços realizados' }),
    ).toBeTruthy()

    fireEvent.click(within(decisao).getByRole('button', { name: /^Devolver para revisão DM-/ }))
    expect(
      within(decisao).getByText('Informe a justificativa para devolver a demanda para revisão.'),
    ).toBeTruthy()

    fireEvent.change(within(decisao).getByRole('textbox'), {
      target: { value: 'Faltou confirmar o acesso com o solicitante.' },
    })
    fireEvent.click(within(decisao).getByRole('button', { name: /^Devolver para revisão DM-/ }))
    expect(await screen.findByText(`${codigo} devolvida para revisão da equipe.`)).toBeTruthy()
    await waitFor(() => expect(within(fila).getAllByRole('listitem')).toHaveLength(1))

    const devolvida = getDb().demandas.find((d) => `DM-${d.numero_demanda}` === codigo)
    expect(
      getDb().statusDemanda.find((s) => s.id_status_demanda === devolvida.id_status_demanda).codigo,
    ).toBe('em-revisao')

    const restante = screen.getByRole('region', { name: 'Conferência e decisão de validação' })
    fireEvent.click(await within(restante).findByRole('button', { name: /^Aprovar validação DM-/ }))
    expect(await screen.findByText(/^DM-[0-9]+ aprovada\.$/)).toBeTruthy()
    expect(await screen.findByText('Nenhuma demanda em validação')).toBeTruthy()
  })

  it('abre com a demanda indicada na URL', async () => {
    const dm7804 = getDb().demandas.find((d) => d.numero_demanda === 7804).id_demanda
    abrirComo(U.lucas, `/triagem/validacao?demanda=${dm7804}`)
    const fila = await screen.findByRole('region', { name: 'Demandas em validação' })
    const botao = within(fila)
      .getAllByRole('button')
      .find((b) => b.textContent.includes('DM-7804'))
    expect(botao.getAttribute('aria-pressed')).toBe('true')
  })
})

describe('Acesso à Triagem', () => {
  it('Atendente Técnico abre o Ticket pela Consulta, sem operar', async () => {
    abrirComo(U.camila, `/consulta/tickets/${idTicket(2495)}`)
    await heading('TK-2495 — Impressora do financeiro sem conexão')
    await screen.findByRole('region', { name: 'Demandas vinculadas ao ticket' })
    expect(screen.queryByRole('button', { name: 'Criar demanda' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancelar ticket' })).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'Novo assentamento do ticket' })).toBeNull()
  })

  it('Validação sem decisão para quem não é da Triagem', async () => {
    abrirComo(U.helena, '/triagem/validacao')
    await screen.findByRole('region', { name: 'Demandas em validação' })
    expect(
      await screen.findByText('A validação das demandas é realizada pelo Atendente de Triagem.'),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Aprovar validação/ })).toBeNull()
  })

  it('usuário sem função operacional não acessa a Triagem', async () => {
    abrirComo(U.beatriz, '/triagem/validacao')
    expect(await screen.findByRole('heading', { name: /Acesso negado/i })).toBeTruthy()
  })
})

describe('Gatilhos do Ticket na interface — Bloco 2 do Ciclo 5 (PA-3)', () => {
  const classificacao = { id_subcategoria: 9, id_tipo_servico: 18, id_prioridade: 3 }
  const criarSemEncaminhar = (numero, titulo) => {
    const db = getDb()
    return criarDemanda(
      { db, usuario: byId(db, 'usuarios', U.lucas), agora: new Date(AGORA).toISOString() },
      idTicket(numero),
      { ...classificacao, titulo, encaminhar: false },
    )
  }
  const statusTicket = (numero) => {
    const db = getDb()
    return byId(db, 'statusTicket', byId(db, 'tickets', idTicket(numero)).id_status_ticket).codigo
  }

  it('cria a demanda sem encaminhar e a encaminha depois (PA-3.3 e PA-3.4)', async () => {
    abrirComo(U.lucas, ticketPath(2494))
    await heading('TK-2494 — Erro de permissão no módulo fiscal do ERP')
    fireEvent.click(await screen.findByRole('button', { name: 'Criar demanda' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Criar demanda' })
    const campo = (nome) => within(dialogo).getByLabelText(new RegExp(`^${nome}`))
    await within(dialogo).findByRole('button', { name: 'Criar sem encaminhar' })
    fireEvent.change(campo('Título da demanda'), { target: { value: 'Revisar perfil fiscal' } })
    fireEvent.change(campo('Departamento'), { target: { value: '3' } })
    fireEvent.change(campo('Categoria'), { target: { value: '3' } })
    fireEvent.change(campo('Subcategoria'), { target: { value: '9' } })
    fireEvent.change(campo('Tipo de serviço'), { target: { value: '18' } })
    fireEvent.change(campo('Prioridade'), { target: { value: '3' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar sem encaminhar' }))

    expect(
      await screen.findByText(/criada, aguardando encaminhamento para ERP & Fiscal/),
    ).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const demandas = screen.getByRole('region', { name: 'Demandas vinculadas ao ticket' })
    expect(await within(demandas).findByText(/Aguardando encaminhamento/)).toBeTruthy()
    expect(statusTicket(2494)).toBe('demandas-geradas')
    // Nenhuma demanda encaminhada: o cancelamento continua permitido (PA-3.8).
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cancelar ticket' }).disabled).toBe(false),
    )

    const criada = getDb().demandas.find((d) => d.titulo === 'Revisar perfil fiscal')
    fireEvent.click(
      within(demandas).getByRole('button', {
        name: `Encaminhar demanda DM-${criada.numero_demanda}`,
      }),
    )
    expect(await screen.findByText(/encaminhada para ERP & Fiscal\./)).toBeTruthy()
    expect(criada.encaminhada).toBe(true)
    expect(statusTicket(2494)).toBe('distribuido')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cancelar ticket' }).disabled).toBe(true),
    )
    expect(within(demandas).queryByRole('button', { name: /^Encaminhar demanda/ })).toBeNull()
  })

  it('cancela o ticket e, em cascata, as demandas não encaminhadas (PA-3.8)', async () => {
    const a = criarSemEncaminhar(2494, 'Primeira necessidade')
    const b = criarSemEncaminhar(2494, 'Segunda necessidade')
    abrirComo(U.lucas, ticketPath(2494))
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar ticket' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar TK-2494' })
    expect(dialogo.textContent).toContain(
      'As 2 demandas ainda não encaminhadas também serão canceladas',
    )
    fireEvent.change(within(dialogo).getByLabelText('Justificativa', { exact: false }), {
      target: { value: 'Solicitação duplicada.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar ticket' }))
    expect(await screen.findByText('TK-2494 cancelado.')).toBeTruthy()
    const db = getDb()
    for (const demanda of [a, b]) {
      expect(byId(db, 'statusDemanda', demanda.id_status_demanda).codigo).toBe('cancelado')
    }
    expect(statusTicket(2494)).toBe('cancelado')
  })

  it('Gerente encerra o ticket nos Detalhes; não assume nem registra assentamento', async () => {
    abrirComo(U.helena, ticketPath(2494))
    await heading('TK-2494 — Erro de permissão no módulo fiscal do ERP')
    expect(await screen.findByRole('button', { name: 'Cancelar ticket' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Assumir Ticket/ })).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'Novo assentamento do ticket' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar ticket' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Encerrar TK-2494' })
    fireEvent.change(within(dialogo).getByLabelText('Motivo do encerramento', { exact: false }), {
      target: { value: 'Resolvido durante a análise.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Encerrar ticket' }))
    expect(await screen.findByText('TK-2494 encerrado.')).toBeTruthy()
    expect(statusTicket(2494)).toBe('encerrado')
  })

  it('Supervisor apenas consulta: sem encerrar, cancelar ou encaminhar', async () => {
    criarSemEncaminhar(2494, 'Necessidade em análise')
    abrirComo(U.bruno, `/consulta/tickets/${idTicket(2494)}`)
    await heading('TK-2494 — Erro de permissão no módulo fiscal do ERP')
    const demandas = await screen.findByRole('region', { name: 'Demandas vinculadas ao ticket' })
    expect(await within(demandas).findByText(/Aguardando encaminhamento/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Encerrar ticket' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancelar ticket' })).toBeNull()
    expect(within(demandas).queryByRole('button', { name: /^Encaminhar demanda/ })).toBeNull()
  })
})
