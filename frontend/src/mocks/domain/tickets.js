import {
  byId,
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
import { calcularVencimento, prazoResolucao, registrarHistorico } from './fluxo'

/*
 * Operações sobre Tickets (RN §3). As transições automáticas entre Em análise,
 * Analisado e Em acompanhamento ainda não estão definidas (P-04): criar
 * Demandas não altera o status do Ticket nesta camada.
 */

function exigirTriagem(db, usuario) {
  if (funcaoDo(db, usuario) !== 'triagem') {
    throw forbidden('Operação exclusiva da Central de Triagem.')
  }
}

function exigirAberto(db, ticket) {
  if (byId(db, 'statusTicket', ticket.id_status_ticket).finalizador) {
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
    id_status_ticket: statusTicketPorCodigo(db, 'em-analise').id_status_ticket,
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
    status: [null, 'em-analise'],
  })
  return ticket
}

/**
 * Classifica e encaminha uma Demanda derivada do Ticket (RN §3.2, §3.3 e §6).
 * A Equipe e o Departamento vêm da Subcategoria; o SLA é calculado pela
 * combinação Tipo de Serviço + Prioridade.
 * `opcoes.numero` existe só para a carga inicial reproduzir os códigos DM-xxxx dos protótipos.
 */
export function criarDemanda({ db, usuario, agora }, idTicket, dados, opcoes = {}) {
  exigirTriagem(db, usuario)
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
  const horas = prazoResolucao(db, tipo.id_tipo_servico, prioridade.id_prioridade)
  if (horas == null) throw invalid('Não há prazo de SLA configurado para esta classificação.')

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
    data_criacao: agora,
    data_encerramento: null,
    sla_prazo_horas: horas,
    sla_inicio: agora,
    sla_vencimento: calcularVencimento(db, agora, horas),
  })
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
    descricao: `Recebida na fila da equipe ${equipe.nome}`,
    agora,
    status: [null, 'pendente'],
  })
  registrarHistorico(db, {
    id_ticket: ticket.id_ticket,
    idUsuario: usuario.id_usuario,
    evento: 'DEMANDA_CRIADA',
    descricao: `DM-${numero} criada e encaminhada para ${equipe.nome}`,
    agora,
  })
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
 * Cancelamento (RN §3.6): exige justificativa e só é permitido enquanto
 * nenhuma Demanda tiver sido encaminhada. Nesta camada toda Demanda criada já
 * é encaminhada à Equipe (P-03).
 */
export function cancelarTicket({ db, usuario, agora }, idTicket, { justificativa }) {
  exigirTriagem(db, usuario)
  const ticket = requireById(db, 'tickets', idTicket, 'Ticket')
  exigirAberto(db, ticket)
  if (demandasDo(db, ticket.id_ticket).length > 0) {
    throw conflict(
      'CANCELAMENTO_BLOQUEADO',
      'O cancelamento está bloqueado porque já existem demandas encaminhadas para equipes.',
    )
  }
  const texto = justificativa?.trim()
  if (!texto) throw invalid('Informe a justificativa do cancelamento.')

  return finalizar(db, ticket, usuario, agora, 'cancelado', 'TICKET_CANCELADO', texto)
}

/**
 * Encerramento (RN §3.4): com Demandas, todas precisam estar encerradas
 * (validadas); sem Demandas, exige motivo. A comunicação final ao solicitante
 * é registrada como mensagem de saída — nenhum e-mail é enviado.
 */
export function encerrarTicket(
  { db, usuario, agora },
  idTicket,
  { justificativa, mensagem_final: mensagemFinal } = {},
) {
  exigirTriagem(db, usuario)
  const ticket = requireById(db, 'tickets', idTicket, 'Ticket')
  exigirAberto(db, ticket)

  const demandas = demandasDo(db, ticket.id_ticket)
  const texto = justificativa?.trim() || null
  if (demandas.length === 0 && !texto) {
    throw invalid('Informe o motivo do encerramento de Ticket sem Demandas.')
  }
  const pendentes = demandas.filter(
    (d) => !byId(db, 'statusDemanda', d.id_status_demanda).finalizador,
  )
  if (pendentes.length > 0) {
    throw conflict(
      'ENCERRAMENTO_BLOQUEADO',
      `O encerramento será liberado quando todas as ${demandas.length} demandas estiverem concluídas e validadas.`,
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
    texto ?? 'Todas as Demandas foram concluídas e validadas',
  )
}

function finalizar(db, ticket, usuario, agora, codigo, evento, descricao) {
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
  })
  return ticket
}
