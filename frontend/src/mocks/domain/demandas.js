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
import { registrarHistorico } from './fluxo'

/*
 * Operações sobre Demandas (RN §4, §5 e §7). Cada função recebe o contexto
 * `{ db, usuario, agora }` e altera o banco simulado ou lança DomainError.
 *
 * Fora do escopo desta camada, por dependerem de definições pendentes:
 * redistribuição para outro atendente (efeito sobre o status) e atribuição
 * direta pela Central (P-10).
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

/**
 * Assumir Demanda da fila da Equipe (RN §4.1, §5.4, §7 e §8.6).
 * - A Demanda precisa estar disponível (Pendente ou Pendente em atendimento, sem responsável).
 * - Atendente Técnico: vínculo vigente com a Equipe da Demanda e abaixo do limite.
 * - Supervisor com escopo sobre a Equipe: sem limite simultâneo.
 */
export function assumirDemanda({ db, usuario, agora }, idDemanda) {
  const demanda = requireDemanda(db, idDemanda)
  const funcao = funcaoDo(db, usuario)

  const ehTecnicoDaEquipe =
    funcao === 'tecnico' && equipesDoAtendente(db, usuario.id_usuario).includes(demanda.id_equipe)
  const ehSupervisor = supervisiona(db, usuario, demanda.id_equipe)
  if (!ehTecnicoDaEquipe && !ehSupervisor) {
    throw forbidden('Somente atendentes da Equipe ou o Supervisor podem assumir esta Demanda.')
  }

  if (
    !DISPONIVEIS.includes(codigoStatusDemanda(db, demanda)) ||
    demanda.id_usuario_responsavel != null
  ) {
    throw conflict('DEMANDA_INDISPONIVEL', 'A Demanda não está mais disponível para assunção.')
  }

  if (ehTecnicoDaEquipe && !ehSupervisor) {
    const { limite_demandas_simultaneas: limite } = byId(db, 'equipes', demanda.id_equipe)
    if (limite != null && demandasAtivasDo(db, usuario.id_usuario).length >= limite) {
      throw conflict(
        'LIMITE_ATINGIDO',
        `Limite de ${limite} Demandas simultâneas atingido para a sua Equipe.`,
      )
    }
  }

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

  const status = alterarStatus(db, demanda, 'aguardando-validacao')
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'ENVIADA_PARA_VALIDACAO',
    descricao: 'Atendimento concluído e encaminhado à Central para validação',
    agora,
    status,
  })
  return demanda
}

/**
 * Validação pela Central (RN §4.3): aprovar encerra a Demanda; devolver exige
 * parecer e retorna a Demanda ao atendimento como Em revisão.
 */
export function validarDemanda({ db, usuario, agora }, idDemanda, { decisao, parecer }) {
  const demanda = requireDemanda(db, idDemanda)
  if (funcaoDo(db, usuario) !== 'triagem') {
    throw forbidden('A validação de Demandas é feita pela Central de Triagem.')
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
  const status = alterarStatus(db, demanda, aprovada ? 'encerrada' : 'em-revisao')
  if (aprovada) demanda.data_encerramento = agora
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: aprovada ? 'VALIDACAO_APROVADA' : 'VALIDACAO_DEVOLVIDA',
    descricao: texto ?? 'Resolução validada pela Central',
    agora,
    status,
  })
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

/** Serviço executado na Demanda, com autor e data (M-09). */
export function registrarServicoExecutado(
  { db, usuario, agora },
  idDemanda,
  { descricao, id_servico = null },
) {
  const demanda = requireDemanda(db, idDemanda)
  if (demanda.id_usuario_responsavel !== usuario.id_usuario) {
    throw forbidden('Somente o responsável pela Demanda registra serviços executados.')
  }
  if (!EM_TRATAMENTO.includes(codigoStatusDemanda(db, demanda))) {
    throw conflict('STATUS_INVALIDO', 'A Demanda não está em atendimento.')
  }
  const texto = descricao?.trim()
  if (!texto) throw invalid('Descreva o serviço executado.')
  if (id_servico != null) requireById(db, 'servicos', id_servico, 'Serviço')

  return insert(db, 'servicosExecutados', {
    id_demanda: demanda.id_demanda,
    id_servico: id_servico == null ? null : Number(id_servico),
    descricao: texto,
    id_usuario: usuario.id_usuario,
    data_execucao: agora,
  })
}
