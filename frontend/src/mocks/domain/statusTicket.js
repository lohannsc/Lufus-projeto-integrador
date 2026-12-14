import { byId, codigoStatusDemanda, codigoStatusTicket, statusTicketPorCodigo } from './base'
import { registrarHistorico } from './fluxo'

/*
 * Status do Ticket — decisões do Ciclo 4 (14/12/2026; docs/decisoes-ciclo-4-2026-12-14.md).
 *
 * Gatilhos (PA-3):
 *  - PA-3.1: o Ticket recebido por e-mail nasce Na fila (`colocarNaFila`); NULL
 *    (Sem status, M-01) fica restrito à pré-ingestão.
 *  - PA-3.2: assumir/iniciar a triagem de um Ticket Na fila → Em triagem
 *    (`iniciarTriagem`); trocas posteriores de responsável não mudam o status.
 *  - PA-3.3 a PA-3.6: toda mudança nas Demandas do Ticket (criação,
 *    encaminhamento, entrada/saída de Em atendimento, validação, vencimento,
 *    cancelamento) chama `atualizarStatusTicket`, que aplica a matriz da PA-1.
 *  - PA-3.7/PA-3.8: Encerrado e Cancelado só por ação explícita (tickets.js).
 * `aplicar` não grava transição nem histórico quando o status não muda (PA-3.6).
 */

/*
 * Status consolidado do Ticket — PA-1 (matriz de precedência) e PA-3.6
 * (reavaliação), decisões de 14/12/2026 (docs/decisoes-ciclo-4-2026-12-14.md).
 *
 * Função pura: não lê o banco, não grava nem registra histórico. Recebe o
 * status atual do Ticket e as Demandas vinculadas e devolve o código do status
 * consolidado. Ordem estrita:
 *  1. PA-1.1 — ao menos uma Demanda Em atendimento → Em andamento;
 *  2. PA-3.4 — ao menos uma Demanda criada e ainda não encaminhada →
 *     Demandas geradas;
 *  3. PA-1.2/PA-1.3 — ao menos uma Pendente, Para retomada ou Em revisão →
 *     Distribuído;
 *  4. PA-1.3/PA-1.4 — restando apenas Em validação, Validada, Cancelado ou
 *     Vencida → Em validação.
 * PA-1.4: Vencida está no último degrau, portanto nunca muda, por si só, o
 * resultado. PA-1.5/PA-3.7/PA-3.8: nunca devolve Encerrado nem Cancelado — os
 * dois só resultam de ação explícita. Ticket em estado terminal ou sem
 * Demandas: devolve o status atual (inclusive null, exibido como Sem status;
 * M-01). PA-3.6: quem aplica o resultado não gera transição quando ele é igual
 * ao status atual (ver `aplicar`).
 *
 * Aplicada pela store em `atualizarStatusTicket` (Bloco 2 do Ciclo 5).
 */

export const STATUS_TERMINAIS_TICKET = Object.freeze(['encerrado', 'cancelado'])

// Códigos internos dos oito status de Demanda (M-02; rótulos em statusApresentacao.js).
const DEGRAU_ANDAMENTO = ['em-atendimento']
const DEGRAU_DISTRIBUIDO = ['pendente', 'pendente-em-atendimento', 'em-revisao']
const DEGRAU_VALIDACAO = ['aguardando-validacao', 'encerrada', 'cancelado', 'vencida']
const FINALIZADORES_DEMANDA = ['encerrada', 'cancelado']
const STATUS_DEMANDA_CONHECIDOS = [...DEGRAU_ANDAMENTO, ...DEGRAU_DISTRIBUIDO, ...DEGRAU_VALIDACAO]

/** Aceita o código ('em-atendimento') ou o objeto de status das views ({ codigo }). */
const codigoDe = (status) =>
  status != null && typeof status === 'object' ? (status.codigo ?? null) : (status ?? null)

/**
 * @param {{ status: string | { codigo: string } | null }} ticket
 * @param {{ status: string | { codigo: string }, encaminhada?: boolean }[]} demandas
 *   `encaminhada: false` marca a Demanda criada e ainda não encaminhada (PA-3.3);
 *   ausente, a Demanda é considerada encaminhada (comportamento atual, P-03).
 * @returns {string | null} código do status consolidado do Ticket.
 */
export function calcularStatusConsolidadoTicket(ticket, demandas = []) {
  const atual = codigoDe(ticket?.status)
  if (STATUS_TERMINAIS_TICKET.includes(atual)) return atual
  if (!demandas.length) return atual

  const itens = demandas.map((demanda) => {
    const codigo = codigoDe(demanda.status)
    if (!STATUS_DEMANDA_CONHECIDOS.includes(codigo)) {
      throw new Error(`Status de Demanda desconhecido: ${codigo}`)
    }
    return { codigo, encaminhada: demanda.encaminhada !== false }
  })

  if (itens.some((d) => DEGRAU_ANDAMENTO.includes(d.codigo))) return 'em-andamento'
  if (itens.some((d) => !d.encaminhada && !FINALIZADORES_DEMANDA.includes(d.codigo))) {
    return 'demandas-geradas'
  }
  if (itens.some((d) => DEGRAU_DISTRIBUIDO.includes(d.codigo))) return 'distribuido'
  return 'em-validacao'
}

/** Adaptador do banco simulado para `calcularStatusConsolidadoTicket` (somente leitura). */
export function statusConsolidadoDoTicket(db, idTicket) {
  const ticket = byId(db, 'tickets', idTicket)
  return calcularStatusConsolidadoTicket(
    { status: codigoStatusTicket(db, ticket) },
    db.demandas
      .filter((d) => d.id_ticket === idTicket)
      .map((d) => ({ status: codigoStatusDemanda(db, d), encaminhada: d.encaminhada })),
  )
}

function aplicar(db, ticket, codigo, { agora, idUsuario = null }) {
  const anterior = codigoStatusTicket(db, ticket)
  if (!codigo || codigo === anterior) return ticket
  const novo = statusTicketPorCodigo(db, codigo)
  ticket.id_status_ticket = novo.id_status_ticket
  const nomeAnterior = anterior ? statusTicketPorCodigo(db, anterior).nome : 'Sem status'
  registrarHistorico(db, {
    id_ticket: ticket.id_ticket,
    idUsuario,
    evento: 'STATUS_TICKET_ATUALIZADO',
    descricao: `Status alterado: ${nomeAnterior} → ${novo.nome}`,
    agora,
    status: [anterior, codigo],
    origem: idUsuario == null ? 'Consolidação automática do status do Ticket (PA-1)' : null,
  })
  return ticket
}

/** PA-3.1: entrada do Ticket na fila da Central (Sem status → Na fila). */
export function colocarNaFila(db, ticket, agora) {
  if (codigoStatusTicket(db, ticket) != null) return ticket
  return aplicar(db, ticket, 'na-fila', { agora })
}

/** PA-3.2: início efetivo da triagem (Na fila → Em triagem), uma única vez. */
export function iniciarTriagem(db, ticket, contexto) {
  if (codigoStatusTicket(db, ticket) !== 'na-fila') return ticket
  return aplicar(db, ticket, 'em-triagem', contexto)
}

/** PA-3.3 a PA-3.6: reavalia o status consolidado após mudança nas Demandas. */
export function atualizarStatusTicket(db, idTicket, contexto) {
  const ticket = byId(db, 'tickets', idTicket)
  return aplicar(db, ticket, statusConsolidadoDoTicket(db, idTicket), contexto)
}
