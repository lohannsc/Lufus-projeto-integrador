import { byId, codigoStatusDemanda, codigoStatusTicket, statusTicketPorCodigo } from './base'
import { registrarHistorico } from './fluxo'

/*
 * Status automático do Ticket (Documento Mestre §7.3 e §7.4).
 *
 * Aplica somente as regras confirmadas:
 *  1. Ao menos uma Demanda Em atendimento → Em andamento (mesmo que outras
 *     estejam aguardando validação).
 *  2. Todas as Demandas aguardando validação → Em validação.
 *  3. Demanda devolvida para Em revisão → o Ticket volta para Em andamento
 *     (evento, aplicado em `ticketVoltaParaAndamento`).
 *  4. Revisão de 08/12/2026: o Ticket NÃO é encerrado automaticamente. Com
 *     todas as Demandas finalizadas (encerradas, ou parte encerrada e parte
 *     cancelada), permanece Em andamento até a Triagem encerrá-lo.
 *  5. Todas as Demandas canceladas (validadas) → Cancelado.
 * E as transições definidas pelo próprio significado dos status (§7.2/§7.3):
 *  - ao entrar na fila da Central: Sem status → Na fila;
 *  - ao encaminhar Demandas: Na fila/Em triagem → Distribuído.
 *
 * Qualquer outra combinação depende da matriz de precedência, ainda pendente
 * (PA-1): o status atual é mantido. "Em triagem" e "Demandas geradas" existem
 * no cadastro, mas seus gatilhos não estão definidos (PA-1 e PA-3).
 */

const ANTES_DA_DISTRIBUICAO = [null, 'na-fila', 'em-triagem', 'demandas-geradas']

/** Status exigido pelas regras 1, 2, 4 e 5, ou null quando nenhuma se aplica. */
export function statusPelasDemandas(db, idTicket) {
  const codigos = db.demandas
    .filter((d) => d.id_ticket === idTicket)
    .map((d) => codigoStatusDemanda(db, d))
  if (!codigos.length) return null
  if (codigos.every((c) => c === 'cancelado')) return 'cancelado'
  // Nunca 'encerrado': o encerramento é sempre ação da Triagem (revisão do Lote 1).
  if (codigos.every((c) => ['encerrada', 'cancelado'].includes(c))) return 'em-andamento'
  if (codigos.includes('em-atendimento')) return 'em-andamento'
  if (codigos.every((c) => c === 'aguardando-validacao')) return 'em-validacao'
  return null
}

function aplicar(db, ticket, codigo, { agora, idUsuario = null }) {
  const anterior = codigoStatusTicket(db, ticket)
  if (!codigo || codigo === anterior) return ticket
  const novo = statusTicketPorCodigo(db, codigo)
  ticket.id_status_ticket = novo.id_status_ticket
  if (novo.finalizador) ticket.data_encerramento = agora
  const nomeAnterior = anterior ? statusTicketPorCodigo(db, anterior).nome : 'Sem status'
  registrarHistorico(db, {
    id_ticket: ticket.id_ticket,
    idUsuario,
    evento: 'STATUS_TICKET_ATUALIZADO',
    descricao: `Status alterado: ${nomeAnterior} → ${novo.nome}`,
    agora,
    status: [anterior, codigo],
  })
  return ticket
}

/** Entrada do Ticket na fila da Central: Sem status → Na fila (§7.3). */
export function colocarNaFila(db, ticket, agora) {
  if (codigoStatusTicket(db, ticket) != null) return ticket
  return aplicar(db, ticket, 'na-fila', { agora })
}

/** Reavalia as regras 1, 2, 4 e 5 após uma mudança nas Demandas do Ticket. */
export function atualizarStatusTicket(db, idTicket, contexto) {
  const ticket = byId(db, 'tickets', idTicket)
  if (byId(db, 'statusTicket', ticket.id_status_ticket)?.finalizador) return ticket
  return aplicar(db, ticket, statusPelasDemandas(db, idTicket), contexto)
}

/** Demanda encaminhada à Equipe: Ticket ainda não distribuído → Distribuído. */
export function ticketDistribuido(db, idTicket, contexto) {
  const ticket = byId(db, 'tickets', idTicket)
  if (!ANTES_DA_DISTRIBUICAO.includes(codigoStatusTicket(db, ticket))) {
    return atualizarStatusTicket(db, idTicket, contexto)
  }
  return aplicar(db, ticket, statusPelasDemandas(db, idTicket) ?? 'distribuido', contexto)
}

/** Regra 3: Demanda devolvida para Em revisão → Ticket volta para Em andamento. */
export function ticketVoltaParaAndamento(db, idTicket, contexto) {
  const ticket = byId(db, 'tickets', idTicket)
  if (byId(db, 'statusTicket', ticket.id_status_ticket)?.finalizador) return ticket
  return aplicar(db, ticket, 'em-andamento', contexto)
}
