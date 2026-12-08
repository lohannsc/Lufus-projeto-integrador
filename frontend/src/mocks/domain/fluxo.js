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

/**
 * Versão dos parâmetros de SLA ativa no instante informado (M-27; RN §6):
 * início até o instante e sem término ou término posterior. A Demanda usa a
 * versão ativa na sua criação, não a vigente no momento da consulta.
 */
export function versaoSlaEm(db, instante) {
  const momento = new Date(instante).getTime()
  const ativa = (v) =>
    new Date(v.data_inicio).getTime() <= momento &&
    (v.data_fim == null || momento < new Date(v.data_fim).getTime())
  return db.versoesSla.find(ativa) ?? db.versoesSla.find((v) => v.data_fim == null)
}

/**
 * Parâmetros de SLA da Demanda: a versão vinculada na criação. Sem vínculo
 * (dados anteriores à IS-7), a versão ativa na data de criação.
 */
export function versaoSlaDaDemanda(db, demanda) {
  return (
    (demanda.id_versao_sla != null && byId(db, 'versoesSla', demanda.id_versao_sla)) ||
    versaoSlaEm(db, demanda.data_criacao)
  )
}

/** Prazo de resolução (horas úteis) para a combinação Tipo de Serviço + Prioridade. */
export function prazoResolucao(db, idTipoServico, idPrioridade, versao = db.configuracaoSla) {
  const prazo = versao.prazos.find(
    (p) => p.id_tipo_servico === idTipoServico && p.id_prioridade === idPrioridade,
  )
  return prazo?.prazo_resolucao_horas ?? null
}

/** Vencimento calculado no momento da classificação (RN §6), pelo calendário da versão. */
export function calcularVencimento(db, inicio, horas, versao = db.configuracaoSla) {
  return addBusinessHours(inicio, horas, versao.calendario).toISOString()
}

/** Situação do SLA de uma Demanda no instante `agora`. */
export function situacaoSla(db, demanda, agora) {
  const status = byId(db, 'statusDemanda', demanda.id_status_demanda)
  // Calendário e alerta da versão vinculada: alterações posteriores não retroagem.
  const versao = versaoSlaDaDemanda(db, demanda)
  return {
    id_versao_sla: versao.id_versao_sla,
    numero_versao: versao.numero_versao,
    prazo_horas: demanda.sla_prazo_horas,
    inicio: demanda.sla_inicio,
    vencimento: demanda.sla_vencimento,
    ...slaStatus({
      inicio: demanda.sla_inicio,
      prazoHoras: demanda.sla_prazo_horas,
      agora,
      encerradaEm: status?.finalizador ? demanda.data_encerramento : null,
      calendario: versao.calendario,
      alertaPercentual: versao.alerta_percentual,
    }),
  }
}
