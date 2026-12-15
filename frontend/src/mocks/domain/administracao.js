import {
  byCodigo,
  byId,
  conflict,
  forbidden,
  insert,
  invalid,
  requireById,
  temPerfil,
} from './base'
import { registrarEvento } from './auditoria'
import { modulosPermissoes } from '../data/permissoes'

/*
 * Administração da estrutura, dos perfis e dos status (Sitemap v1.1, 2ª etapa;
 * RN §8.1, §9 e §10.2). Exclusiva do perfil Administrador.
 *
 * - Nada é excluído: só há inativação lógica e reativação.
 * - A Central de Triagem e suas três equipes padrão, os perfis protegidos e os
 *   status do sistema não podem ser editados nem inativados.
 * - Inativação só sem dependências: a recusa lista o que ainda está vinculado.
 * - Departamentos e Equipes são apenas cadastro estrutural: função operacional
 *   e supervisão são definidas pelo Gerente, na Alocação.
 * - Cada alteração grava um evento na Auditoria.
 */

/** Equipe nova começa com o limite usual; o Gerente o ajusta em Limite de Demandas. */
export const LIMITE_INICIAL = 5

function exigirAdministrador({ db, usuario }) {
  if (!temPerfil(db, usuario, 'administrador')) {
    throw forbidden('Operação disponível apenas para o perfil Administrador.')
  }
}

const normalizar = (texto) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Nome obrigatório, sem espaços sobrando e até 60 caracteres. */
function validarNome(nome) {
  const texto = typeof nome === 'string' ? nome.trim().replace(/\s+/g, ' ') : ''
  if (!texto) throw invalid('Informe o nome.')
  if (texto.length > 60) throw invalid('O nome deve ter até 60 caracteres.')
  return texto
}

function validarDescricao(descricao) {
  const texto = typeof descricao === 'string' ? descricao.trim() : ''
  if (texto.length > 160) throw invalid('A descrição deve ter até 160 caracteres.')
  return texto
}

/** Nome único na lista (inclui inativos), sem diferenciar acentos nem maiúsculas. */
function exigirNomeLivre(nome, existentes, mensagem) {
  const alvo = normalizar(nome)
  if (existentes.some((n) => normalizar(n) === alvo)) throw conflict('NOME_EM_USO', mensagem)
}

const contar = (n, singular, plural) => (n ? `${n} ${n === 1 ? singular : plural}` : null)
const demandasAtivas = (db, filtro) =>
  db.demandas.filter(
    (d) => filtro(d) && !byId(db, 'statusDemanda', d.id_status_demanda).finalizador,
  )
const vigentes = (lista, campo, id) =>
  lista.filter((v) => v[campo] === id && v.data_fim_vinculo == null)

/** Recusa a inativação enquanto houver dependências, listando cada uma. */
function exigirSemDependencias(nome, dependencias, orientacao) {
  const lista = dependencias.filter(Boolean)
  if (lista.length) {
    throw conflict(
      'DEPENDENCIAS_ATIVAS',
      `Não é possível inativar ${nome}. Ainda há: ${lista.join('; ')}. ${orientacao}`,
    )
  }
}

/** Grava o evento da operação, com o autor e a origem. */
function registrar({ db, usuario, agora }, { tipo, descricao, entidade, origem, antes, depois }) {
  registrarEvento(db, {
    tipo,
    idUsuario: usuario.id_usuario,
    agora,
    descricao,
    entidade,
    metadados: {
      valoresAnteriores: antes,
      valoresNovos: depois,
      origemOperacao: `Administração › ${origem}`,
    },
  })
}

/** Só os campos que mudaram ({ antes, depois }), ou null quando nada mudou. */
function diferencas(antes, depois) {
  const chaves = Object.keys(depois).filter((k) => antes[k] !== depois[k])
  if (!chaves.length) return null
  // Um valor vazio também é informação: aparece como "—" no evento.
  const escolher = (obj) => Object.fromEntries(chaves.map((k) => [k, obj[k] || '—']))
  return { antes: escolher(antes), depois: escolher(depois) }
}

/**
 * Inativa ou reativa um registro com campo `ativo`. `validar` confere as
 * dependências antes de qualquer alteração.
 */
function mudarSituacao(ctx, { registro, ativo, artigo = 'o', entidade, tipo, origem, validar }) {
  const situacao = (valor) => `${valor ? 'Ativ' : 'Inativ'}${artigo}`
  if (registro.ativo === ativo) {
    throw conflict('SITUACAO_ATUAL', `${entidade.rotulo} já está ${situacao(ativo).toLowerCase()}.`)
  }
  validar?.()
  registro.ativo = ativo
  registrar(ctx, {
    tipo,
    descricao: `${entidade.rotulo} ${ativo ? 'reativad' : 'inativad'}${artigo}`,
    entidade,
    origem,
    antes: { Situação: situacao(!ativo) },
    depois: { Situação: situacao(ativo) },
  })
  return registro
}

// --- Departamentos ----------------------------------------------------------

const ORIGEM_DEPARTAMENTOS = 'Departamentos'
const NOME_DEPARTAMENTO_EM_USO = 'Já existe um departamento com este nome.'

const entidadeDepartamento = (d) => ({
  tipo: 'Departamento',
  id: d.id_departamento,
  rotulo: `Departamento ${d.nome}`,
})

function departamentoEditavel(db, id) {
  const departamento = requireById(db, 'departamentos', id, 'Departamento')
  if (departamento.padrao) {
    throw conflict(
      'ESTRUTURA_PROTEGIDA',
      `${departamento.nome} é um departamento padrão do sistema e não pode ser alterado nem inativado.`,
    )
  }
  return departamento
}

const nomesDepartamentos = (db, exceto) =>
  db.departamentos.filter((d) => d !== exceto).map((d) => d.nome)

export function criarDepartamento(ctx, dados = {}) {
  exigirAdministrador(ctx)
  const { db, agora } = ctx
  const nome = validarNome(dados.nome)
  exigirNomeLivre(nome, nomesDepartamentos(db), NOME_DEPARTAMENTO_EM_USO)
  const novo = insert(db, 'departamentos', {
    id_operacao: db.operacao.id_operacao,
    nome,
    padrao: false,
    ativo: true,
    data_criacao: agora,
  })
  const entidade = entidadeDepartamento(novo)
  registrar(ctx, {
    tipo: 'DEPARTAMENTO_CADASTRADO',
    descricao: `${entidade.rotulo} cadastrado`,
    entidade,
    origem: ORIGEM_DEPARTAMENTOS,
    depois: { Nome: nome },
  })
  return novo
}

export function editarDepartamento(ctx, id, dados = {}) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const departamento = departamentoEditavel(db, id)
  const nome = validarNome(dados.nome)
  exigirNomeLivre(nome, nomesDepartamentos(db, departamento), NOME_DEPARTAMENTO_EM_USO)
  const mudou = diferencas({ Nome: departamento.nome }, { Nome: nome })
  if (!mudou) return departamento
  departamento.nome = nome
  const entidade = entidadeDepartamento(departamento)
  registrar(ctx, {
    tipo: 'DEPARTAMENTO_EDITADO',
    descricao: `${entidade.rotulo} editado`,
    entidade,
    origem: ORIGEM_DEPARTAMENTOS,
    ...mudou,
  })
  return departamento
}

export function inativarDepartamento(ctx, id) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const departamento = departamentoEditavel(db, id)
  const idDepartamento = departamento.id_departamento
  return mudarSituacao(ctx, {
    registro: departamento,
    ativo: false,
    entidade: entidadeDepartamento(departamento),
    tipo: 'DEPARTAMENTO_INATIVADO',
    origem: ORIGEM_DEPARTAMENTOS,
    validar: () => {
      const todas = db.equipes.filter((e) => e.id_departamento === idDepartamento)
      const equipes = todas.filter((e) => e.ativo)
      const ids = todas.map((e) => e.id_equipe)
      const demandas = demandasAtivas(db, (d) => ids.includes(d.id_equipe))
      const supervisores = vigentes(db.departamentoSupervisores, 'id_departamento', idDepartamento)
      exigirSemDependencias(
        `o departamento ${departamento.nome}`,
        [
          equipes.length > 0 &&
            `${contar(equipes.length, 'equipe ativa', 'equipes ativas')} (${equipes
              .map((e) => e.nome)
              .join(', ')})`,
          contar(supervisores.length, 'supervisor vinculado', 'supervisores vinculados'),
          contar(demandas.length, 'Demanda ativa', 'Demandas ativas'),
        ],
        'Resolva esses vínculos antes de inativar.',
      )
    },
  })
}

export function reativarDepartamento(ctx, id) {
  exigirAdministrador(ctx)
  const departamento = departamentoEditavel(ctx.db, id)
  return mudarSituacao(ctx, {
    registro: departamento,
    ativo: true,
    entidade: entidadeDepartamento(departamento),
    tipo: 'DEPARTAMENTO_REATIVADO',
    origem: ORIGEM_DEPARTAMENTOS,
  })
}

// --- Equipes ----------------------------------------------------------------

const ORIGEM_EQUIPES = 'Equipes'
const NOME_EQUIPE_EM_USO = 'Já existe uma equipe com este nome.'

const entidadeEquipe = (e) => ({ tipo: 'Equipe', id: e.id_equipe, rotulo: `Equipe ${e.nome}` })

function equipeEditavel(db, id) {
  const equipe = requireById(db, 'equipes', id, 'Equipe')
  if (equipe.padrao) {
    throw conflict(
      'ESTRUTURA_PROTEGIDA',
      `${equipe.nome} é uma equipe padrão da Central de Triagem e não pode ser alterada nem inativada.`,
    )
  }
  return equipe
}

/** Departamento de destino: ativo e fora da Central, que só tem as equipes padrão. */
function departamentoDaEquipe(db, id) {
  const departamento = byId(db, 'departamentos', id)
  if (!departamento || !departamento.ativo) throw invalid('Selecione um departamento ativo.')
  if (departamento.padrao) {
    throw conflict(
      'ESTRUTURA_PROTEGIDA',
      `${departamento.nome} mantém somente as equipes padrão Triagem, Validação e Vencimento.`,
    )
  }
  return departamento
}

const nomesEquipes = (db, exceto) => db.equipes.filter((e) => e !== exceto).map((e) => e.nome)

export function criarEquipe(ctx, dados = {}) {
  exigirAdministrador(ctx)
  const { db, agora } = ctx
  const nome = validarNome(dados.nome)
  const departamento = departamentoDaEquipe(db, dados.id_departamento)
  exigirNomeLivre(nome, nomesEquipes(db), NOME_EQUIPE_EM_USO)
  const nova = insert(db, 'equipes', {
    id_departamento: departamento.id_departamento,
    nome,
    padrao: false,
    ativo: true,
    limite_demandas_simultaneas: LIMITE_INICIAL,
    data_criacao: agora,
  })
  const entidade = entidadeEquipe(nova)
  registrar(ctx, {
    tipo: 'EQUIPE_CADASTRADA',
    descricao: `${entidade.rotulo} cadastrada`,
    entidade,
    origem: ORIGEM_EQUIPES,
    depois: {
      Nome: nome,
      Departamento: departamento.nome,
      'Limite simultâneo': String(LIMITE_INICIAL),
    },
  })
  return nova
}

export function editarEquipe(ctx, id, dados = {}) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const equipe = equipeEditavel(db, id)
  const nome = validarNome(dados.nome)
  exigirNomeLivre(nome, nomesEquipes(db, equipe), NOME_EQUIPE_EM_USO)
  const atual = byId(db, 'departamentos', equipe.id_departamento)
  let destino = atual
  if (dados.id_departamento != null && Number(dados.id_departamento) !== atual.id_departamento) {
    destino = departamentoDaEquipe(db, dados.id_departamento)
    const demandas = demandasAtivas(db, (d) => d.id_equipe === equipe.id_equipe)
    if (demandas.length) {
      throw conflict(
        'DEMANDAS_ATIVAS',
        `Não é possível mudar o departamento de ${equipe.nome}: a equipe tem ${contar(
          demandas.length,
          'Demanda ativa',
          'Demandas ativas',
        )}.`,
      )
    }
  }
  const mudou = diferencas(
    { Nome: equipe.nome, Departamento: atual.nome },
    { Nome: nome, Departamento: destino.nome },
  )
  if (!mudou) return equipe
  Object.assign(equipe, { nome, id_departamento: destino.id_departamento })
  const entidade = entidadeEquipe(equipe)
  registrar(ctx, {
    tipo: 'EQUIPE_EDITADA',
    descricao: `${entidade.rotulo} editada`,
    entidade,
    origem: ORIGEM_EQUIPES,
    ...mudou,
  })
  return equipe
}

export function inativarEquipe(ctx, id) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const equipe = equipeEditavel(db, id)
  const idEquipe = equipe.id_equipe
  return mudarSituacao(ctx, {
    registro: equipe,
    ativo: false,
    artigo: 'a',
    entidade: entidadeEquipe(equipe),
    tipo: 'EQUIPE_INATIVADA',
    origem: ORIGEM_EQUIPES,
    validar: () => {
      const demandas = demandasAtivas(db, (d) => d.id_equipe === idEquipe)
      const membros = vigentes(db.equipeAtendentes, 'id_equipe', idEquipe)
      const supervisores = vigentes(db.equipeSupervisores, 'id_equipe', idEquipe)
      // Sem equipe de destino, as Demandas dessas subcategorias não teriam para onde ir.
      const subcategorias = db.subcategorias.filter(
        (s) => s.id_equipe === idEquipe && s.ativo !== false,
      )
      exigirSemDependencias(
        `a equipe ${equipe.nome}`,
        [
          contar(demandas.length, 'Demanda ativa', 'Demandas ativas'),
          contar(membros.length, 'membro alocado', 'membros alocados'),
          contar(supervisores.length, 'supervisor vinculado', 'supervisores vinculados'),
          contar(subcategorias.length, 'subcategoria atendida', 'subcategorias atendidas'),
        ],
        'Resolva esses vínculos antes de inativar.',
      )
    },
  })
}

export function reativarEquipe(ctx, id) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const equipe = equipeEditavel(db, id)
  return mudarSituacao(ctx, {
    registro: equipe,
    ativo: true,
    artigo: 'a',
    entidade: entidadeEquipe(equipe),
    tipo: 'EQUIPE_REATIVADA',
    origem: ORIGEM_EQUIPES,
    validar: () => {
      const departamento = byId(db, 'departamentos', equipe.id_departamento)
      if (!departamento.ativo) {
        throw conflict(
          'DEPARTAMENTO_INATIVO',
          `Reative primeiro o departamento ${departamento.nome}, ao qual a equipe pertence.`,
        )
      }
    },
  })
}

// --- Perfis de Acesso -------------------------------------------------------

const ORIGEM_PERFIS = 'Perfis de Acesso'
const NOME_PERFIL_EM_USO = 'Já existe um perfil com este nome.'

const entidadePerfil = (perfil) => ({
  tipo: 'Perfil de acesso',
  id: perfil.id_perfil_acesso,
  rotulo: `Perfil ${perfil.nome}`,
})

function perfilEditavel(db, id) {
  const perfil = requireById(db, 'perfisAcesso', id, 'Perfil de acesso')
  if (perfil.protegido) {
    throw conflict(
      'PERFIL_PROTEGIDO',
      `O perfil ${perfil.nome} é protegido pelo sistema e não pode ser alterado nem inativado.`,
    )
  }
  return perfil
}

const nomesPerfis = (db, exceto) => db.perfisAcesso.filter((p) => p !== exceto).map((p) => p.nome)

const CATALOGO = modulosPermissoes.flatMap((m) =>
  m.permissoes.map((p) => ({ ...p, modulo: m.nome, exclusivo: m.exclusivo ?? null })),
)

/** Permissões existentes, sem repetição, na ordem do catálogo e fora dos módulos exclusivos. */
function validarPermissoes(lista) {
  if (!Array.isArray(lista)) throw invalid('Permissões inválidas.')
  for (const codigo of lista) {
    const permissao = byCodigo(CATALOGO, codigo)
    if (!permissao) throw invalid('Selecione somente permissões existentes.')
    if (permissao.exclusivo) {
      throw conflict(
        'MODULO_EXCLUSIVO',
        `As permissões de ${permissao.modulo} são exclusivas do perfil Administrador.`,
      )
    }
  }
  return CATALOGO.filter((p) => lista.includes(p.codigo)).map((p) => p.codigo)
}

export function criarPerfil(ctx, dados = {}) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const nome = validarNome(dados.nome)
  const descricao = validarDescricao(dados.descricao)
  exigirNomeLivre(nome, nomesPerfis(db), NOME_PERFIL_EM_USO)
  const novo = insert(db, 'perfisAcesso', {
    codigo: null,
    nome,
    descricao,
    protegido: false,
    personalizado: true,
    ativo: true,
    permissoes: [],
  })
  novo.codigo = `personalizado-${novo.id_perfil_acesso}`
  const entidade = entidadePerfil(novo)
  registrar(ctx, {
    tipo: 'PERFIL_CADASTRADO',
    descricao: `${entidade.rotulo} cadastrado`,
    entidade,
    origem: ORIGEM_PERFIS,
    depois: { Nome: nome, Descrição: descricao },
  })
  return novo
}

export function editarPerfil(ctx, id, dados = {}) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const perfil = perfilEditavel(db, id)
  const nome = validarNome(dados.nome)
  const descricao = validarDescricao(dados.descricao)
  exigirNomeLivre(nome, nomesPerfis(db, perfil), NOME_PERFIL_EM_USO)
  const mudou = diferencas(
    { Nome: perfil.nome, Descrição: perfil.descricao },
    { Nome: nome, Descrição: descricao },
  )
  if (!mudou) return perfil
  Object.assign(perfil, { nome, descricao })
  const entidade = entidadePerfil(perfil)
  registrar(ctx, {
    tipo: 'PERFIL_EDITADO',
    descricao: `${entidade.rotulo} editado`,
    entidade,
    origem: ORIGEM_PERFIS,
    ...mudou,
  })
  return perfil
}

export function salvarPermissoes(ctx, id, dados = {}) {
  exigirAdministrador(ctx)
  const perfil = perfilEditavel(ctx.db, id)
  const novas = validarPermissoes(dados.permissoes)
  const nomes = (codigos) => codigos.map((c) => byCodigo(CATALOGO, c).nome).join(', ')
  const concedidas = novas.filter((c) => !perfil.permissoes.includes(c))
  const retiradas = perfil.permissoes.filter((c) => !novas.includes(c))
  if (!concedidas.length && !retiradas.length) return perfil
  perfil.permissoes = novas
  registrar(ctx, {
    tipo: 'PERMISSOES_ALTERADAS',
    descricao: `Permissões do perfil ${perfil.nome} alteradas`,
    entidade: entidadePerfil(perfil),
    origem: ORIGEM_PERFIS,
    antes: { 'Permissões retiradas': nomes(retiradas) },
    depois: { 'Permissões concedidas': nomes(concedidas) },
  })
  return perfil
}

export function inativarPerfil(ctx, id) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const perfil = perfilEditavel(db, id)
  return mudarSituacao(ctx, {
    registro: perfil,
    ativo: false,
    entidade: entidadePerfil(perfil),
    tipo: 'PERFIL_INATIVADO',
    origem: ORIGEM_PERFIS,
    validar: () => {
      const contas = db.usuarios.filter(
        (u) => u.ativo && u.ids_perfil_acesso.includes(perfil.id_perfil_acesso),
      )
      exigirSemDependencias(
        `o perfil ${perfil.nome}`,
        [contar(contas.length, 'conta ativa vinculada', 'contas ativas vinculadas')],
        'Troque o perfil dessas contas antes de inativar.',
      )
    },
  })
}

export function reativarPerfil(ctx, id) {
  exigirAdministrador(ctx)
  const perfil = perfilEditavel(ctx.db, id)
  return mudarSituacao(ctx, {
    registro: perfil,
    ativo: true,
    entidade: entidadePerfil(perfil),
    tipo: 'PERFIL_REATIVADO',
    origem: ORIGEM_PERFIS,
  })
}

// --- Status de Demanda ------------------------------------------------------

const ORIGEM_STATUS = 'Status de Atendimento'
const NOME_STATUS_EM_USO = 'Já existe um status de Demanda com este nome.'

/** Rótulos oficiais exibidos na interface que diferem do nome interno do status. */
const ROTULOS_RESERVADOS = ['Para retomada', 'Em validação', 'Validada', 'Sem status']

const entidadeStatus = (s) => ({
  tipo: 'Status de Demanda',
  id: s.id_status_demanda,
  rotulo: `Status ${s.nome}`,
})

function statusEditavel(db, id) {
  const status = requireById(db, 'statusDemanda', id, 'Status')
  if (status.origem !== 'personalizado') {
    throw conflict(
      'STATUS_PROTEGIDO',
      'Este status faz parte do ciclo obrigatório da Demanda e não pode ser alterado nem inativado.',
    )
  }
  return status
}

const nomesStatus = (db, exceto) => [
  ...db.statusDemanda.filter((s) => s !== exceto).map((s) => s.nome),
  ...ROTULOS_RESERVADOS,
]

export function criarStatusDemanda(ctx, dados = {}) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const nome = validarNome(dados.nome)
  const descricao = validarDescricao(dados.descricao)
  exigirNomeLivre(nome, nomesStatus(db), NOME_STATUS_EM_USO)
  const novo = insert(db, 'statusDemanda', {
    codigo: null,
    nome,
    descricao,
    origem: 'personalizado',
    // Finalizar a Demanda é exclusivo dos status do sistema.
    finalizador: false,
    ativo: true,
  })
  novo.codigo = `personalizado-${novo.id_status_demanda}`
  const entidade = entidadeStatus(novo)
  registrar(ctx, {
    tipo: 'STATUS_DEMANDA_CADASTRADO',
    descricao: `${entidade.rotulo} cadastrado`,
    entidade,
    origem: ORIGEM_STATUS,
    depois: { Nome: nome, Descrição: descricao },
  })
  return novo
}

export function editarStatusDemanda(ctx, id, dados = {}) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const status = statusEditavel(db, id)
  const nome = validarNome(dados.nome)
  const descricao = validarDescricao(dados.descricao)
  exigirNomeLivre(nome, nomesStatus(db, status), NOME_STATUS_EM_USO)
  const mudou = diferencas(
    { Nome: status.nome, Descrição: status.descricao },
    { Nome: nome, Descrição: descricao },
  )
  if (!mudou) return status
  Object.assign(status, { nome, descricao })
  const entidade = entidadeStatus(status)
  registrar(ctx, {
    tipo: 'STATUS_DEMANDA_ALTERADO',
    descricao: `${entidade.rotulo} editado`,
    entidade,
    origem: ORIGEM_STATUS,
    ...mudou,
  })
  return status
}

export function inativarStatusDemanda(ctx, id) {
  exigirAdministrador(ctx)
  const { db } = ctx
  const status = statusEditavel(db, id)
  return mudarSituacao(ctx, {
    registro: status,
    ativo: false,
    entidade: entidadeStatus(status),
    tipo: 'STATUS_DEMANDA_INATIVADO',
    origem: ORIGEM_STATUS,
    validar: () => {
      const demandas = demandasAtivas(db, (d) => d.id_status_demanda === status.id_status_demanda)
      exigirSemDependencias(
        `o status ${status.nome}`,
        [contar(demandas.length, 'Demanda ativa', 'Demandas ativas')],
        'Mude o status dessas Demandas antes de inativar.',
      )
    },
  })
}

export function reativarStatusDemanda(ctx, id) {
  exigirAdministrador(ctx)
  const status = statusEditavel(ctx.db, id)
  return mudarSituacao(ctx, {
    registro: status,
    ativo: true,
    entidade: entidadeStatus(status),
    tipo: 'STATUS_DEMANDA_REATIVADO',
    origem: ORIGEM_STATUS,
  })
}
