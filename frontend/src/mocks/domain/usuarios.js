import {
  byCodigo,
  byId,
  conflict,
  demandasAtivasDo,
  forbidden,
  funcaoDo,
  insert,
  invalid,
  perfisDo,
  requireById,
  temPerfil,
} from './base'
import { registrarEvento, rotuloUsuario } from './auditoria'
import { desatribuirPorMudancaDeFuncao, FUNCOES_QUE_ATENDEM } from './demandas'
import { codigoDemanda } from './views'

/*
 * Administração de usuários (IS-11; Documento Mestre, "Atualização de escopo —
 * 08/12/2026"; RN §8.3 e §8.5) e Alocação pelo Gerente (IS-12; Documento
 * Mestre §5.3 e §5.4; RN §5.5, §8.6 e §9.1).
 *
 * Administração (perfil Administrador):
 * - Cadastro com nome e e-mail (D-15) e perfis de acesso opcionais: zero, um ou
 *   vários, inclusive acumulados (P-01, M-17; 14/12/2026). Perfis são
 *   independentes da função operacional (0..1; M-16): a conta começa Não
 *   alocada e a função é definida pelo Gerente na Alocação.
 * - Nome de usuário gerado no padrão nomeSobrenomeNNN, com numeração global
 *   sequencial; números de contas inativas ficam reservados (nunca reutilizados).
 * - Edição: nome completo, e-mail e perfis de acesso (0..N). O nome de
 *   usuário e a função operacional não mudam por aqui.
 * - Inativação bloqueada com Demandas ativas atribuídas (RN §8.5). Os vínculos
 *   de Equipe e de supervisão vigentes são encerrados (data de fim), preservando
 *   o histórico; nada é excluído.
 * - Reativação: a conta volta sem função operacional e sem vínculos; o perfil
 *   é mantido e o identificador não muda. A alocação é feita depois, pelo Gerente.
 *
 * Alocação (perfil Gerente; ações Alocar função e Editar alocação):
 * - Funções atribuíveis pelo Gerente: Atendente Técnico, Atendente de Triagem
 *   e Supervisor. Gerente e Administrador não são atribuídos nem retirados
 *   pela Alocação (evita elevação de acesso: a função define o escopo de
 *   relatórios e da Visão Geral).
 * - Perfis e função são independentes (M-17): a função atribuível não depende
 *   dos perfis da conta. Proteção mantida: o Gerente não altera a função de
 *   contas com perfil Administrador ou Gerente (PERFIL_PROTEGIDO).
 * - Atendente Técnico: uma Equipe técnica (fora da Central de Atendimento).
 * - Atendente de Triagem: uma Equipe da Central de Atendimento.
 * - Supervisor: um único nível de escopo, com um ou mais vínculos de Equipe
 *   técnica OU de Departamento operacional (PA-4, P10).
 * - Movimentação de atendente entre Equipes depende de decisão (RN §9.1 ×
 *   Documento Mestre §5.4) e é recusada, inclusive de forma indireta: quem já
 *   atuou como atendente em uma Equipe técnica (ou da Central) só volta a ser
 *   alocado como atendente na mesma Equipe da categoria (último vínculo,
 *   vigente ou encerrado). Assim, Técnico (Equipe A) → Supervisor → Técnico
 *   (Equipe B) não contorna o bloqueio.
 * - Escopo das Demandas: a alocação é recusada se Demandas ativas do usuário
 *   que não forem desatribuídas pela mudança de função (inclusive Em
 *   validação) ficarem em Equipes fora do novo escopo de atuação. Nada é
 *   alterado nesse caso.
 * - Mudança de função: aplica desatribuirPorMudancaDeFuncao (RN §5.5; PA-4,
 *   R5, S2 e S3), sem alteração — Demandas em validação permanecem na
 *   validação; as demais voltam à fila da Equipe de origem. Vínculos
 *   incompatíveis com a nova função são encerrados (data de fim), nunca apagados.
 */

function exigirAdministrador(db, usuario) {
  if (!temPerfil(db, usuario, 'administrador')) {
    throw forbidden('Administração de usuários disponível apenas para o perfil Administrador.')
  }
}

function exigirGerente(db, usuario) {
  if (!temPerfil(db, usuario, 'gerente')) {
    throw forbidden('Alocação de usuários disponível apenas para o perfil Gerente.')
  }
}

// Identificador nomeSobrenomeNNN (RN §8.3; M-14) ----------------------------

const semAcentos = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '')
const palavras = (nome) =>
  semAcentos(nome)
    .replace(/[^A-Za-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)

/** Nome completo com ao menos nome e sobrenome (letras). */
function validarNome(nome) {
  const texto = nome?.trim().replace(/\s+/g, ' ')
  if (!texto) throw invalid('Informe o nome completo.')
  if (palavras(texto).length < 2) throw invalid('Informe nome e sobrenome.')
  return texto
}

/**
 * Perfis de acesso (0..N; P-01, M-17): lista de ids existentes e ativos, sem
 * repetição. Lista vazia é válida (conta Sem perfil de acesso).
 */
function validarPerfis(db, lista = []) {
  if (!Array.isArray(lista)) throw invalid('Perfis de acesso inválidos.')
  const unicos = [...new Set(lista.map(Number))]
  for (const id of unicos) {
    const perfil = byId(db, 'perfisAcesso', id)
    if (!perfil || !perfil.ativo) throw invalid('Selecione somente perfis de acesso existentes.')
  }
  return unicos.sort((a, b) => a - b)
}

function validarEmail(db, email, idIgnorado = null) {
  const texto = email?.trim().toLowerCase()
  if (!texto) throw invalid('Informe o e-mail.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto)) throw invalid('Informe um e-mail válido.')
  if (db.usuarios.some((u) => u.email.toLowerCase() === texto && u.id_usuario !== idIgnorado)) {
    throw conflict('EMAIL_EM_USO', 'Já existe uma conta com este e-mail.')
  }
  return texto
}

/**
 * Próximo identificador: primeiro nome + último sobrenome (camelCase, sem
 * acentos) e o próximo número da sequência global de três dígitos. A
 * sequência parte do maior número já emitido, inclusive de contas inativas.
 */
export function gerarUsername(db, nomeCompleto) {
  const partes = palavras(nomeCompleto).map((p) => p.toLowerCase())
  const capital = (p) => p.charAt(0).toUpperCase() + p.slice(1)
  const base = `${partes[0]}${capital(partes.at(-1))}`
  const maior = db.usuarios.reduce((max, u) => {
    const numero = Number(/(\d+)$/.exec(u.username ?? '')?.[1] ?? 0)
    return Math.max(max, numero)
  }, 0)
  return `${base}${String(maior + 1).padStart(3, '0')}`
}

// Auditoria (PA-14.1: módulos Usuários, Perfis de Acesso e Alocação) ---------

const ORIGEM_ADMINISTRACAO = 'Administração › Usuários'
const ORIGEM_ALOCACAO = 'Gerenciamento › Alocação'

const entidadeUsuario = (alvo) => ({
  tipo: 'Usuário',
  id: alvo.id_usuario,
  rotulo: rotuloUsuario(alvo),
})

const nomesPerfis = (db, ids) =>
  ids.length ? ids.map((id) => byId(db, 'perfisAcesso', id).nome).join(', ') : 'Nenhum'

const nomeFuncao = (db, id) =>
  id == null ? 'Não alocado' : byId(db, 'funcoesOperacionais', id).nome

/** Vínculos vigentes da conta, em texto (Equipe, supervisões de Equipe e Departamento). */
function escopoDe(db, idUsuario) {
  const nome = (colecao, id) => byId(db, colecao, id).nome
  return [
    ...vigentesDo(db.equipeAtendentes, idUsuario).map(
      (v) => `Equipe ${nome('equipes', v.id_equipe)}`,
    ),
    ...vigentesDo(db.equipeSupervisores, idUsuario).map(
      (v) => `Supervisão da Equipe ${nome('equipes', v.id_equipe)}`,
    ),
    ...vigentesDo(db.departamentoSupervisores, idUsuario).map(
      (v) => `Supervisão do Departamento ${nome('departamentos', v.id_departamento)}`,
    ),
  ]
}

/** Perfis atribuídos ou removidos: evento do módulo Perfis de Acesso (só se mudaram). */
function registrarPerfis(db, alvo, anteriores, usuario, agora) {
  const iguais =
    anteriores.length === alvo.ids_perfil_acesso.length &&
    anteriores.every((id) => alvo.ids_perfil_acesso.includes(id))
  if (iguais) return
  const novos = alvo.ids_perfil_acesso
  registrarEvento(db, {
    tipo: 'PERFIS_ALTERADOS',
    idUsuario: usuario.id_usuario,
    agora,
    descricao: `Perfis de acesso de ${alvo.nome_completo} alterados`,
    entidade: entidadeUsuario(alvo),
    metadados: {
      valoresAnteriores: { 'Perfis de acesso': nomesPerfis(db, anteriores) },
      valoresNovos: { 'Perfis de acesso': nomesPerfis(db, novos) },
      origemOperacao: ORIGEM_ADMINISTRACAO,
      detalhes: [
        novos.filter((id) => !anteriores.includes(id)).length
          ? `Atribuídos: ${nomesPerfis(
              db,
              novos.filter((id) => !anteriores.includes(id)),
            )}.`
          : null,
        anteriores.filter((id) => !novos.includes(id)).length
          ? `Removidos: ${nomesPerfis(
              db,
              anteriores.filter((id) => !novos.includes(id)),
            )}.`
          : null,
      ]
        .filter(Boolean)
        .join(' '),
    },
  })
}

// Administração de usuários (IS-11) ------------------------------------------

export function criarUsuario({ db, usuario, agora }, dados = {}) {
  exigirAdministrador(db, usuario)
  const nome = validarNome(dados.nome_completo)
  const email = validarEmail(db, dados.email)
  const perfis = validarPerfis(db, dados.ids_perfil_acesso ?? [])
  const novo = insert(db, 'usuarios', {
    id_operacao: db.operacao.id_operacao,
    nome_completo: nome,
    username: gerarUsername(db, nome),
    email,
    avatar: null,
    // Zero, um ou vários perfis (P-01, M-17).
    ids_perfil_acesso: perfis,
    // Começa Não alocado: a função é definida pelo Gerente na Alocação.
    id_funcao_operacional: null,
    ativo: true,
    alteracao_senha_obrigatoria: true,
    data_criacao: agora,
  })
  registrarEvento(db, {
    tipo: 'USUARIO_CADASTRADO',
    idUsuario: usuario.id_usuario,
    agora,
    descricao: `Conta de ${novo.nome_completo} cadastrada`,
    entidade: entidadeUsuario(novo),
    metadados: {
      valoresNovos: {
        'Nome completo': novo.nome_completo,
        'E-mail': novo.email,
        'Nome de usuário': novo.username,
        'Função operacional': 'Não alocado',
      },
      origemOperacao: ORIGEM_ADMINISTRACAO,
    },
  })
  registrarPerfis(db, novo, [], usuario, agora)
  return novo
}

export function editarUsuario({ db, usuario, agora }, idUsuario, dados = {}) {
  exigirAdministrador(db, usuario)
  const alvo = requireById(db, 'usuarios', idUsuario, 'Usuário')
  const nome = validarNome(dados.nome_completo)
  const email = validarEmail(db, dados.email, alvo.id_usuario)
  // Sem o campo, os perfis atuais são mantidos; com ele, substituem os atuais (0..N).
  const perfis =
    dados.ids_perfil_acesso === undefined
      ? alvo.ids_perfil_acesso
      : validarPerfis(db, dados.ids_perfil_acesso)
  const antes = { 'Nome completo': alvo.nome_completo, 'E-mail': alvo.email }
  const perfisAnteriores = alvo.ids_perfil_acesso
  alvo.nome_completo = nome
  alvo.email = email
  alvo.ids_perfil_acesso = perfis

  const depois = { 'Nome completo': nome, 'E-mail': email }
  const alterados = Object.keys(depois).filter((k) => antes[k] !== depois[k])
  if (alterados.length) {
    registrarEvento(db, {
      tipo: 'USUARIO_EDITADO',
      idUsuario: usuario.id_usuario,
      agora,
      descricao: `Dados cadastrais de ${alvo.nome_completo} editados`,
      entidade: entidadeUsuario(alvo),
      metadados: {
        valoresAnteriores: Object.fromEntries(alterados.map((k) => [k, antes[k]])),
        valoresNovos: Object.fromEntries(alterados.map((k) => [k, depois[k]])),
        origemOperacao: ORIGEM_ADMINISTRACAO,
      },
    })
  }
  registrarPerfis(db, alvo, perfisAnteriores, usuario, agora)
  return alvo
}

/** Encerra (data de fim) os vínculos vigentes informados; nada é apagado. */
function encerrarVinculos(vinculos, agora) {
  for (const vinculo of vinculos) vinculo.data_fim_vinculo = agora
}

const vigentesDo = (lista, idUsuario) =>
  lista.filter((v) => v.id_usuario === idUsuario && v.data_fim_vinculo == null)

export function inativarUsuario({ db, usuario, agora }, idUsuario) {
  exigirAdministrador(db, usuario)
  const alvo = requireById(db, 'usuarios', idUsuario, 'Usuário')
  if (!alvo.ativo) throw conflict('CONTA_INATIVA', 'A conta já está inativa.')
  const ativas = demandasAtivasDo(db, alvo.id_usuario)
  if (ativas.length) {
    throw conflict(
      'DEMANDAS_ATIVAS',
      `Não é possível inativar: ${alvo.nome_completo} tem ${ativas.length} ${
        ativas.length === 1 ? 'Demanda ativa atribuída' : 'Demandas ativas atribuídas'
      }. Resolva ou transfira as Demandas antes de inativar a conta.`,
    )
  }
  const vinculos = escopoDe(db, alvo.id_usuario)
  alvo.ativo = false
  encerrarVinculos(
    [
      ...vigentesDo(db.equipeAtendentes, alvo.id_usuario),
      ...vigentesDo(db.equipeSupervisores, alvo.id_usuario),
      ...vigentesDo(db.departamentoSupervisores, alvo.id_usuario),
    ],
    agora,
  )
  registrarEvento(db, {
    tipo: 'USUARIO_INATIVADO',
    idUsuario: usuario.id_usuario,
    agora,
    descricao: `Conta de ${alvo.nome_completo} inativada`,
    entidade: entidadeUsuario(alvo),
    metadados: {
      valoresAnteriores: { Situação: 'Ativa' },
      valoresNovos: { Situação: 'Inativa' },
      origemOperacao: ORIGEM_ADMINISTRACAO,
      efeitosDecorrentes: vinculos.map((v) => `Vínculo encerrado: ${v}`),
    },
  })
  return alvo
}

export function reativarUsuario({ db, usuario, agora }, idUsuario) {
  exigirAdministrador(db, usuario)
  const alvo = requireById(db, 'usuarios', idUsuario, 'Usuário')
  if (alvo.ativo) throw conflict('CONTA_ATIVA', 'A conta já está ativa.')
  const funcaoAnterior = alvo.id_funcao_operacional
  alvo.ativo = true
  // Volta sem função e sem vínculos (os anteriores não são restaurados).
  alvo.id_funcao_operacional = null
  registrarEvento(db, {
    tipo: 'USUARIO_REATIVADO',
    idUsuario: usuario.id_usuario,
    agora,
    descricao: `Conta de ${alvo.nome_completo} reativada`,
    entidade: entidadeUsuario(alvo),
    metadados: {
      valoresAnteriores: { Situação: 'Inativa' },
      valoresNovos: { Situação: 'Ativa' },
      origemOperacao: ORIGEM_ADMINISTRACAO,
      efeitosDecorrentes:
        funcaoAnterior != null
          ? [
              `Função operacional ${nomeFuncao(db, funcaoAnterior)} removida; a conta volta Não alocada`,
            ]
          : null,
    },
  })
  return alvo
}

// Alocação pelo Gerente (IS-12) ----------------------------------------------

/** Funções que o Gerente pode atribuir pela Alocação. */
export const FUNCOES_ATRIBUIVEIS = ['tecnico', 'triagem', 'supervisor']

const ids = (lista) => [...new Set((lista ?? []).map(Number))]
const daCentral = (db, equipe) => byId(db, 'departamentos', equipe.id_departamento)?.padrao === true

function equipeValida(db, idEquipe, { central }) {
  const equipe = byId(db, 'equipes', Number(idEquipe))
  if (!equipe || !equipe.ativo) throw invalid('Selecione uma Equipe ativa.')
  if (central && !daCentral(db, equipe)) {
    throw invalid('O Atendente de Triagem pertence a uma Equipe da Central de Atendimento.')
  }
  if (!central && daCentral(db, equipe)) {
    throw invalid('Selecione uma Equipe técnica (fora da Central de Atendimento).')
  }
  return equipe
}

/** Perfis cuja conta não tem a função alterada pelo Gerente (M-16/M-17, proteção). */
export const PERFIS_PROTEGIDOS = ['administrador', 'gerente']

/** Proteção: conta com perfil Administrador ou Gerente não é alocada pelo Gerente. */
function exigirContaNaoProtegida(db, alvo) {
  const protegidos = perfisDo(db, alvo).filter((p) => PERFIS_PROTEGIDOS.includes(p.codigo))
  if (protegidos.length) {
    throw conflict(
      'PERFIL_PROTEGIDO',
      `A função operacional de contas com perfil ${protegidos
        .map((p) => p.nome)
        .join(' e ')} não é alterada pela Alocação.`,
    )
  }
}

/** Função atribuível pela Alocação (independente dos perfis da conta; M-17). */
function exigirFuncaoAtribuivel(funcao) {
  if (!funcao || !funcao.ativo) throw invalid('Selecione uma função operacional válida.')
  if (!FUNCOES_ATRIBUIVEIS.includes(funcao.codigo)) {
    throw conflict(
      'FUNCAO_NAO_ATRIBUIVEL',
      'Gerente e Administrador não são atribuídos pela Alocação. Selecione Atendente Técnico, Atendente de Triagem ou Supervisor.',
    )
  }
}

/**
 * Vínculos exigidos pela função (sem gravar nada): equipe do atendente ou
 * escopo de supervisão. Lança erro de validação quando incompatíveis.
 */
function vinculosDaFuncao(db, codigo, dados) {
  if (codigo === 'supervisor') {
    const equipes = ids(dados.ids_equipes_supervisao)
    const departamentos = ids(dados.ids_departamentos_supervisao)
    if (equipes.length && departamentos.length) {
      throw invalid(
        'O escopo de supervisão é de um único nível: Equipes ou Departamentos, sem misturar.',
      )
    }
    if (!equipes.length && !departamentos.length) {
      throw invalid('Defina o escopo de supervisão: ao menos uma Equipe ou um Departamento.')
    }
    for (const id of equipes) equipeValida(db, id, { central: false })
    for (const id of departamentos) {
      const departamento = byId(db, 'departamentos', id)
      if (!departamento || !departamento.ativo || departamento.padrao) {
        throw invalid('Selecione Departamentos operacionais ativos.')
      }
    }
    return { equipe: null, equipes, departamentos }
  }
  if (dados.id_equipe == null || dados.id_equipe === '') {
    throw invalid(
      codigo === 'tecnico'
        ? 'O Atendente Técnico precisa de uma Equipe.'
        : 'O Atendente de Triagem precisa de uma Equipe da Central de Atendimento.',
    )
  }
  const equipe = equipeValida(db, dados.id_equipe, { central: codigo === 'triagem' })
  return { equipe: equipe.id_equipe, equipes: [], departamentos: [] }
}

/**
 * Movimentação entre Equipes (direta ou indireta) depende de decisão: o
 * último vínculo de atendente da mesma categoria (técnica ou Central),
 * vigente ou encerrado, fixa a Equipe.
 */
function exigirSemMovimentacao(db, alvo, idEquipe) {
  const destino = byId(db, 'equipes', idEquipe)
  const ultimo = db.equipeAtendentes
    .filter((v) => v.id_usuario === alvo.id_usuario)
    .filter((v) => daCentral(db, byId(db, 'equipes', v.id_equipe)) === daCentral(db, destino))
    .sort(
      (a, b) =>
        (a.data_fim_vinculo == null) - (b.data_fim_vinculo == null) ||
        a.data_inicio_vinculo.localeCompare(b.data_inicio_vinculo) ||
        a.id_equipe_atendente - b.id_equipe_atendente,
    )
    .at(-1)
  if (ultimo && ultimo.id_equipe !== idEquipe) {
    const origem = byId(db, 'equipes', ultimo.id_equipe)
    throw conflict(
      'MOVIMENTACAO_PENDENTE',
      `A movimentação do atendente entre Equipes ainda depende de decisão (RN §9.1): ${alvo.nome_completo} atuou por último em ${origem.nome}. A alocação como atendente só é possível nessa Equipe.`,
    )
  }
}

/** Equipes do novo escopo de atuação (atendente ou supervisão). */
function equipesDoEscopo(db, novos) {
  if (novos.equipe != null) return [novos.equipe]
  return [
    ...novos.equipes,
    ...db.equipes
      .filter((e) => novos.departamentos.includes(e.id_departamento))
      .map((e) => e.id_equipe),
  ]
}

/**
 * Demandas ativas que continuarão com o usuário (não desatribuídas pela
 * mudança de função) precisam estar no novo escopo; caso contrário, recusa
 * sem alterar nada — inclusive as Demandas Em validação.
 */
function exigirDemandasNoEscopo(db, alvo, novos, desatribuira) {
  if (desatribuira) return
  const escopo = equipesDoEscopo(db, novos)
  const fora = demandasAtivasDo(db, alvo.id_usuario).filter((d) => !escopo.includes(d.id_equipe))
  if (fora.length) {
    throw conflict(
      'DEMANDAS_FORA_DO_ESCOPO',
      `${alvo.nome_completo} tem Demandas ativas em Equipes fora do novo escopo (${fora
        .map((d) => codigoDemanda(d.numero_demanda))
        .join(
          ', ',
        )}). Conclua, transfira ou redistribua essas Demandas antes de alterar a alocação.`,
    )
  }
}

/**
 * Alocar função / Editar alocação. Devolve o usuário e as Demandas
 * desatribuídas pela mudança de função (vazio quando não se aplica).
 * Todas as validações ocorrem antes de qualquer alteração.
 */
export function alocarUsuario(ctx, idUsuario, dados = {}) {
  const { db, usuario, agora } = ctx
  exigirGerente(db, usuario)
  const alvo = requireById(db, 'usuarios', idUsuario, 'Usuário')
  if (!alvo.ativo) {
    throw conflict('CONTA_INATIVA', 'Contas inativas não são alocadas. Reative a conta antes.')
  }
  exigirContaNaoProtegida(db, alvo)
  const funcao = byCodigo(db.funcoesOperacionais, dados.funcao)
  exigirFuncaoAtribuivel(funcao)
  const anterior = funcaoDo(db, alvo)
  if (['gerente', 'administrador'].includes(anterior)) {
    throw conflict(
      'FUNCAO_NAO_ATRIBUIVEL',
      'A função de Gestão (Gerente ou Administrador) não é alterada pela Alocação.',
    )
  }
  const novos = vinculosDaFuncao(db, funcao.codigo, dados)
  if (novos.equipe != null) exigirSemMovimentacao(db, alvo, novos.equipe)
  const desatribuira =
    FUNCOES_QUE_ATENDEM.includes(anterior) && !FUNCOES_QUE_ATENDEM.includes(funcao.codigo)
  exigirDemandasNoEscopo(db, alvo, novos, desatribuira)

  const funcaoAnterior = alvo.id_funcao_operacional
  const escopoAnterior = escopoDe(db, alvo.id_usuario)

  // Mudança de função: efeito sobre as Demandas (regra existente, sem duplicação).
  const desatribuidas =
    anterior !== funcao.codigo
      ? desatribuirPorMudancaDeFuncao(ctx, alvo.id_usuario, {
          funcao_anterior: anterior,
          funcao_nova: funcao.codigo,
        })
      : []

  // Vínculos: encerra os incompatíveis e cria os que faltam (histórico preservado).
  const manter = (vinculos, campo, desejados) => {
    encerrarVinculos(
      vinculos.filter((v) => !desejados.includes(v[campo])),
      agora,
    )
    return desejados.filter((id) => !vinculos.some((v) => v[campo] === id))
  }
  const novasEquipes = manter(
    vigentesDo(db.equipeAtendentes, alvo.id_usuario),
    'id_equipe',
    novos.equipe == null ? [] : [novos.equipe],
  )
  const novasSupervisoes = manter(
    vigentesDo(db.equipeSupervisores, alvo.id_usuario),
    'id_equipe',
    novos.equipes,
  )
  const novosDepartamentos = manter(
    vigentesDo(db.departamentoSupervisores, alvo.id_usuario),
    'id_departamento',
    novos.departamentos,
  )
  const vinculo = (extra) => ({
    id_usuario: alvo.id_usuario,
    data_inicio_vinculo: agora,
    data_fim_vinculo: null,
    ...extra,
  })
  for (const id_equipe of novasEquipes) insert(db, 'equipeAtendentes', vinculo({ id_equipe }))
  for (const id_equipe of novasSupervisoes) insert(db, 'equipeSupervisores', vinculo({ id_equipe }))
  for (const id_departamento of novosDepartamentos) {
    insert(db, 'departamentoSupervisores', vinculo({ id_departamento }))
  }

  alvo.id_funcao_operacional = funcao.id_funcao_operacional

  const escopoNovo = escopoDe(db, alvo.id_usuario)
  const mudouFuncao = funcaoAnterior !== alvo.id_funcao_operacional
  const mudouEscopo = escopoAnterior.join('|') !== escopoNovo.join('|')
  if (mudouFuncao || mudouEscopo) {
    registrarEvento(db, {
      tipo: 'ALOCACAO_ALTERADA',
      idUsuario: usuario.id_usuario,
      agora,
      descricao: `Alocação de ${alvo.nome_completo} alterada`,
      entidade: entidadeUsuario(alvo),
      metadados: {
        valoresAnteriores: {
          'Função operacional': mudouFuncao ? nomeFuncao(db, funcaoAnterior) : null,
          Vínculos: mudouEscopo ? escopoAnterior.join(', ') || 'Nenhum' : null,
        },
        valoresNovos: {
          'Função operacional': mudouFuncao ? nomeFuncao(db, alvo.id_funcao_operacional) : null,
          Vínculos: mudouEscopo ? escopoNovo.join(', ') || 'Nenhum' : null,
        },
        origemOperacao: ORIGEM_ALOCACAO,
        efeitosDecorrentes: desatribuidas.map(
          (d) => `${codigoDemanda(d.numero_demanda)} desatribuída pela mudança de função`,
        ),
      },
    })
  }
  return { usuario: alvo, desatribuidas }
}
