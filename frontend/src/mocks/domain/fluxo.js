import { addBusinessHours, slaStatus } from '@/lib/sla'
import { byId } from './base'
import { registrarEvento, rotuloDemanda, rotuloTicket, TIPOS_EVENTO } from './auditoria'

/*
 * Histórico do Fluxo (RN §4.2 e §13) e SLA da Demanda (RN §6).
 * Cada alteração de status gera um registro com os status anterior e novo.
 * O registro é gravado na origem canônica de eventos (PA-14.3, M-30); o
 * Histórico do Fluxo é a visão contextual dela por Ticket/Demanda.
 */

/**
 * Registra um evento do Ticket (id_ticket) ou da Demanda (id_demanda), nunca
 * dos dois. `justificativa`, `origem` e `efeitos` entram nos metadados da
 * Auditoria apenas quando informados (PA-14.4).
 */
export function registrarHistorico(
  db,
  {
    id_ticket,
    id_demanda,
    idUsuario,
    evento,
    descricao,
    agora,
    status,
    justificativa,
    origem,
    efeitos,
  },
) {
  const idTicket = id_demanda ? null : id_ticket
  const tabela = id_demanda ? 'statusDemanda' : 'statusTicket'
  const nome = (codigo) => db[tabela].find((s) => s.codigo === codigo)?.nome ?? codigo
  const demanda = id_demanda ? byId(db, 'demandas', id_demanda) : null
  return registrarEvento(db, {
    tipo: evento,
    idUsuario,
    agora,
    descricao: descricao ?? TIPOS_EVENTO[evento]?.nome,
    entidade: demanda
      ? { tipo: 'Demanda', id: demanda.id_demanda, rotulo: rotuloDemanda(db, demanda.id_demanda) }
      : { tipo: 'Ticket', id: idTicket, rotulo: rotuloTicket(db, idTicket) },
    fluxo: { id_ticket: idTicket, id_demanda: id_demanda ?? null, status },
    metadados: {
      valoresAnteriores: status?.[0] != null ? { Status: nome(status[0]) } : null,
      valoresNovos: status?.[1] != null ? { Status: nome(status[1]) } : null,
      justificativa,
      origemOperacao: origem ?? (idUsuario == null ? 'Automática do sistema' : null),
      registrosRelacionados: demanda ? [rotuloTicket(db, demanda.id_ticket)] : null,
      efeitosDecorrentes: efeitos,
    },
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
