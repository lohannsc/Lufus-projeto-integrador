/*
 * Utilitários do "servidor" simulado: erros, inserção com identificador
 * sequencial, consultas por id e regras de vínculo/escopo dos usuários.
 */

export class DomainError extends Error {
  /**
   * @param {number} status   Código HTTP equivalente (400, 403, 404, 409, 422).
   * @param {string} codigo   Identificador estável do erro, para a interface.
   * @param {string} mensagem Texto exibível ao usuário.
   */
  constructor(status, codigo, mensagem) {
    super(mensagem)
    this.status = status
    this.codigo = codigo
  }
}

export const notFound = (entidade) =>
  new DomainError(404, 'NAO_ENCONTRADO', `${entidade} não encontrado(a).`)
export const forbidden = (mensagem = 'Operação não permitida para o seu perfil.') =>
  new DomainError(403, 'SEM_PERMISSAO', mensagem)
export const conflict = (codigo, mensagem) => new DomainError(409, codigo, mensagem)
export const invalid = (mensagem) => new DomainError(422, 'DADOS_INVALIDOS', mensagem)

/** Chave primária de cada coleção do banco simulado. */
export const ID_KEYS = {
  departamentos: 'id_departamento',
  equipes: 'id_equipe',
  usuarios: 'id_usuario',
  equipeAtendentes: 'id_equipe_atendente',
  equipeSupervisores: 'id_equipe_supervisor',
  departamentoSupervisores: 'id_departamento_supervisor',
  perfisAcesso: 'id_perfil_acesso',
  funcoesOperacionais: 'id_funcao_operacional',
  statusTicket: 'id_status_ticket',
  statusDemanda: 'id_status_demanda',
  prioridades: 'id_prioridade',
  categorias: 'id_categoria',
  subcategorias: 'id_subcategoria',
  tiposServico: 'id_tipo_servico',
  servicos: 'id_servico',
  gruposServicos: 'id_grupo_servico',
  servicosCatalogo: 'id_servico_catalogo',
  versoesSla: 'id_versao_sla',
  historicoLimites: 'id_historico_limite',
  tickets: 'id_ticket',
  mensagens: 'id_mensagem',
  demandas: 'id_demanda',
  atribuicoesDemanda: 'id_atribuicao_demanda',
  atribuicoesTicket: 'id_atribuicao_ticket',
  assentamentos: 'id_assentamento',
  checklists: 'id_checklist',
  itensChecklist: 'id_item_checklist',
  eventosChecklist: 'id_evento_checklist',
  historicoFluxo: 'id_historico_fluxo',
}

export function insert(db, colecao, registro) {
  const key = ID_KEYS[colecao]
  const id = db[colecao].reduce((max, item) => Math.max(max, item[key]), 0) + 1
  const novo = { [key]: id, ...registro }
  db[colecao].push(novo)
  return novo
}

export function byId(db, colecao, id) {
  const key = ID_KEYS[colecao]
  return db[colecao].find((item) => item[key] === Number(id)) ?? null
}

export function requireById(db, colecao, id, entidade) {
  const item = byId(db, colecao, id)
  if (!item) throw notFound(entidade)
  return item
}

export const byCodigo = (lista, codigo) => lista.find((item) => item.codigo === codigo) ?? null

// --- Usuário, perfil e função ----------------------------------------------

export function perfisDo(db, usuario) {
  return usuario.ids_perfil_acesso.map((id) => byId(db, 'perfisAcesso', id))
}

export function temPerfil(db, usuario, codigo) {
  return perfisDo(db, usuario).some((perfil) => perfil.codigo === codigo)
}

/** Código da função operacional, ou null para o usuário Não Atribuído. */
export function funcaoDo(db, usuario) {
  if (usuario.id_funcao_operacional == null) return null
  return byId(db, 'funcoesOperacionais', usuario.id_funcao_operacional).codigo
}

const vigente = (vinculo) => vinculo.data_fim_vinculo == null

/** Equipes em que o usuário atua como atendente (vínculo vigente). */
export function equipesDoAtendente(db, idUsuario) {
  return db.equipeAtendentes
    .filter((v) => v.id_usuario === idUsuario && vigente(v))
    .map((v) => v.id_equipe)
}

/** Equipes supervisionadas diretamente ou por meio do Departamento (RN §9.1). */
export function equipesSupervisionadas(db, idUsuario) {
  const diretas = db.equipeSupervisores
    .filter((v) => v.id_usuario === idUsuario && vigente(v))
    .map((v) => v.id_equipe)
  const departamentos = departamentosSupervisionados(db, idUsuario)
  const porDepartamento = db.equipes
    .filter((e) => departamentos.includes(e.id_departamento))
    .map((e) => e.id_equipe)
  return [...new Set([...diretas, ...porDepartamento])]
}

export function departamentosSupervisionados(db, idUsuario) {
  return db.departamentoSupervisores
    .filter((v) => v.id_usuario === idUsuario && vigente(v))
    .map((v) => v.id_departamento)
}

/** Usuário Supervisor com escopo sobre a Equipe informada. */
export function supervisiona(db, usuario, idEquipe) {
  return (
    funcaoDo(db, usuario) === 'supervisor' &&
    equipesSupervisionadas(db, usuario.id_usuario).includes(idEquipe)
  )
}

export function statusDemandaPorCodigo(db, codigo) {
  return byCodigo(db.statusDemanda, codigo)
}

export function statusTicketPorCodigo(db, codigo) {
  return byCodigo(db.statusTicket, codigo)
}

export function codigoStatusDemanda(db, demanda) {
  return byId(db, 'statusDemanda', demanda.id_status_demanda).codigo
}

/** Código do status do Ticket, ou null quando ainda não há status (Sem status). */
export function codigoStatusTicket(db, ticket) {
  return byId(db, 'statusTicket', ticket.id_status_ticket)?.codigo ?? null
}

/**
 * Demandas ativas sob responsabilidade do usuário: não finalizadas e
 * atribuídas a ele. Usado no limite simultâneo (RN §7) e na inativação (RN §8.5).
 */
export function demandasAtivasDo(db, idUsuario) {
  return db.demandas.filter(
    (d) =>
      d.id_usuario_responsavel === idUsuario &&
      !byId(db, 'statusDemanda', d.id_status_demanda).finalizador,
  )
}
