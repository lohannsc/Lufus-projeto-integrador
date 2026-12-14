import {
  byId,
  codigoStatusDemanda,
  conflict,
  forbidden,
  insert,
  invalid,
  requireById,
} from './base'
import { registrarEvento, rotuloDemanda, rotuloTicket } from './auditoria'
import { disponivelParaInclusao, normalizar, servicoCatalogoView } from './catalogoServicos'

/*
 * Checklist da Demanda (Documento Mestre §12).
 *
 * Uma Demanda → vários registros independentes → um por responsável que
 * assumir o atendimento (§12.1). Itens não são copiados entre registros, e os
 * registros de outros responsáveis ficam somente para leitura (§12.2 e §12.7).
 *
 * Coleções:
 * - checklists: registro de um responsável (id próprio, não derivado da
 *   Demanda); origem ATENDENTE (IA apenas prevista, §12.6).
 * - itensChecklist: tipo SERVICO_REALIZADO (único tipo com regras definidas),
 *   estado PENDENTE | CONCLUIDO | ABANDONADO (§12.4), exclusão lógica.
 * - eventos (origem canônica da Auditoria, PA-14.3): SERVICO_INCLUIDO,
 *   SERVICO_MARCADO, SERVICO_DESMARCADO, SERVICO_EXCLUIDO e SERVICO_RESTAURADO,
 *   por item, e REGISTRO_SERVICOS_ENCERRADO, do registro inteiro, com autor e
 *   data/hora (§12.7). `eventosChecklist(db)` (auditoria.js) é a projeção por
 *   registro/item, com os nomes INCLUSAO … ENCERRAMENTO.
 *
 * Finalização (PA-4, §12.7): quando a participação do responsável termina
 * (encaminhamento, redistribuição, transferência, retirada, vencimento ou
 * mudança de função), o registro aberto é finalizado: fica permanentemente
 * somente leitura, os itens PENDENTE passam a ABANDONADO e é registrado o
 * evento ENCERRAMENTO. Quem volta a atender a Demanda (reassunção ou revisão)
 * cria um novo registro ao incluir o primeiro serviço (Q8).
 *
 * Pendentes (§12.5, item 5): associação técnica do registro à atribuição;
 * notificação de novo serviço ao Supervisor.
 */

const EM_TRATAMENTO = ['em-atendimento', 'em-revisao']
export const TIPO_SERVICO_REALIZADO = 'SERVICO_REALIZADO'

function atribuicaoVigente(db, demanda) {
  return db.atribuicoesDemanda.find(
    (a) => a.id_demanda === demanda.id_demanda && a.data_fim == null,
  )
}

/**
 * Registro aberto do responsável atual na atribuição vigente, ou null. Registros
 * finalizados não são reabertos: a próxima inclusão cria um novo (PA-4, Q8).
 */
function registroDoResponsavel(db, demanda, usuario) {
  const desde = atribuicaoVigente(db, demanda)?.data_atribuicao ?? ''
  return (
    db.checklists.find(
      (c) =>
        c.id_demanda === demanda.id_demanda &&
        c.id_usuario === usuario.id_usuario &&
        c.data_finalizacao == null &&
        c.data_criacao >= desde,
    ) ?? null
  )
}

/**
 * Finaliza o registro aberto do responsável (PA-4; Documento Mestre §12.7):
 * somente leitura permanente, itens PENDENTE → ABANDONADO (CONCLUIDO
 * permanece) e evento ENCERRAMENTO. Nada é copiado. `idAutor` é quem executou
 * a operação (null quando automática, como no vencimento do SLA).
 * Devolve o registro finalizado, ou null se não havia registro aberto.
 */
export function finalizarRegistroAberto(db, demanda, idResponsavel, agora, idAutor = null) {
  if (idResponsavel == null) return null
  const registro = db.checklists.find(
    (c) =>
      c.id_demanda === demanda.id_demanda &&
      c.id_usuario === idResponsavel &&
      c.data_finalizacao == null,
  )
  if (!registro) return null
  registro.data_finalizacao = agora
  let abandonados = 0
  for (const item of db.itensChecklist) {
    if (
      item.id_checklist === registro.id_checklist &&
      !item.excluido &&
      item.estado === 'PENDENTE'
    ) {
      item.estado = 'ABANDONADO'
      abandonados += 1
    }
  }
  const dono = byId(db, 'usuarios', registro.id_usuario)
  registrarEvento(db, {
    tipo: 'REGISTRO_SERVICOS_ENCERRADO',
    idUsuario: idAutor,
    agora,
    descricao: `Registro de serviços de ${dono.nome_completo} encerrado com o fim da participação; passa a somente leitura`,
    entidade: rotuloRegistro(registro, dono),
    chaves: { id_checklist: registro.id_checklist },
    metadados: {
      origemOperacao: idAutor == null ? 'Automática do sistema' : null,
      registrosRelacionados: relacionados(db, demanda),
      efeitosDecorrentes: abandonados
        ? [
            abandonados === 1
              ? '1 serviço pendente marcado como abandonado'
              : `${abandonados} serviços pendentes marcados como abandonados`,
          ]
        : null,
    },
  })
  return registro
}

function exigirResponsavelEmAtendimento(db, demanda, usuario) {
  if (demanda.id_usuario_responsavel !== usuario.id_usuario) {
    throw forbidden('Somente o responsável atual altera o próprio registro de serviços realizados.')
  }
  if (!EM_TRATAMENTO.includes(codigoStatusDemanda(db, demanda))) {
    throw conflict('STATUS_INVALIDO', 'A Demanda não está em atendimento.')
  }
}

const rotuloRegistro = (registro, dono) => ({
  tipo: 'Registro de serviços',
  id: registro.id_checklist,
  rotulo: `Registro de serviços de ${dono.nome_completo}`,
})

const relacionados = (db, demanda) => [
  rotuloDemanda(db, demanda.id_demanda),
  rotuloTicket(db, demanda.id_ticket),
]

const ACAO = {
  SERVICO_INCLUIDO: 'incluído no',
  SERVICO_MARCADO: 'marcado como realizado no',
  SERVICO_DESMARCADO: 'desmarcado no',
  SERVICO_EXCLUIDO: 'excluído do',
  SERVICO_RESTAURADO: 'restaurado no',
}

/** Evento de item do registro, gravado na origem canônica (PA-14.3). */
function evento(db, item, tipo, usuario, agora, efeitos = null) {
  const registro = byId(db, 'checklists', item.id_checklist)
  const demanda = byId(db, 'demandas', registro.id_demanda)
  const servico = byId(db, 'servicosCatalogo', item.id_servico_catalogo)
  const marcado = { CONCLUIDO: 'Realizado', PENDENTE: 'Pendente' }
  const marcacao = ['SERVICO_MARCADO', 'SERVICO_DESMARCADO'].includes(tipo)
  registrarEvento(db, {
    tipo,
    idUsuario: usuario.id_usuario,
    agora,
    descricao: `Serviço "${servico.nome}" ${ACAO[tipo]} registro de ${usuario.nome_completo}`,
    entidade: rotuloRegistro(registro, byId(db, 'usuarios', registro.id_usuario)),
    chaves: { id_checklist: item.id_checklist, id_item_checklist: item.id_item_checklist },
    metadados: {
      valoresAnteriores: marcacao
        ? { Situação: tipo === 'SERVICO_MARCADO' ? marcado.PENDENTE : marcado.CONCLUIDO }
        : null,
      valoresNovos: marcacao ? { Situação: marcado[item.estado] } : null,
      registrosRelacionados: relacionados(db, demanda),
      efeitosDecorrentes: efeitos,
    },
  })
}

const ativoNoRegistro = (db, idChecklist, idServico) =>
  db.itensChecklist.some(
    (i) => i.id_checklist === idChecklist && !i.excluido && i.id_servico_catalogo === idServico,
  )

/** Cadastro imediato de serviço não encontrado: Pendente de classificação (§12.7). */
function cadastrarServico(db, nome, usuario, agora) {
  const texto = nome?.trim()
  if (!texto) throw invalid('Informe o nome do serviço.')
  const existente = db.servicosCatalogo.find((s) => normalizar(s.nome) === normalizar(texto))
  if (existente) {
    if (!disponivelParaInclusao(db, existente)) {
      throw conflict('SERVICO_INDISPONIVEL', 'Este serviço está inativo no Catálogo de serviços.')
    }
    return existente
  }
  const servico = insert(db, 'servicosCatalogo', {
    nome: texto,
    id_grupo_servico: null,
    // Prioridade definida pela classificação posterior (M-29); sem valor até lá.
    id_prioridade: null,
    ativo: true,
  })
  registrarEvento(db, {
    tipo: 'SERVICO_CATALOGO_CADASTRADO',
    idUsuario: usuario.id_usuario,
    agora,
    descricao: `Serviço "${texto}" cadastrado no Catálogo, pendente de classificação`,
    entidade: { tipo: 'Serviço do catálogo', id: servico.id_servico_catalogo, rotulo: texto },
    metadados: {
      origemOperacao: 'Registro de Serviços Realizados (cadastro imediato)',
      valoresNovos: { Nome: texto, Grupo: 'Pendente de classificação' },
    },
  })
  return servico
}

/**
 * Inclui um serviço no registro do responsável atual. Cria o registro na
 * primeira inclusão. `novo_servico` cadastra o nome no Catálogo antes.
 */
export function adicionarServicoRealizado(
  { db, usuario, agora },
  idDemanda,
  { id_servico_catalogo, novo_servico } = {},
) {
  const demanda = requireById(db, 'demandas', idDemanda, 'Demanda')
  exigirResponsavelEmAtendimento(db, demanda, usuario)
  let registro = registroDoResponsavel(db, demanda, usuario)
  const ultimoServico = Math.max(0, ...db.servicosCatalogo.map((s) => s.id_servico_catalogo))

  const servico =
    novo_servico != null
      ? cadastrarServico(db, novo_servico, usuario, agora)
      : requireById(db, 'servicosCatalogo', id_servico_catalogo, 'Serviço do catálogo')
  if (!disponivelParaInclusao(db, servico)) {
    throw conflict('SERVICO_INDISPONIVEL', 'Este serviço não está disponível para novas inclusões.')
  }
  if (registro && ativoNoRegistro(db, registro.id_checklist, servico.id_servico_catalogo)) {
    throw conflict('SERVICO_DUPLICADO', 'Este serviço já está no seu registro.')
  }

  registro ??= insert(db, 'checklists', {
    id_demanda: demanda.id_demanda,
    id_usuario: usuario.id_usuario,
    origem: 'ATENDENTE',
    data_criacao: agora,
    data_finalizacao: null,
  })
  const item = insert(db, 'itensChecklist', {
    id_checklist: registro.id_checklist,
    tipo: TIPO_SERVICO_REALIZADO,
    id_servico_catalogo: servico.id_servico_catalogo,
    estado: 'PENDENTE',
    id_usuario_inclusao: usuario.id_usuario,
    data_inclusao: agora,
    id_usuario_marcacao: null,
    data_marcacao: null,
    excluido: false,
    id_usuario_exclusao: null,
    data_exclusao: null,
  })
  evento(
    db,
    item,
    'SERVICO_INCLUIDO',
    usuario,
    agora,
    novo_servico != null && servico.id_servico_catalogo > ultimoServico
      ? [`Serviço "${servico.nome}" cadastrado no Catálogo, pendente de classificação`]
      : null,
  )
  return item
}

/** Item do registro atual do usuário, com a Demanda em atendimento. */
function itemEditavel(db, usuario, idItem) {
  const item = requireById(db, 'itensChecklist', idItem, 'Item do checklist')
  const registro = byId(db, 'checklists', item.id_checklist)
  const demanda = byId(db, 'demandas', registro.id_demanda)
  exigirResponsavelEmAtendimento(db, demanda, usuario)
  if (
    registro.id_usuario !== usuario.id_usuario ||
    registroDoResponsavel(db, demanda, usuario)?.id_checklist !== registro.id_checklist
  ) {
    throw forbidden('Registros anteriores ficam somente para leitura.')
  }
  return item
}

/** Marca (CONCLUIDO) ou desmarca (PENDENTE) um serviço. */
export function marcarServicoRealizado({ db, usuario, agora }, idItem, { marcado } = {}) {
  const item = itemEditavel(db, usuario, idItem)
  if (item.excluido) throw conflict('ITEM_EXCLUIDO', 'O serviço foi excluído.')
  const estado = marcado ? 'CONCLUIDO' : 'PENDENTE'
  if (item.estado === estado) return item
  item.estado = estado
  item.id_usuario_marcacao = usuario.id_usuario
  item.data_marcacao = agora
  evento(db, item, marcado ? 'SERVICO_MARCADO' : 'SERVICO_DESMARCADO', usuario, agora)
  return item
}

/** Exclusão lógica; os eventos permanecem para auditoria. */
export function excluirServicoRealizado({ db, usuario, agora }, idItem) {
  const item = itemEditavel(db, usuario, idItem)
  if (item.excluido) return item
  item.excluido = true
  item.id_usuario_exclusao = usuario.id_usuario
  item.data_exclusao = agora
  evento(db, item, 'SERVICO_EXCLUIDO', usuario, agora)
  return item
}

/** Desfazer a exclusão: restaura o serviço, se não houver outro igual ativo. */
export function restaurarServicoRealizado({ db, usuario, agora }, idItem) {
  const item = itemEditavel(db, usuario, idItem)
  if (!item.excluido) return item
  if (ativoNoRegistro(db, item.id_checklist, item.id_servico_catalogo)) {
    throw conflict('SERVICO_DUPLICADO', 'Este serviço já está no seu registro.')
  }
  item.excluido = false
  item.id_usuario_exclusao = null
  item.data_exclusao = null
  evento(db, item, 'SERVICO_RESTAURADO', usuario, agora)
  return item
}

/**
 * Ordenação dos serviços no registro: prioridade do serviço no Catálogo
 * (M-29; maior nível primeiro, sem prioridade por último) e depois o nome.
 */
function porPrioridade(db) {
  const nivel = (servico) =>
    servico.id_prioridade == null ? -1 : byId(db, 'prioridades', servico.id_prioridade).nivel
  return (a, b) =>
    nivel(b.servicoRegistro) - nivel(a.servicoRegistro) ||
    a.servicoRegistro.nome.localeCompare(b.servicoRegistro.nome, 'pt-BR')
}

/**
 * Registros da Demanda para os Detalhes: o registro atual (do responsável na
 * atribuição vigente) primeiro e os demais do mais recente para o mais antigo.
 * Itens excluídos e registros sem itens ativos não aparecem (§12.7).
 */
export function checklistsDaDemanda(db, demanda) {
  const desde = atribuicaoVigente(db, demanda)?.data_atribuicao ?? null
  const ehAtual = (c) =>
    desde != null &&
    c.id_usuario === demanda.id_usuario_responsavel &&
    c.data_finalizacao == null &&
    c.data_criacao >= desde

  return db.checklists
    .filter((c) => c.id_demanda === demanda.id_demanda)
    .map((c) => {
      const usuario = byId(db, 'usuarios', c.id_usuario)
      const itens = db.itensChecklist
        .filter((i) => i.id_checklist === c.id_checklist && !i.excluido)
        .map((i) => ({
          ...i,
          servicoRegistro: byId(db, 'servicosCatalogo', i.id_servico_catalogo),
        }))
        .sort(porPrioridade(db))
        .map(({ servicoRegistro, ...i }) => ({
          ...i,
          marcado: i.estado === 'CONCLUIDO',
          servico: servicoCatalogoView(db, servicoRegistro),
        }))
      return {
        ...c,
        usuario: { id_usuario: usuario.id_usuario, nome_completo: usuario.nome_completo },
        atual: ehAtual(c),
        itens,
      }
    })
    .filter((c) => c.itens.length > 0)
    .sort(
      (a, b) => Number(b.atual) - Number(a.atual) || b.data_criacao.localeCompare(a.data_criacao),
    )
}
