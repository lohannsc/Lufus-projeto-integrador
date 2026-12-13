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
import { ticketDistribuido } from './statusTicket'

/*
 * Operações sobre Tickets (RN §3). O status do Ticket é atualizado pelas regras
 * automáticas confirmadas (Documento Mestre §7.3 e §7.4; ver statusTicket.js).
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
    // Recém-criado sem status (Sem status); entra na fila por colocarNaFila (§7.3).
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
 * na fila compartilhada da Central e o status não muda (a matriz de
 * precedência dos status está pendente).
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
  return ticket
}

/**
 * Classifica e encaminha uma Demanda derivada do Ticket (RN §3.2, §3.3 e §6).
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
  ticketDistribuido(db, ticket.id_ticket, { agora })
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
 * Encerramento pela Triagem (RN §3.4): sempre ação própria, nunca automático.
 * Com Demandas (decisão de 13/12/2026): todas em estado terminal — `encerrada`
 * (exibida como "Validada") ou `cancelado` (exibida como "Cancelada") — e ao
 * menos uma `encerrada`. Em andamento, aguardando validação, em revisão etc.
 * bloqueiam; todas canceladas também bloqueiam (o Ticket já passa
 * automaticamente a Cancelado). Sem Demandas, exige motivo (justificativa não vazia). A comunicação final ao
 * solicitante é registrada como mensagem de saída — nenhum e-mail é enviado.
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
  if (demandas.length > 0) {
    const codigos = demandas.map((d) => codigoStatusDemanda(db, d))
    if (codigos.some((codigo) => !['encerrada', 'cancelado'].includes(codigo))) {
      throw conflict(
        'ENCERRAMENTO_BLOQUEADO',
        `O encerramento será liberado quando todas as ${demandas.length} demandas estiverem validadas ou canceladas.`,
      )
    }
    if (!codigos.includes('encerrada')) {
      throw conflict(
        'ENCERRAMENTO_BLOQUEADO',
        'O encerramento exige ao menos uma demanda validada; com todas canceladas, o ticket é cancelado.',
      )
    }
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
