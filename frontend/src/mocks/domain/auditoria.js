import { byId, forbidden, insert, invalid, temPerfil } from './base'
import { codigoDemanda, codigoTicket, usuarioResumo } from './views'

/*
 * Auditoria Geral e Histórico do Fluxo (IS-13; PA-14.1 a PA-14.5 e M-30).
 *
 * Origem canônica única: `db.eventos`, coleção somente de acréscimo. Cada
 * alteração relevante grava UM evento por meio de `registrarEvento`; nenhum
 * evento é editado ou excluído (o registro é congelado ao ser gravado). As
 * visões abaixo apenas leem esta coleção:
 * - Auditoria Geral: visão global filtrável, exclusiva do Administrador;
 * - Histórico do Fluxo: visão contextual por Ticket/Demanda, com a descrição
 *   textual preservada (`descricao`, M-30);
 * - registros de Serviços Realizados e histórico do Limite de Demandas:
 *   projeções dos mesmos eventos (sem gravação duplicada).
 *
 * Não há eventos de navegação, visualização ou sessão (PA-14.2): os tipos de
 * sessão ficam apenas previstos no catálogo, até existir autenticação real.
 */

/** Os 9 módulos fechados da PA-14.1, na ordem aprovada. */
export const MODULOS = Object.freeze([
  { codigo: 'usuarios', nome: 'Usuários' },
  { codigo: 'perfis-acesso', nome: 'Perfis de Acesso' },
  { codigo: 'estrutura-organizacional', nome: 'Estrutura Organizacional' },
  { codigo: 'alocacao', nome: 'Alocação' },
  { codigo: 'tickets', nome: 'Tickets' },
  { codigo: 'demandas', nome: 'Demandas' },
  { codigo: 'servicos-realizados', nome: 'Serviços Realizados' },
  { codigo: 'catalogo-parametros', nome: 'Catálogo e Parâmetros' },
  { codigo: 'configuracoes-sla', nome: 'Configurações de SLA' },
])

/** Módulos cujos eventos compõem o Histórico do Fluxo (visão contextual). */
const MODULOS_DO_FLUXO = ['tickets', 'demandas']

const t = (modulo, nome, extra = {}) => ({ modulo, nome, ...extra })
// Tipos sem operação correspondente na camada atual: catalogados, nunca gravados.
const SEM_OPERACAO = { previsto: true, motivo: 'Operação ainda não disponível nesta versão.' }
const SESSAO = { previsto: true, motivo: 'Previsto para quando houver autenticação real.' }

/** Catálogo de tipos de evento: código → módulo e nome exibido. */
export const TIPOS_EVENTO = Object.freeze({
  // 1. Usuários
  USUARIO_CADASTRADO: t('usuarios', 'Usuário cadastrado'),
  USUARIO_EDITADO: t('usuarios', 'Usuário editado'),
  USUARIO_INATIVADO: t('usuarios', 'Usuário inativado'),
  USUARIO_REATIVADO: t('usuarios', 'Usuário reativado'),
  // 2. Perfis de Acesso
  PERFIS_ALTERADOS: t('perfis-acesso', 'Perfis de acesso alterados'),
  PERFIL_CADASTRADO: t('perfis-acesso', 'Perfil de acesso cadastrado'),
  PERFIL_EDITADO: t('perfis-acesso', 'Perfil de acesso editado'),
  PERFIL_INATIVADO: t('perfis-acesso', 'Perfil de acesso inativado'),
  PERFIL_REATIVADO: t('perfis-acesso', 'Perfil de acesso reativado'),
  PERMISSOES_ALTERADAS: t('perfis-acesso', 'Permissões do perfil alteradas'),
  // 3. Estrutura Organizacional
  DEPARTAMENTO_CADASTRADO: t('estrutura-organizacional', 'Departamento cadastrado'),
  DEPARTAMENTO_EDITADO: t('estrutura-organizacional', 'Departamento editado'),
  DEPARTAMENTO_INATIVADO: t('estrutura-organizacional', 'Departamento inativado'),
  DEPARTAMENTO_REATIVADO: t('estrutura-organizacional', 'Departamento reativado'),
  EQUIPE_CADASTRADA: t('estrutura-organizacional', 'Equipe cadastrada'),
  EQUIPE_EDITADA: t('estrutura-organizacional', 'Equipe editada'),
  EQUIPE_INATIVADA: t('estrutura-organizacional', 'Equipe inativada'),
  EQUIPE_REATIVADA: t('estrutura-organizacional', 'Equipe reativada'),
  // 4. Alocação
  ALOCACAO_ALTERADA: t('alocacao', 'Alocação alterada'),
  // 5. Tickets
  TICKET_RECEBIDO: t('tickets', 'Ticket recebido'),
  TICKET_ASSUMIDO: t('tickets', 'Responsável pelo Ticket definido'),
  STATUS_TICKET_ATUALIZADO: t('tickets', 'Status do Ticket atualizado'),
  TICKET_ENCERRADO: t('tickets', 'Ticket encerrado'),
  TICKET_CANCELADO: t('tickets', 'Ticket cancelado'),
  // 6. Demandas
  DEMANDA_CRIADA: t('demandas', 'Demanda criada'),
  DEMANDA_ENCAMINHADA: t('demandas', 'Demanda encaminhada'),
  DEMANDA_ASSUMIDA: t('demandas', 'Demanda assumida'),
  DEMANDA_RETIRADA: t('demandas', 'Demanda retirada do responsável'),
  DEMANDA_DESATRIBUIDA: t('demandas', 'Demanda desatribuída'),
  DEMANDA_TRANSFERIDA: t('demandas', 'Demanda transferida'),
  DEMANDA_ENVIADA_FILA: t('demandas', 'Demanda enviada para outra fila'),
  DEMANDA_REDISTRIBUIDA: t('demandas', 'Demanda redistribuída'),
  DEMANDA_REENCAMINHADA: t('demandas', 'Demanda reencaminhada pela Central'),
  DEMANDA_VENCIDA: t('demandas', 'Demanda vencida'),
  ENVIADA_PARA_VALIDACAO: t('demandas', 'Demanda enviada para validação'),
  VALIDACAO_APROVADA: t('demandas', 'Resolução validada'),
  VALIDACAO_DEVOLVIDA: t('demandas', 'Revisão solicitada'),
  CANCELAMENTO_ENCAMINHADO: t('demandas', 'Cancelamento encaminhado para validação'),
  CANCELAMENTO_APROVADO: t('demandas', 'Cancelamento validado'),
  CANCELAMENTO_CENTRAL: t('demandas', 'Demanda cancelada pela Central'),
  CANCELAMENTO_EM_CASCATA: t('demandas', 'Demanda cancelada em cascata'),
  // 7. Serviços Realizados
  SERVICO_INCLUIDO: t('servicos-realizados', 'Serviço incluído no registro'),
  SERVICO_MARCADO: t('servicos-realizados', 'Serviço marcado como realizado'),
  SERVICO_DESMARCADO: t('servicos-realizados', 'Serviço desmarcado'),
  SERVICO_EXCLUIDO: t('servicos-realizados', 'Serviço excluído do registro'),
  SERVICO_RESTAURADO: t('servicos-realizados', 'Serviço restaurado no registro'),
  REGISTRO_SERVICOS_ENCERRADO: t('servicos-realizados', 'Registro de serviços encerrado'),
  // 8. Catálogo e Parâmetros
  SERVICO_CATALOGO_CADASTRADO: t('catalogo-parametros', 'Serviço cadastrado no Catálogo'),
  LIMITE_DEMANDAS_ALTERADO: t('catalogo-parametros', 'Limite de Demandas da Equipe alterado'),
  STATUS_DEMANDA_CADASTRADO: t('catalogo-parametros', 'Status de Demanda cadastrado'),
  STATUS_DEMANDA_INATIVADO: t('catalogo-parametros', 'Status de Demanda inativado'),
  STATUS_DEMANDA_REATIVADO: t('catalogo-parametros', 'Status de Demanda reativado'),
  STATUS_DEMANDA_ALTERADO: t('catalogo-parametros', 'Status de Demanda alterado'),
  CLASSIFICACAO_ALTERADA: t('catalogo-parametros', 'Classificação alterada', SEM_OPERACAO),
  GRUPO_SERVICOS_ALTERADO: t('catalogo-parametros', 'Grupo de Serviços alterado', SEM_OPERACAO),
  // 9. Configurações de SLA
  SLA_ATUALIZADO: t('configuracoes-sla', 'Parâmetros de SLA publicados'),
  SLA_RESTAURADO: t('configuracoes-sla', 'Configuração padrão de SLA restaurada'),
  // Sessão (PA-14.2): somente previstos.
  LOGIN_REALIZADO: t(null, 'Login realizado', SESSAO),
  LOGIN_MALSUCEDIDO: t(null, 'Tentativa de login malsucedida', SESSAO),
  LOGOUT: t(null, 'Logout', SESSAO),
  ACESSO_AUDITORIA: t(null, 'Acesso à Auditoria Geral', SESSAO),
})

/** Chaves de metadados da PA-14.4, na ordem de exibição. */
export const CHAVES_METADADOS = Object.freeze([
  'valoresAnteriores',
  'valoresNovos',
  'justificativa',
  'origemOperacao',
  'registrosRelacionados',
  'detalhes',
  'efeitosDecorrentes',
])

const vazio = (valor) =>
  valor == null ||
  valor === '' ||
  (Array.isArray(valor) && valor.length === 0) ||
  (typeof valor === 'object' && !Array.isArray(valor) && Object.keys(valor).length === 0)

/** Mantém só os metadados aplicáveis: sem chaves vazias nem desconhecidas. */
function metadadosAplicaveis(metadados = {}) {
  const limpos = {}
  for (const chave of Object.keys(metadados)) {
    if (!CHAVES_METADADOS.includes(chave)) throw new Error(`Metadado desconhecido: ${chave}`)
  }
  for (const chave of CHAVES_METADADOS) {
    let valor = metadados[chave]
    if (valor && typeof valor === 'object' && !Array.isArray(valor)) {
      valor = Object.fromEntries(Object.entries(valor).filter(([, v]) => !vazio(v)))
    }
    if (Array.isArray(valor)) valor = valor.filter((v) => !vazio(v))
    if (!vazio(valor)) limpos[chave] = valor
  }
  return limpos
}

function congelar(objeto) {
  for (const valor of Object.values(objeto)) {
    if (valor && typeof valor === 'object' && !Object.isFrozen(valor)) congelar(valor)
  }
  return Object.freeze(objeto)
}

/** Reaplica a imutabilidade após recarregar o estado salvo na aba. */
export function congelarEventos(db) {
  for (const evento of db.eventos ?? []) congelar(evento)
  return db
}

/**
 * Único ponto de gravação de eventos auditáveis (somente acréscimo).
 *
 * @param {object} dados
 * @param {string} dados.tipo        Código do catálogo TIPOS_EVENTO (não previsto).
 * @param {number|null} dados.idUsuario Autor; null em operações automáticas.
 * @param {string} dados.agora       Data e hora da operação.
 * @param {string} dados.descricao   Descrição textual (preservada no Histórico do Fluxo, M-30).
 * @param {object} [dados.entidade]  { tipo, id, rotulo } do registro afetado.
 * @param {object} [dados.fluxo]     { id_ticket, id_demanda, status: [anterior, novo] }.
 * @param {object} [dados.chaves]    Identificadores para as projeções contextuais.
 * @param {object} [dados.metadados] Metadados da PA-14.4 (apenas os aplicáveis).
 */
export function registrarEvento(
  db,
  {
    tipo,
    idUsuario = null,
    agora,
    descricao,
    entidade = null,
    fluxo = null,
    chaves = null,
    metadados,
  },
) {
  const definicao = TIPOS_EVENTO[tipo]
  if (!definicao || definicao.previsto) {
    throw new Error(`Tipo de evento não gravável: ${tipo}`)
  }
  if (!agora || !descricao) throw new Error('Evento sem data/hora ou descrição.')
  const evento = insert(db, 'eventos', {
    data_hora: agora,
    id_usuario: idUsuario ?? null,
    modulo: definicao.modulo,
    tipo,
    descricao,
    entidade,
    // Campos do Histórico do Fluxo (M-30): preenchidos só nos eventos de fluxo.
    id_ticket: fluxo?.id_ticket ?? null,
    id_demanda: fluxo?.id_demanda ?? null,
    status_anterior: fluxo?.status?.[0] ?? null,
    status_novo: fluxo?.status?.[1] ?? null,
    chaves: chaves ?? null,
    metadados: metadadosAplicaveis(metadados),
  })
  return congelar(evento)
}

// --- Rótulos de registros relacionados --------------------------------------

export function rotuloTicket(db, idTicket) {
  const ticket = byId(db, 'tickets', idTicket)
  return ticket ? `Ticket ${codigoTicket(ticket.numero_ticket)}` : null
}

export function rotuloDemanda(db, idDemanda) {
  const demanda = byId(db, 'demandas', idDemanda)
  return demanda ? `Demanda ${codigoDemanda(demanda.numero_demanda)}` : null
}

export const rotuloUsuario = (usuario) =>
  usuario ? `Usuário ${usuario.nome_completo} (${usuario.username})` : null

// --- Projeções contextuais (leitura da origem canônica) ---------------------

/** Histórico do Fluxo: eventos de Tickets e Demandas, no formato de historico_fluxo. */
export function historicoFluxo(db) {
  return db.eventos
    .filter((e) => MODULOS_DO_FLUXO.includes(e.modulo))
    .map((e) => ({
      id_historico_fluxo: e.id_evento,
      id_ticket: e.id_ticket,
      id_demanda: e.id_demanda,
      id_usuario: e.id_usuario,
      evento: e.tipo,
      descricao: e.descricao,
      status_anterior: e.status_anterior,
      status_novo: e.status_novo,
      data_hora: e.data_hora,
    }))
}

const EVENTO_CHECKLIST = {
  SERVICO_INCLUIDO: 'INCLUSAO',
  SERVICO_MARCADO: 'MARCACAO',
  SERVICO_DESMARCADO: 'DESMARCACAO',
  SERVICO_EXCLUIDO: 'EXCLUSAO',
  SERVICO_RESTAURADO: 'RESTAURACAO',
  REGISTRO_SERVICOS_ENCERRADO: 'ENCERRAMENTO',
}

/** Eventos dos registros de Serviços Realizados (§12.7), por item e registro. */
export function eventosChecklist(db) {
  return db.eventos
    .filter((e) => e.tipo in EVENTO_CHECKLIST)
    .map((e) => ({
      id_evento_checklist: e.id_evento,
      id_checklist: e.chaves.id_checklist,
      id_item_checklist: e.chaves.id_item_checklist ?? null,
      evento: EVENTO_CHECKLIST[e.tipo],
      id_usuario: e.id_usuario,
      data_hora: e.data_hora,
    }))
}

/** Histórico do Limite de Demandas simultâneas por Equipe (RN §7). */
export function historicoLimites(db) {
  return db.eventos
    .filter((e) => e.tipo === 'LIMITE_DEMANDAS_ALTERADO')
    .map((e) => ({
      id_historico_limite: e.id_evento,
      id_equipe: e.chaves.id_equipe,
      valor_anterior: e.chaves.valor_anterior,
      valor_novo: e.chaves.valor_novo,
      id_usuario: e.id_usuario,
      data_hora: e.data_hora,
    }))
}

// --- Auditoria Geral (visão global, exclusiva do Administrador) -------------

function exigirAdministrador(db, usuario) {
  if (!temPerfil(db, usuario, 'administrador')) {
    throw forbidden('A Auditoria Geral é exclusiva do perfil Administrador.')
  }
}

const DATA = /^\d{4}-\d{2}-\d{2}$/

/** Instante (ISO) de início ou fim de um dia informado como AAAA-MM-DD (horário local). */
function limiteDoDia(texto, fim) {
  if (!texto) return null
  if (!DATA.test(texto)) throw invalid('Informe as datas do período no formato AAAA-MM-DD.')
  const [ano, mes, dia] = texto.split('-').map(Number)
  const data = fim ? new Date(ano, mes - 1, dia, 23, 59, 59, 999) : new Date(ano, mes - 1, dia)
  return data.toISOString()
}

export function eventoView(db, evento) {
  const definicao = TIPOS_EVENTO[evento.tipo]
  return {
    id_evento: evento.id_evento,
    data_hora: evento.data_hora,
    modulo: MODULOS.find((m) => m.codigo === evento.modulo),
    tipo: { codigo: evento.tipo, nome: definicao.nome },
    descricao: evento.descricao,
    usuario: evento.id_usuario == null ? null : usuarioResumo(db, evento.id_usuario),
    entidade: evento.entidade,
    metadados: evento.metadados,
  }
}

/** Catálogo exibido nos filtros: módulos, tipos (inclusive previstos) e autores. */
export function catalogoAuditoria(db) {
  const autores = [...new Set(db.eventos.map((e) => e.id_usuario).filter((id) => id != null))]
  return {
    modulos: MODULOS,
    tipos: Object.entries(TIPOS_EVENTO).map(([codigo, d]) => ({
      codigo,
      nome: d.nome,
      modulo: d.modulo,
      previsto: Boolean(d.previsto),
      motivo: d.motivo ?? null,
    })),
    autores: autores
      .map((id) => usuarioResumo(db, id))
      .sort((a, b) => a.nome_completo.localeCompare(b.nome_completo, 'pt-BR')),
  }
}

/**
 * Consulta da Auditoria Geral. Filtros: período (inicio/fim, AAAA-MM-DD),
 * usuário (id ou "sistema"), tipo de evento e módulo. Mais recentes primeiro.
 */
export function consultarAuditoria({ db, usuario }, filtros = {}) {
  exigirAdministrador(db, usuario)
  const { inicio, fim, usuario: autor, tipo, modulo } = filtros
  if (modulo && !MODULOS.some((m) => m.codigo === modulo)) throw invalid('Módulo desconhecido.')
  if (tipo && !TIPOS_EVENTO[tipo]) throw invalid('Tipo de evento desconhecido.')
  const desde = limiteDoDia(inicio, false)
  const ate = limiteDoDia(fim, true)
  if (desde && ate && desde > ate) throw invalid('A data inicial deve ser anterior à final.')

  const eventos = db.eventos
    .filter(
      (e) =>
        (!desde || e.data_hora >= desde) &&
        (!ate || e.data_hora <= ate) &&
        (!autor || (autor === 'sistema' ? e.id_usuario == null : e.id_usuario === Number(autor))) &&
        (!tipo || e.tipo === tipo) &&
        (!modulo || e.modulo === modulo),
    )
    .sort((a, b) => b.data_hora.localeCompare(a.data_hora) || b.id_evento - a.id_evento)
    .map((e) => eventoView(db, e))
  return { ...catalogoAuditoria(db), eventos, total: eventos.length }
}
