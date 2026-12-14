import {
  byId,
  codigoStatusDemanda,
  conflict,
  demandasAtivasDo,
  equipesDoAtendente,
  forbidden,
  funcaoDo,
  insert,
  invalid,
  requireById,
  statusDemandaPorCodigo,
  supervisiona,
} from './base'
import { finalizarRegistroAberto } from './checklist'
import { registrarHistorico, situacaoSla } from './fluxo'
import { atualizarStatusTicket } from './statusTicket'

/*
 * Operações sobre Demandas (RN §4, §5 e §7). Cada função recebe o contexto
 * `{ db, usuario, agora }` e altera o banco simulado ou lança DomainError.
 *
 * Redistribuição, envio para fila, transferência e mudança de função seguem a
 * PA-4 (Documento Mestre §8.4 e §12.7). Toda operação que encerra a
 * participação do responsável finaliza o registro aberto dele no Checklist.
 * Não há atribuição direta geral pela Triagem (P-10 encerrada); a exceção é o
 * encaminhamento na fila Vencida.
 */

const DISPONIVEIS = ['pendente', 'pendente-em-atendimento']
const EM_TRATAMENTO = ['em-atendimento', 'em-revisao']

function nomeDo(db, idUsuario) {
  return byId(db, 'usuarios', idUsuario).nome_completo
}

function alterarStatus(db, demanda, codigo) {
  const anterior = codigoStatusDemanda(db, demanda)
  demanda.id_status_demanda = statusDemandaPorCodigo(db, codigo).id_status_demanda
  return [anterior, codigo]
}

/** Encerra a atribuição vigente e abre uma nova (histórico em atribuicao_demanda). */
function reatribuir(db, demanda, idUsuario, agora, observacao = null) {
  const vigente = db.atribuicoesDemanda.find(
    (a) => a.id_demanda === demanda.id_demanda && a.data_fim == null,
  )
  if (vigente) vigente.data_fim = agora
  insert(db, 'atribuicoesDemanda', {
    id_demanda: demanda.id_demanda,
    id_departamento: demanda.id_departamento,
    id_equipe: demanda.id_equipe,
    id_usuario: idUsuario,
    data_atribuicao: agora,
    data_fim: null,
    observacao,
  })
  demanda.id_usuario_responsavel = idUsuario
}

function requireDemanda(db, id) {
  return requireById(db, 'demandas', id, 'Demanda')
}

/** Demanda criada e ainda não encaminhada (PA-3.3) não está na fila da Equipe. */
const aguardaEncaminhamento = (demanda) => demanda.encaminhada === false

function exigirEncaminhada(demanda) {
  if (aguardaEncaminhamento(demanda)) {
    throw conflict(
      'DEMANDA_NAO_ENCAMINHADA',
      'A Demanda ainda não foi encaminhada à Equipe pela Central de Atendimento.',
    )
  }
}

/** Finaliza o registro de Checklist aberto do responsável atual (§12.7). */
function encerrarParticipacao(db, demanda, agora, idAutor) {
  finalizarRegistroAberto(db, demanda, demanda.id_usuario_responsavel, agora, idAutor)
}

/**
 * Assumir Demanda da fila da Equipe (RN §4.1, §5.4, §7 e §8.6).
 * - A Demanda precisa estar disponível (Pendente ou Pendente em atendimento, sem responsável).
 * - Atendente Técnico: vínculo vigente com a Equipe da Demanda e abaixo do limite.
 * - Supervisor com escopo sobre a Equipe: sem limite simultâneo.
 */
/**
 * Regras de atribuição (RN §4.1, §7 e §8.6), comuns a assumir e ao
 * encaminhamento pela Central: Atendente Técnico com vínculo vigente com a
 * Equipe e abaixo do limite, ou Supervisor com escopo sobre a Equipe.
 */
function exigirElegivel(db, alvo, demanda, acao, { disponivel = () => {} } = {}) {
  const ehTecnicoDaEquipe =
    alvo.ativo &&
    funcaoDo(db, alvo) === 'tecnico' &&
    equipesDoAtendente(db, alvo.id_usuario).includes(demanda.id_equipe)
  const ehSupervisor = alvo.ativo && supervisiona(db, alvo, demanda.id_equipe)
  if (!ehTecnicoDaEquipe && !ehSupervisor) {
    throw forbidden(
      acao === 'assumir'
        ? 'Somente atendentes da Equipe ou o Supervisor podem assumir esta Demanda.'
        : 'Encaminhe somente para atendentes da Equipe ou para o Supervisor.',
    )
  }
  disponivel()
  if (ehTecnicoDaEquipe && !ehSupervisor) {
    const { limite_demandas_simultaneas: limite } = byId(db, 'equipes', demanda.id_equipe)
    if (limite != null && demandasAtivasDo(db, alvo.id_usuario).length >= limite) {
      throw conflict(
        'LIMITE_ATINGIDO',
        acao === 'assumir'
          ? `Limite de ${limite} Demandas simultâneas atingido para a sua Equipe.`
          : `${alvo.nome_completo} atingiu o limite de ${limite} Demandas simultâneas.`,
      )
    }
  }
}

export function assumirDemanda({ db, usuario, agora }, idDemanda) {
  const demanda = requireDemanda(db, idDemanda)
  exigirEncaminhada(demanda)

  exigirElegivel(db, usuario, demanda, 'assumir', {
    // Disponibilidade verificada entre o vínculo e o limite, como antes.
    disponivel: () => {
      if (
        !DISPONIVEIS.includes(codigoStatusDemanda(db, demanda)) ||
        demanda.id_usuario_responsavel != null
      ) {
        throw conflict('DEMANDA_INDISPONIVEL', 'A Demanda não está mais disponível para assunção.')
      }
    },
  })

  reatribuir(db, demanda, usuario.id_usuario, agora)
  const status = alterarStatus(db, demanda, 'em-atendimento')
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_ASSUMIDA',
    descricao: `Atribuída para ${usuario.nome_completo}`,
    agora,
    status,
  })
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

/**
 * Retirada pelo Supervisor (RN §5.2): a Demanda volta à fila da Equipe de
 * origem como Pendente em atendimento, preservando histórico e assentamentos.
 */
export function retirarDemanda({ db, usuario, agora }, idDemanda, { observacao } = {}) {
  const demanda = requireDemanda(db, idDemanda)
  if (!supervisiona(db, usuario, demanda.id_equipe)) {
    throw forbidden('Somente o Supervisor da Equipe ou do Departamento pode retirar a Demanda.')
  }
  if (!EM_TRATAMENTO.includes(codigoStatusDemanda(db, demanda))) {
    throw conflict('STATUS_INVALIDO', 'Somente Demandas em atendimento podem ser retiradas.')
  }

  const anterior = demanda.id_usuario_responsavel
  encerrarParticipacao(db, demanda, agora, usuario.id_usuario)
  reatribuir(db, demanda, null, agora, observacao ?? null)
  const status = alterarStatus(db, demanda, 'pendente-em-atendimento')
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_RETIRADA',
    descricao: `Retirada de ${nomeDo(db, anterior)} e devolvida à fila da Equipe`,
    agora,
    status,
  })
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

/** Conclusão pelo responsável: segue para a fila da Central (RN §4.3). */
export function enviarParaValidacao({ db, usuario, agora }, idDemanda) {
  const demanda = requireDemanda(db, idDemanda)
  if (demanda.id_usuario_responsavel !== usuario.id_usuario) {
    throw forbidden('Somente o responsável pode concluir o atendimento.')
  }
  if (!EM_TRATAMENTO.includes(codigoStatusDemanda(db, demanda))) {
    throw conflict('STATUS_INVALIDO', 'A Demanda não está em atendimento.')
  }

  encerrarParticipacao(db, demanda, agora, usuario.id_usuario)
  const status = alterarStatus(db, demanda, 'aguardando-validacao')
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'ENVIADA_PARA_VALIDACAO',
    descricao: 'Atendimento concluído e encaminhado à Central para validação',
    agora,
    status,
  })
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

/**
 * Desistência do solicitante após o início do atendimento (Documento Mestre
 * §7.6): o responsável registra a justificativa e encaminha a Demanda para
 * validação. A Demanda só passa a Cancelado com a aprovação da Central.
 */
export function solicitarCancelamento({ db, usuario, agora }, idDemanda, { justificativa } = {}) {
  const demanda = requireDemanda(db, idDemanda)
  if (demanda.id_usuario_responsavel !== usuario.id_usuario) {
    throw forbidden('Somente o responsável pode encaminhar o cancelamento da Demanda.')
  }
  if (!EM_TRATAMENTO.includes(codigoStatusDemanda(db, demanda))) {
    throw conflict('STATUS_INVALIDO', 'A Demanda não está em atendimento.')
  }
  const texto = justificativa?.trim()
  if (!texto) throw invalid('Informe a justificativa do cancelamento.')

  demanda.cancelamento_solicitado = {
    justificativa: texto,
    id_usuario: usuario.id_usuario,
    data: agora,
  }
  encerrarParticipacao(db, demanda, agora, usuario.id_usuario)
  const status = alterarStatus(db, demanda, 'aguardando-validacao')
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'CANCELAMENTO_ENCAMINHADO',
    descricao: `Cancelamento encaminhado para validação: ${texto}`,
    agora,
    status,
    justificativa: texto,
  })
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

/**
 * Validação pela Central (RN §4.3): aprovar encerra a Demanda; devolver exige
 * parecer e retorna a Demanda ao atendimento como Em revisão. Se a Demanda
 * ficou sem responsável na validação (mudança de função, PA-4 S2), a
 * devolução a leva à fila da Equipe de origem como Pendente em atendimento.
 */
export function validarDemanda({ db, usuario, agora }, idDemanda, { decisao, parecer }) {
  const demanda = requireDemanda(db, idDemanda)
  if (funcaoDo(db, usuario) !== 'triagem') {
    throw forbidden('A validação de Demandas é feita pela Central de Atendimento.')
  }
  if (codigoStatusDemanda(db, demanda) !== 'aguardando-validacao') {
    throw conflict('STATUS_INVALIDO', 'A Demanda não está aguardando validação.')
  }
  if (!['aprovar', 'devolver'].includes(decisao)) {
    throw invalid('Decisão de validação inválida.')
  }
  const texto = parecer?.trim() || null
  if (decisao === 'devolver' && !texto) {
    throw invalid('Informe o parecer da devolução.')
  }

  const aprovada = decisao === 'aprovar'
  // Pedido de cancelamento aprovado: Cancelado; resolução aprovada: Encerrada (§7.6 e §8.3).
  const cancelamento = demanda.cancelamento_solicitado != null
  const semResponsavel = demanda.id_usuario_responsavel == null
  const destino = aprovada
    ? cancelamento
      ? 'cancelado'
      : 'encerrada'
    : semResponsavel
      ? 'pendente-em-atendimento'
      : 'em-revisao'
  const status = alterarStatus(db, demanda, destino)
  if (aprovada) demanda.data_encerramento = agora
  // Devolvida: o pedido de cancelamento deixa de valer; o histórico o preserva.
  if (!aprovada) demanda.cancelamento_solicitado = null
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: !aprovada
      ? 'VALIDACAO_DEVOLVIDA'
      : cancelamento
        ? 'CANCELAMENTO_APROVADO'
        : 'VALIDACAO_APROVADA',
    descricao:
      texto ??
      (cancelamento ? 'Cancelamento validado pela Central' : 'Resolução validada pela Central'),
    agora,
    status,
    // O parecer da devolução é a justificativa da revisão solicitada.
    justificativa: aprovada ? null : texto,
  })
  // PA-3.6: aprovação ou devolução reavaliam o Ticket pela matriz da PA-1.
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

/** Assentamento imutável registrado pelo responsável (RN §4.2). */
export function registrarAssentamentoDemanda({ db, usuario, agora }, idDemanda, { conteudo }) {
  const demanda = requireDemanda(db, idDemanda)
  if (demanda.id_usuario_responsavel !== usuario.id_usuario) {
    throw forbidden('Somente o responsável pela Demanda registra assentamentos.')
  }
  if (byId(db, 'statusDemanda', demanda.id_status_demanda).finalizador) {
    throw conflict('DEMANDA_ENCERRADA', 'A Demanda está encerrada.')
  }
  const texto = conteudo?.trim()
  if (!texto) throw invalid('Informe o conteúdo do assentamento.')

  return insert(db, 'assentamentos', {
    id_ticket: null,
    id_demanda: demanda.id_demanda,
    id_usuario: usuario.id_usuario,
    conteudo: texto,
    interno: true,
    data_criacao: agora,
  })
}

// Fila Vencida da Central (revisão do Lote 1, 08/12/2026) ---------------------

/** Situações em que a Demanda está com a Equipe e pode vencer o SLA. */
const COM_A_EQUIPE = [...DISPONIVEIS, ...EM_TRATAMENTO]

function exigirCentral(db, usuario) {
  if (funcaoDo(db, usuario) !== 'triagem') {
    throw forbidden('Operação exclusiva da Central de Atendimento.')
  }
}

function exigirVencida(db, demanda) {
  if (codigoStatusDemanda(db, demanda) !== 'vencida') {
    throw conflict('STATUS_INVALIDO', 'A Demanda não está na fila Vencida.')
  }
}

/**
 * Monitoramento automático do SLA: Demanda com a Equipe e prazo expirado passa
 * a Vencida e vai para a fila Vencida da Central. O responsável anterior fica
 * registrado (atribuição e histórico preservados); nada é cancelado ou apagado.
 * Cada Demanda entra uma única vez: o SLA não é reiniciado (RN §6), e sem isso a
 * Demanda reencaminhada voltaria imediatamente à fila. Aguardando validação
 * não entra: já está com a Central. Devolve o número de Demandas movidas.
 */
export function processarVencimentos(db, agora) {
  let movidas = 0
  for (const demanda of db.demandas) {
    if (demanda.data_entrada_vencida != null) continue
    // Aguardando encaminhamento: ainda não está com a Equipe.
    if (aguardaEncaminhamento(demanda)) continue
    if (!COM_A_EQUIPE.includes(codigoStatusDemanda(db, demanda))) continue
    if (situacaoSla(db, demanda, agora).situacao !== 'vencido') continue

    const anterior = demanda.id_usuario_responsavel
    // Finalização automática, sem modal (PA-4, Q6).
    encerrarParticipacao(db, demanda, agora, null)
    if (anterior != null) reatribuir(db, demanda, null, agora, 'SLA vencido')
    demanda.id_usuario_responsavel_anterior = anterior
    demanda.data_entrada_vencida = agora
    const status = alterarStatus(db, demanda, 'vencida')
    registrarHistorico(db, {
      id_demanda: demanda.id_demanda,
      evento: 'DEMANDA_VENCIDA',
      descricao:
        anterior == null
          ? 'SLA vencido: encaminhada à fila Vencida da Central'
          : `SLA vencido: encaminhada à fila Vencida da Central (responsável anterior: ${nomeDo(db, anterior)})`,
      agora,
      status,
      origem: 'Monitoramento automático do SLA',
    })
    atualizarStatusTicket(db, demanda.id_ticket, { agora })
    movidas += 1
  }
  return movidas
}

/** A Demanda já teve algum responsável (histórico de atribuições). */
function jaAtendida(db, demanda) {
  return db.atribuicoesDemanda.some(
    (a) => a.id_demanda === demanda.id_demanda && a.id_usuario != null,
  )
}

/** Reencaminhar à fila da Equipe responsável. */
export function reencaminharDemandaVencida({ db, usuario, agora }, idDemanda) {
  const demanda = requireDemanda(db, idDemanda)
  exigirCentral(db, usuario)
  exigirVencida(db, demanda)
  // Como na retirada: volta como Pendente em atendimento se já foi atendida.
  const status = alterarStatus(
    db,
    demanda,
    jaAtendida(db, demanda) ? 'pendente-em-atendimento' : 'pendente',
  )
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_REENCAMINHADA',
    descricao: `Reencaminhada pela Central à fila da Equipe ${byId(db, 'equipes', demanda.id_equipe).nome}`,
    agora,
    status,
  })
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

/** Encaminhar a um atendente específico, com as regras de atribuição. */
export function encaminharDemandaVencida({ db, usuario, agora }, idDemanda, { id_usuario } = {}) {
  const demanda = requireDemanda(db, idDemanda)
  exigirCentral(db, usuario)
  exigirVencida(db, demanda)
  const alvo = requireById(db, 'usuarios', id_usuario, 'Atendente')
  exigirElegivel(db, alvo, demanda, 'encaminhar')

  reatribuir(db, demanda, alvo.id_usuario, agora, 'Encaminhada pela Central (fila Vencida)')
  const status = alterarStatus(db, demanda, 'em-atendimento')
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_ENCAMINHADA',
    descricao: `Encaminhada pela Central para ${alvo.nome_completo}`,
    agora,
    status,
  })
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

/**
 * Cancelamento pela Central (revisão do Lote 1): ação própria, com
 * justificativa, para Demanda não finalizada que não será mais atendida.
 * Diferente da solicitação do atendente (solicitarCancelamento), que passa
 * pela validação. Registros e histórico são preservados.
 */
export function cancelarDemandaPelaCentral(
  { db, usuario, agora },
  idDemanda,
  { justificativa } = {},
) {
  const demanda = requireDemanda(db, idDemanda)
  exigirCentral(db, usuario)
  if (byId(db, 'statusDemanda', demanda.id_status_demanda).finalizador) {
    throw conflict('STATUS_INVALIDO', 'A Demanda já está finalizada.')
  }
  const texto = justificativa?.trim()
  if (!texto) throw invalid('Informe a justificativa do cancelamento.')

  encerrarParticipacao(db, demanda, agora, usuario.id_usuario)
  const status = alterarStatus(db, demanda, 'cancelado')
  demanda.data_encerramento = agora
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'CANCELAMENTO_CENTRAL',
    descricao: `Cancelada pela Central de Atendimento: ${texto}`,
    agora,
    status,
    justificativa: texto,
  })
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

// Redistribuição, envio para fila e transferência (PA-4; Documento Mestre §8.4)

/** Situações em que o Supervisor redistribui (P4 e Q5). */
const REDISTRIBUIVEIS = [...DISPONIVEIS, ...EM_TRATAMENTO]

/** Supervisor com escopo sobre a Equipe da Demanda e status redistribuível. */
function exigirSupervisorDaDemanda(db, usuario, demanda) {
  exigirEncaminhada(demanda)
  if (!supervisiona(db, usuario, demanda.id_equipe)) {
    throw forbidden('Somente o Supervisor com escopo sobre a Equipe pode redistribuir a Demanda.')
  }
  if (!REDISTRIBUIVEIS.includes(codigoStatusDemanda(db, demanda))) {
    throw conflict('STATUS_INVALIDO', 'A Demanda não pode ser redistribuída nesta situação.')
  }
}

/** Equipe de destino no escopo do Supervisor e no mesmo Departamento (P1, P2 e R1). */
function equipeDestinoDoSupervisor(db, usuario, demanda, idEquipe) {
  const equipe = requireById(db, 'equipes', idEquipe, 'Equipe')
  if (equipe.id_departamento !== demanda.id_departamento) {
    throw forbidden('A redistribuição ocorre somente dentro do mesmo Departamento.')
  }
  if (!equipe.ativo || !supervisiona(db, usuario, equipe.id_equipe)) {
    throw forbidden('A Equipe de destino não está no seu escopo de supervisão.')
  }
  return equipe
}

const nomeEquipe = (db, id) => byId(db, 'equipes', id).nome

/**
 * Redistribuição para um atendente pelo Supervisor (RN §5.3, detalhada pela
 * PA-4): destino é um Atendente Técnico da Equipe de destino (limite dessa
 * Equipe) ou um Supervisor com escopo sobre ela (sem limite). A Demanda passa
 * à Equipe do novo responsável; o Departamento não muda. Em revisão permanece
 * Em revisão (R2); os demais status passam a Em atendimento. SLA, histórico e
 * assentamentos são preservados.
 */
export function redistribuirDemanda(
  { db, usuario, agora },
  idDemanda,
  { id_equipe, id_usuario, observacao } = {},
) {
  const demanda = requireDemanda(db, idDemanda)
  exigirSupervisorDaDemanda(db, usuario, demanda)
  const equipe = equipeDestinoDoSupervisor(db, usuario, demanda, id_equipe)
  const alvo = requireById(db, 'usuarios', id_usuario, 'Atendente')
  if (alvo.id_usuario === demanda.id_usuario_responsavel) {
    throw conflict('MESMO_RESPONSAVEL', 'A Demanda já está com este atendente.')
  }
  exigirElegivel(db, alvo, { id_equipe: equipe.id_equipe }, 'encaminhar')

  const anterior = demanda.id_usuario_responsavel
  const emRevisao = codigoStatusDemanda(db, demanda) === 'em-revisao'
  encerrarParticipacao(db, demanda, agora, usuario.id_usuario)
  demanda.id_equipe = equipe.id_equipe
  reatribuir(db, demanda, alvo.id_usuario, agora, observacao?.trim() || null)
  const status = alterarStatus(db, demanda, emRevisao ? 'em-revisao' : 'em-atendimento')
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_REDISTRIBUIDA',
    descricao:
      anterior == null
        ? `Redistribuída para ${alvo.nome_completo} (Equipe ${equipe.nome})`
        : `Redistribuída de ${nomeDo(db, anterior)} para ${alvo.nome_completo} (Equipe ${equipe.nome})`,
    agora,
    status,
  })
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

/**
 * Envio para a fila de outra Equipe pelo Supervisor (PA-4, P3 e R1): mesma
 * regra de escopo e Departamento da redistribuição. A Demanda fica sem
 * responsável na Equipe de destino, sem validação de capacidade (P7). Já
 * atendida antes: Pendente em atendimento. Nunca atendida: o status não é
 * alterado (decisão da revisão da IS-6; nenhum status é atribuído). Para a
 * própria Equipe, a operação é a retirada.
 */
export function enviarDemandaParaFila(
  { db, usuario, agora },
  idDemanda,
  { id_equipe, observacao } = {},
) {
  const demanda = requireDemanda(db, idDemanda)
  exigirSupervisorDaDemanda(db, usuario, demanda)
  const equipe = equipeDestinoDoSupervisor(db, usuario, demanda, id_equipe)
  if (equipe.id_equipe === demanda.id_equipe) {
    throw conflict('MESMA_EQUIPE', 'A Demanda já está na fila desta Equipe.')
  }

  const origem = demanda.id_equipe
  const atendida = jaAtendida(db, demanda)
  encerrarParticipacao(db, demanda, agora, usuario.id_usuario)
  demanda.id_equipe = equipe.id_equipe
  reatribuir(db, demanda, null, agora, observacao?.trim() || null)
  const status = atendida ? alterarStatus(db, demanda, 'pendente-em-atendimento') : undefined
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_ENVIADA_FILA',
    descricao: `Enviada da Equipe ${nomeEquipe(db, origem)} para a fila da Equipe ${equipe.nome}`,
    agora,
    status,
  })
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

/**
 * Transferência pelo Atendente Técnico responsável (Documento Mestre §8.4;
 * PA-4, P5, P6, P7, Q3 e Q4): Demanda Em atendimento ou Em revisão, para
 * qualquer Equipe técnica ativa, inclusive de outro Departamento, exceto as
 * Equipes da Central de Atendimento e a própria Equipe. Sem aprovação do
 * Supervisor, sem indicar atendente e sem validação de capacidade. A Demanda
 * vai para a fila da Equipe de destino como Pendente em atendimento; Equipe e
 * Departamento passam a ser os do destino.
 */
export function transferirDemanda(
  { db, usuario, agora },
  idDemanda,
  { id_equipe, observacao } = {},
) {
  const demanda = requireDemanda(db, idDemanda)
  if (
    funcaoDo(db, usuario) !== 'tecnico' ||
    demanda.id_usuario_responsavel !== usuario.id_usuario
  ) {
    throw forbidden('Somente o Atendente Técnico responsável pode transferir a Demanda.')
  }
  if (!EM_TRATAMENTO.includes(codigoStatusDemanda(db, demanda))) {
    throw conflict('STATUS_INVALIDO', 'A Demanda não está em atendimento.')
  }
  const equipe = requireById(db, 'equipes', id_equipe, 'Equipe')
  const central = byId(db, 'departamentos', equipe.id_departamento).padrao
  if (!equipe.ativo || equipe.padrao || central) {
    throw forbidden('Transfira somente para Equipes técnicas ativas.')
  }
  if (equipe.id_equipe === demanda.id_equipe) {
    throw conflict('MESMA_EQUIPE', 'A Demanda já está nesta Equipe.')
  }

  const origem = demanda.id_equipe
  encerrarParticipacao(db, demanda, agora, usuario.id_usuario)
  demanda.id_equipe = equipe.id_equipe
  demanda.id_departamento = equipe.id_departamento
  reatribuir(db, demanda, null, agora, observacao?.trim() || null)
  const status = alterarStatus(db, demanda, 'pendente-em-atendimento')
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_TRANSFERIDA',
    descricao: `Transferida por ${usuario.nome_completo} da Equipe ${nomeEquipe(db, origem)} para a fila da Equipe ${equipe.nome}`,
    agora,
    status,
  })
  atualizarStatusTicket(db, demanda.id_ticket, { agora })
  return demanda
}

// Mudança de função (RN §5.5; PA-4, R5, S2 e S3) ------------------------------

/** Funções com capacidade de atender Demandas (RN §4.1 e §5.4). */
export const FUNCOES_QUE_ATENDEM = ['tecnico', 'supervisor']

/**
 * Efeito da mudança de função sobre as Demandas do usuário. Deve ser chamada
 * pela operação que altera a função (Alocação pelo Gerente, ainda não
 * implementada), com o contexto de quem a executou.
 *
 * Aplica-se somente quando a nova função retira a capacidade de atender
 * (Atendente Técnico ou Supervisor que passa a outra função). Nesse caso, todas
 * as Demandas não finalizadas do usuário ficam sem responsável:
 * - Aguardando validação permanece na validação; se a Central devolver, vai à
 *   fila da Equipe de origem como Pendente em atendimento (validarDemanda);
 * - as demais voltam à fila da Equipe de origem como Pendente em atendimento.
 * Os registros de Checklist abertos são finalizados sem modal. Nada é
 * encerrado ou excluído; SLA, histórico e assentamentos são preservados.
 * O histórico registra a função anterior, a nova e quem fez a alteração.
 * Devolve as Demandas desatribuídas.
 */
export function desatribuirPorMudancaDeFuncao(
  { db, usuario, agora },
  idUsuario,
  { funcao_anterior, funcao_nova } = {},
) {
  if (!FUNCOES_QUE_ATENDEM.includes(funcao_anterior)) return []
  if (FUNCOES_QUE_ATENDEM.includes(funcao_nova)) return []

  const nomeFuncao = (codigo) =>
    db.funcoesOperacionais.find((f) => f.codigo === codigo)?.nome ?? 'Não alocado'
  const pessoa = byId(db, 'usuarios', idUsuario)
  const desatribuidas = demandasAtivasDo(db, idUsuario)
  for (const demanda of desatribuidas) {
    const naValidacao = codigoStatusDemanda(db, demanda) === 'aguardando-validacao'
    encerrarParticipacao(db, demanda, agora, usuario.id_usuario)
    reatribuir(db, demanda, null, agora, 'Mudança de função')
    const status = naValidacao ? undefined : alterarStatus(db, demanda, 'pendente-em-atendimento')
    registrarHistorico(db, {
      id_demanda: demanda.id_demanda,
      idUsuario: usuario.id_usuario,
      evento: 'DEMANDA_DESATRIBUIDA',
      descricao: `Desatribuída de ${pessoa.nome_completo} por mudança de função (${nomeFuncao(funcao_anterior)} → ${nomeFuncao(funcao_nova)})${naValidacao ? '; permanece aguardando validação' : '; devolvida à fila da Equipe'}`,
      agora,
      status,
    })
    atualizarStatusTicket(db, demanda.id_ticket, { agora })
  }
  return desatribuidas
}
