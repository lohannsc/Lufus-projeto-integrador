import {
  byId,
  codigoStatusDemanda,
  codigoStatusTicket,
  conflict,
  forbidden,
  funcaoDo,
  insert,
  invalid,
  requireById,
  statusDemandaPorCodigo,
  statusTicketPorCodigo,
} from './base'
import { calcularVencimento, prazoResolucao, registrarHistorico, versaoSlaEm } from './fluxo'
import { atualizarStatusTicket, colocarNaFila, iniciarTriagem } from './statusTicket'
import { codigoDemanda, codigoTicket } from './views'

/*
 * Operações sobre Tickets (RN §3). O status do Ticket segue a PA-1 e os
 * gatilhos da PA-3 (decisões de 14/12/2026; ver statusTicket.js).
 */

function exigirTriagem(db, usuario) {
  if (funcaoDo(db, usuario) !== 'triagem') {
    throw forbidden('Operação exclusiva da Central de Atendimento.')
  }
}

/**
 * Criação de Demanda (Matriz de Permissões, 13/12/2026): Atendente de Triagem
 * e, em contingência operacional da Triagem, o Gerente. Vale somente para
 * criarDemanda; as demais operações do Ticket continuam exclusivas da Triagem.
 */
const FUNCOES_CRIAM_DEMANDA = ['triagem', 'gerente']

/**
 * Encerramento e cancelamento do Ticket (PA-1.5, PA-3.7 e PA-3.8): Central de
 * Atendimento (Atendente de Triagem) ou Gerente, sob as mesmas regras.
 */
const FUNCOES_FINALIZAM_TICKET = ['triagem', 'gerente']

function exigirFinalizacaoDoTicket(db, usuario) {
  if (!FUNCOES_FINALIZAM_TICKET.includes(funcaoDo(db, usuario))) {
    throw forbidden(
      'Encerramento e cancelamento exclusivos da Central de Atendimento e do Gerente.',
    )
  }
}

function exigirCriacaoDeDemanda(db, usuario) {
  if (!FUNCOES_CRIAM_DEMANDA.includes(funcaoDo(db, usuario))) {
    throw forbidden('Criação de Demanda exclusiva da Central de Atendimento e do Gerente.')
  }
}

function exigirAberto(db, ticket) {
  if (byId(db, 'statusTicket', ticket.id_status_ticket)?.finalizador) {
    throw conflict('TICKET_FINALIZADO', 'Tickets encerrados ou cancelados não são reabertos.')
  }
}

const demandasDo = (db, idTicket) => db.demandas.filter((d) => d.id_ticket === idTicket)

/**
 * Registro de e-mail recebido como Ticket (RN §3.1). Usado apenas para montar
 * os dados simulados: o recebimento real de e-mails não faz parte do frontend.
 */
export function receberTicket(db, dados, agora) {
  const ticket = insert(db, 'tickets', {
    id_operacao: db.operacao.id_operacao,
    // Sem status (M-01) só até a inclusão na fila logo abaixo (PA-3.1).
    id_status_ticket: null,
    id_ticket_anterior: dados.id_ticket_anterior ?? null,
    numero_ticket: dados.numero_ticket,
    nome_solicitante: dados.nome_solicitante,
    email_solicitante: dados.email_solicitante,
    assunto: dados.assunto,
    descricao_inicial: dados.descricao_inicial,
    origem: 'EMAIL',
    data_abertura: agora,
    data_encerramento: null,
    id_usuario_responsavel_triagem: null,
  })
  // O conteúdo original do e-mail é preservado (RN §3.1).
  insert(db, 'mensagens', {
    id_ticket: ticket.id_ticket,
    id_usuario: null,
    remetente: dados.email_solicitante,
    destinatario: db.operacao.email_atendimento,
    conteudo: dados.descricao_inicial,
    direcao: 'ENTRADA',
    data_criacao: agora,
  })
  registrarHistorico(db, {
    id_ticket: ticket.id_ticket,
    evento: 'TICKET_RECEBIDO',
    descricao: 'Ticket criado a partir de e-mail recebido',
    agora,
  })
  // PA-3.1: todo Ticket recebido por e-mail nasce Na fila.
  colocarNaFila(db, ticket, agora)
  return ticket
}

/**
 * Define o Responsável pelo Ticket preservando o histórico: encerra a
 * atribuição vigente e abre uma nova (Documento Mestre §7.5).
 */
export function atribuirTicket(db, ticket, idUsuario, agora) {
  const vigente = db.atribuicoesTicket.find(
    (a) => a.id_ticket === ticket.id_ticket && a.data_fim == null,
  )
  if (vigente) vigente.data_fim = agora
  insert(db, 'atribuicoesTicket', {
    id_ticket: ticket.id_ticket,
    id_usuario: idUsuario,
    data_atribuicao: agora,
    data_fim: null,
  })
  ticket.id_usuario_responsavel_triagem = idUsuario
}

/**
 * Assumir Ticket (Documento Mestre §7.5; RD): qualquer Atendente de Triagem
 * assume, inclusive um Ticket já atribuído a outro atendente. O Ticket continua
 * na fila compartilhada da Central. PA-3.2: assumir um Ticket Na fila inicia a
 * triagem (Em triagem); trocas posteriores de responsável não mudam o status.
 */
export function assumirTicket({ db, usuario, agora }, idTicket) {
  const ticket = requireById(db, 'tickets', idTicket, 'Ticket')
  exigirTriagem(db, usuario)
  exigirAberto(db, ticket)
  if (ticket.id_usuario_responsavel_triagem === usuario.id_usuario) {
    throw conflict('JA_RESPONSAVEL', 'Você já é o Responsável pelo Ticket.')
  }

  const anterior = byId(db, 'usuarios', ticket.id_usuario_responsavel_triagem)
  atribuirTicket(db, ticket, usuario.id_usuario, agora)
  registrarHistorico(db, {
    id_ticket: ticket.id_ticket,
    idUsuario: usuario.id_usuario,
    evento: 'TICKET_ASSUMIDO',
    descricao: anterior
      ? `Ticket assumido por ${usuario.nome_completo} (responsável anterior: ${anterior.nome_completo})`
      : `Ticket assumido por ${usuario.nome_completo}`,
    agora,
  })
  iniciarTriagem(db, ticket, { agora, idUsuario: usuario.id_usuario })
  return ticket
}

/**
 * Classifica uma Demanda derivada do Ticket (RN §3.2, §3.3 e §6) e, por padrão,
 * a encaminha à Equipe. Com `dados.encaminhar === false`, a Demanda fica criada
 * e aguardando encaminhamento (`encaminhada: false`; PA-3.3), fora da fila da
 * Equipe até `encaminharDemandaParaEquipe` (PA-3.4).
 * A Equipe e o Departamento vêm da Subcategoria; o SLA é calculado pela
 * combinação Tipo de Serviço + Prioridade.
 * `opcoes.numero` existe só para a carga inicial reproduzir os códigos DM-xxxx dos protótipos.
 */
export function criarDemanda({ db, usuario, agora }, idTicket, dados, opcoes = {}) {
  exigirCriacaoDeDemanda(db, usuario)
  const ticket = requireById(db, 'tickets', idTicket, 'Ticket')
  exigirAberto(db, ticket)

  const titulo = dados.titulo?.trim()
  if (!titulo) throw invalid('Informe o título da Demanda.')
  const subcategoria = requireById(db, 'subcategorias', dados.id_subcategoria, 'Subcategoria')
  const tipo = requireById(db, 'tiposServico', dados.id_tipo_servico, 'Tipo de Serviço')
  const prioridade = requireById(db, 'prioridades', dados.id_prioridade, 'Prioridade')
  if (tipo.id_subcategoria !== subcategoria.id_subcategoria) {
    throw invalid('O Tipo de Serviço não pertence à Subcategoria informada.')
  }
  if (dados.id_servico != null) {
    const servico = requireById(db, 'servicos', dados.id_servico, 'Serviço')
    if (servico.id_tipo_servico !== tipo.id_tipo_servico) {
      throw invalid('O Serviço não pertence ao Tipo de Serviço informado.')
    }
  }
  if (![subcategoria, tipo, prioridade].every((item) => item.ativo)) {
    throw invalid('A classificação utiliza registros inativos.')
  }

  const categoria = byId(db, 'categorias', subcategoria.id_categoria)
  const equipe = byId(db, 'equipes', subcategoria.id_equipe)
  // Versão dos parâmetros de SLA ativa na criação, vinculada à Demanda (M-27).
  const versaoSla = versaoSlaEm(db, agora)
  const horas = prazoResolucao(db, tipo.id_tipo_servico, prioridade.id_prioridade, versaoSla)
  if (horas == null) throw invalid('Não há prazo de SLA configurado para esta classificação.')

  const encaminhar = dados.encaminhar !== false
  const numero =
    opcoes.numero ?? db.demandas.reduce((max, d) => Math.max(max, d.numero_demanda), 0) + 1
  const demanda = insert(db, 'demandas', {
    numero_demanda: numero,
    id_ticket: ticket.id_ticket,
    id_status_demanda: statusDemandaPorCodigo(db, 'pendente').id_status_demanda,
    id_prioridade: prioridade.id_prioridade,
    id_categoria: categoria.id_categoria,
    id_subcategoria: subcategoria.id_subcategoria,
    id_tipo_servico: tipo.id_tipo_servico,
    id_servico: dados.id_servico == null ? null : Number(dados.id_servico),
    titulo,
    descricao: dados.descricao?.trim() || null,
    id_departamento: categoria.id_departamento,
    id_equipe: equipe.id_equipe,
    id_usuario_responsavel: null,
    // PA-3.3/PA-3.4: false enquanto a Demanda aguarda encaminhamento à Equipe.
    encaminhada: encaminhar,
    // Desistência encaminhada pelo atendente para validação (Documento Mestre §7.6).
    cancelamento_solicitado: null,
    // Fila Vencida (revisão do Lote 1): entrada única e responsável anterior.
    data_entrada_vencida: null,
    id_usuario_responsavel_anterior: null,
    data_criacao: agora,
    data_encerramento: null,
    id_versao_sla: versaoSla.id_versao_sla,
    sla_prazo_horas: horas,
    sla_inicio: agora,
    sla_vencimento: calcularVencimento(db, agora, horas, versaoSla),
  })
  if (encaminhar) {
    entrarNaFilaDaEquipe(db, demanda, usuario, agora, [null, 'pendente'])
  } else {
    registrarHistorico(db, {
      id_demanda: demanda.id_demanda,
      idUsuario: usuario.id_usuario,
      evento: 'DEMANDA_CRIADA',
      descricao: `Criada e aguardando encaminhamento para a equipe ${equipe.nome}`,
      agora,
      status: [null, 'pendente'],
    })
  }
  registrarHistorico(db, {
    id_ticket: ticket.id_ticket,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_CRIADA',
    descricao: encaminhar
      ? `DM-${numero} criada e encaminhada para ${equipe.nome}`
      : `DM-${numero} criada; aguardando encaminhamento para ${equipe.nome}`,
    agora,
  })
  atualizarStatusTicket(db, ticket.id_ticket, { agora })
  return demanda
}

/** Abre a atribuição da Demanda na fila da Equipe (sem responsável) e registra o encaminhamento. */
function entrarNaFilaDaEquipe(db, demanda, usuario, agora, status) {
  insert(db, 'atribuicoesDemanda', {
    id_demanda: demanda.id_demanda,
    id_departamento: demanda.id_departamento,
    id_equipe: demanda.id_equipe,
    id_usuario: null,
    data_atribuicao: agora,
    data_fim: null,
    observacao: null,
  })
  registrarHistorico(db, {
    id_demanda: demanda.id_demanda,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_ENCAMINHADA',
    descricao: `Recebida na fila da equipe ${byId(db, 'equipes', demanda.id_equipe).nome}`,
    agora,
    status,
  })
}

/**
 * Encaminhamento explícito de Demanda criada sem encaminhamento (PA-3.4):
 * Central de Atendimento ou Gerente (mesmas funções da criação). A Demanda
 * entra na fila da Equipe como Pendente; o Ticket é reavaliado e passa a
 * Distribuído quando todas as Demandas estiverem encaminhadas.
 */
export function encaminharDemandaParaEquipe({ db, usuario, agora }, idDemanda) {
  exigirCriacaoDeDemanda(db, usuario)
  const demanda = requireById(db, 'demandas', idDemanda, 'Demanda')
  const ticket = byId(db, 'tickets', demanda.id_ticket)
  exigirAberto(db, ticket)
  if (demanda.encaminhada !== false) {
    throw conflict('DEMANDA_JA_ENCAMINHADA', 'A Demanda já foi encaminhada à Equipe.')
  }
  if (codigoStatusDemanda(db, demanda) !== 'pendente') {
    throw conflict('STATUS_INVALIDO', 'Somente Demanda pendente pode ser encaminhada.')
  }

  demanda.encaminhada = true
  entrarNaFilaDaEquipe(db, demanda, usuario, agora, null)
  registrarHistorico(db, {
    id_ticket: ticket.id_ticket,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_ENCAMINHADA',
    descricao: `DM-${demanda.numero_demanda} encaminhada para ${byId(db, 'equipes', demanda.id_equipe).nome}`,
    agora,
  })
  atualizarStatusTicket(db, ticket.id_ticket, { agora })
  return demanda
}

/** Assentamento imutável do Ticket, registrado pela Central. */
export function registrarAssentamentoTicket({ db, usuario, agora }, idTicket, { conteudo }) {
  exigirTriagem(db, usuario)
  const ticket = requireById(db, 'tickets', idTicket, 'Ticket')
  exigirAberto(db, ticket)
  const texto = conteudo?.trim()
  if (!texto) throw invalid('Informe o conteúdo do assentamento.')

  return insert(db, 'assentamentos', {
    id_ticket: ticket.id_ticket,
    id_demanda: null,
    id_usuario: usuario.id_usuario,
    conteudo: texto,
    interno: true,
    data_criacao: agora,
  })
}

/**
 * Cancelamento explícito (PA-3.8): Central de Atendimento ou Gerente, com
 * justificativa obrigatória, somente se o Ticket não tem Demandas ou se nenhuma
 * foi encaminhada. No mesmo ato, as Demandas não encaminhadas e não finalizadas
 * passam a Cancelado (em cascata), sem exclusão de registros e com histórico.
 * Cancelado é exclusivo desta ação: o cancelamento das Demandas não cancela o
 * Ticket automaticamente (PA-1.5).
 */
export function cancelarTicket({ db, usuario, agora }, idTicket, { justificativa } = {}) {
  exigirFinalizacaoDoTicket(db, usuario)
  const ticket = requireById(db, 'tickets', idTicket, 'Ticket')
  exigirAberto(db, ticket)
  const demandas = demandasDo(db, ticket.id_ticket)
  if (demandas.some((d) => d.encaminhada !== false)) {
    throw conflict(
      'CANCELAMENTO_BLOQUEADO',
      'O cancelamento está bloqueado porque já existem demandas encaminhadas para equipes.',
    )
  }
  const texto = justificativa?.trim()
  if (!texto) throw invalid('Informe a justificativa do cancelamento.')

  const codigo = codigoTicket(ticket.numero_ticket)
  const canceladas = []
  for (const demanda of demandas) {
    if (byId(db, 'statusDemanda', demanda.id_status_demanda).finalizador) continue
    const anterior = codigoStatusDemanda(db, demanda)
    demanda.id_status_demanda = statusDemandaPorCodigo(db, 'cancelado').id_status_demanda
    demanda.data_encerramento = agora
    registrarHistorico(db, {
      id_demanda: demanda.id_demanda,
      idUsuario: usuario.id_usuario,
      evento: 'CANCELAMENTO_EM_CASCATA',
      descricao: `Cancelada com o cancelamento do ${codigo}: ${texto}`,
      agora,
      status: [anterior, 'cancelado'],
      justificativa: texto,
    })
    canceladas.push(codigoDemanda(demanda.numero_demanda))
  }
  return finalizar(db, ticket, usuario, agora, 'cancelado', 'TICKET_CANCELADO', texto, {
    justificativa: texto,
    efeitos: canceladas.map((c) => `${c} cancelada em cascata`),
  })
}

/**
 * Encerramento explícito (PA-1.5 e PA-3.7): Central de Atendimento ou Gerente,
 * nunca automático. Com Demandas, todas em `encerrada` (exibida como
 * "Validada") ou `cancelado`, inclusive todas canceladas; qualquer outra
 * situação (inclusive Vencida ou aguardando encaminhamento) bloqueia. Sem
 * Demandas, exige justificativa. Idempotente: Ticket já encerrado é devolvido
 * sem novo registro. A comunicação final ao solicitante é registrada como
 * mensagem de saída — nenhum e-mail é enviado.
 */
export function encerrarTicket(
  { db, usuario, agora },
  idTicket,
  { justificativa, mensagem_final: mensagemFinal } = {},
) {
  exigirFinalizacaoDoTicket(db, usuario)
  const ticket = requireById(db, 'tickets', idTicket, 'Ticket')
  if (codigoStatusTicket(db, ticket) === 'encerrado') return ticket
  exigirAberto(db, ticket)

  const demandas = demandasDo(db, ticket.id_ticket)
  const texto = justificativa?.trim() || null
  if (demandas.length === 0 && !texto) {
    throw invalid('Informe o motivo do encerramento de Ticket sem Demandas.')
  }
  const emAberto = demandas.filter(
    (d) => !['encerrada', 'cancelado'].includes(codigoStatusDemanda(db, d)),
  ).length
  if (emAberto) {
    throw conflict(
      'ENCERRAMENTO_BLOQUEADO',
      `O encerramento será liberado quando todas as ${demandas.length} demandas estiverem validadas ou canceladas.`,
    )
  }

  if (mensagemFinal?.trim()) {
    insert(db, 'mensagens', {
      id_ticket: ticket.id_ticket,
      id_usuario: usuario.id_usuario,
      remetente: db.operacao.email_atendimento,
      destinatario: ticket.email_solicitante,
      conteudo: mensagemFinal.trim(),
      direcao: 'SAIDA',
      data_criacao: agora,
    })
  }
  return finalizar(
    db,
    ticket,
    usuario,
    agora,
    'encerrado',
    'TICKET_ENCERRADO',
    texto ?? 'Todas as Demandas foram finalizadas',
  )
}

function finalizar(db, ticket, usuario, agora, codigo, evento, descricao, extras = {}) {
  const anterior = codigoStatusTicket(db, ticket)
  ticket.id_status_ticket = statusTicketPorCodigo(db, codigo).id_status_ticket
  ticket.data_encerramento = agora
  registrarHistorico(db, {
    id_ticket: ticket.id_ticket,
    idUsuario: usuario.id_usuario,
    evento,
    descricao,
    agora,
    status: [anterior, codigo],
    ...extras,
  })
  return ticket
}
