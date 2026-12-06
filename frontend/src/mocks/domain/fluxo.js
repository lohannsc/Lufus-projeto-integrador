import { addBusinessHours, slaStatus } from '@/lib/sla'
import { byId, insert } from './base'

/*
 * Histórico do Fluxo (RN §4.2 e §13) e SLA da Demanda (RN §6).
 * Cada alteração de status gera um registro com os status anterior e novo.
 */

/** Registra um evento do Ticket (id_ticket) ou da Demanda (id_demanda), nunca dos dois. */
export function registrarHistorico(
  db,
  { id_ticket, id_demanda, idUsuario, evento, descricao, agora, status },
) {
  return insert(db, 'historicoFluxo', {
    id_ticket: id_demanda ? null : id_ticket,
    id_demanda: id_demanda ?? null,
    id_usuario: idUsuario ?? null,
    evento,
    descricao: descricao ?? null,
    status_anterior: status?.[0] ?? null,
    status_novo: status?.[1] ?? null,
    data_hora: agora,
  })
}

/** Prazo de resolução (horas úteis) para a combinação Tipo de Serviço + Prioridade. */
export function prazoResolucao(db, idTipoServico, idPrioridade) {
  const prazo = db.configuracaoSla.prazos.find(
    (p) => p.id_tipo_servico === idTipoServico && p.id_prioridade === idPrioridade,
  )
  return prazo?.prazo_resolucao_horas ?? null
}

/** Vencimento calculado no momento da classificação (RN §6). */
export function calcularVencimento(db, inicio, horas) {
  const { calendario } = db.configuracaoSla
  return addBusinessHours(inicio, horas, calendario, db.feriados).toISOString()
}

/** Situação do SLA de uma Demanda no instante `agora`. */
export function situacaoSla(db, demanda, agora) {
  const status = byId(db, 'statusDemanda', demanda.id_status_demanda)
  return {
    prazo_horas: demanda.sla_prazo_horas,
    inicio: demanda.sla_inicio,
    vencimento: demanda.sla_vencimento,
    ...slaStatus({
      inicio: demanda.sla_inicio,
      prazoHoras: demanda.sla_prazo_horas,
      agora,
      encerradaEm: status.finalizador ? demanda.data_encerramento : null,
      calendario: db.configuracaoSla.calendario,
      feriados: db.feriados,
      alertaPercentual: db.configuracaoSla.alerta_percentual,
    }),
  }
}
