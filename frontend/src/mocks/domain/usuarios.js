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
import { desatribuirPorMudancaDeFuncao, FUNCOES_QUE_ATENDEM } from './demandas'
import { codigoDemanda } from './views'

/*
 * Administração de usuários (IS-11; Documento Mestre, "Atualização de escopo —
 * 08/12/2026"; RN §8.3 e §8.5) e Alocação pelo Gerente (IS-12; Documento
 * Mestre §5.3 e §5.4; RN §5.5, §8.6 e §9.1).
 *
 * Administração (perfil Administrador):
 * - Cadastro com nome e e-mail (D-15). O perfil de acesso não é definido aqui:
 *   quem o define no cadastro segue pendente (RN P-01; M-16/M-17). A conta
 *   começa Não alocada e "Sem perfil de acesso" (Documento Mestre §5.1).
 * - Nome de usuário gerado no padrão nomeSobrenomeNNN, com numeração global
 *   sequencial; números de contas inativas ficam reservados (nunca reutilizados).
 * - Edição básica: nome completo e e-mail. O nome de usuário não muda.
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
 * - Compatibilidade com o perfil de acesso: reutiliza a única relação
 *   existente entre perfis e funções — o mesmo código (administrador, gerente,
 *   supervisor, tecnico, triagem), como em todo o seed. Com perfil definido, a
 *   função precisa corresponder a um dos perfis da conta; sem perfil (conta
 *   nova, P-01 pendente), qualquer função atribuível é aceita.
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

// Administração de usuários (IS-11) ------------------------------------------

export function criarUsuario({ db, usuario, agora }, dados = {}) {
  exigirAdministrador(db, usuario)
  const nome = validarNome(dados.nome_completo)
  const email = validarEmail(db, dados.email)
  return insert(db, 'usuarios', {
    id_operacao: db.operacao.id_operacao,
    nome_completo: nome,
    username: gerarUsername(db, nome),
    email,
    avatar: null,
    // Perfil definido em etapa própria (RN P-01 pendente): Sem perfil de acesso.
    ids_perfil_acesso: [],
    // Começa Não alocado: a função é definida pelo Gerente na Alocação.
    id_funcao_operacional: null,
    ativo: true,
    alteracao_senha_obrigatoria: true,
    data_criacao: agora,
  })
}

export function editarUsuario({ db, usuario }, idUsuario, dados = {}) {
  exigirAdministrador(db, usuario)
  const alvo = requireById(db, 'usuarios', idUsuario, 'Usuário')
  alvo.nome_completo = validarNome(dados.nome_completo)
  alvo.email = validarEmail(db, dados.email, alvo.id_usuario)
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
  alvo.ativo = false
  encerrarVinculos(
    [
      ...vigentesDo(db.equipeAtendentes, alvo.id_usuario),
      ...vigentesDo(db.equipeSupervisores, alvo.id_usuario),
      ...vigentesDo(db.departamentoSupervisores, alvo.id_usuario),
    ],
    agora,
  )
  return alvo
}

export function reativarUsuario({ db, usuario }, idUsuario) {
  exigirAdministrador(db, usuario)
  const alvo = requireById(db, 'usuarios', idUsuario, 'Usuário')
  if (alvo.ativo) throw conflict('CONTA_ATIVA', 'A conta já está ativa.')
  alvo.ativo = true
  // Volta sem função e sem vínculos (os anteriores não são restaurados).
  alvo.id_funcao_operacional = null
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

/** Função atribuível e compatível com o perfil de acesso da conta (se houver). */
function exigirFuncaoAtribuivel(db, alvo, funcao) {
  if (!funcao || !funcao.ativo) throw invalid('Selecione uma função operacional válida.')
  if (!FUNCOES_ATRIBUIVEIS.includes(funcao.codigo)) {
    throw conflict(
      'FUNCAO_NAO_ATRIBUIVEL',
      'Gerente e Administrador não são atribuídos pela Alocação. Selecione Atendente Técnico, Atendente de Triagem ou Supervisor.',
    )
  }
  const perfis = perfisDo(db, alvo)
  if (perfis.length && !perfis.some((perfil) => perfil.codigo === funcao.codigo)) {
    throw conflict(
      'PERFIL_INCOMPATIVEL',
      `A função ${funcao.nome} não corresponde ao perfil de acesso de ${alvo.nome_completo} (${perfis
        .map((perfil) => perfil.nome)
        .join(', ')}).`,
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
  const funcao = byCodigo(db.funcoesOperacionais, dados.funcao)
  exigirFuncaoAtribuivel(db, alvo, funcao)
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
  return { usuario: alvo, desatribuidas }
}
