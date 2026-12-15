import { PATHS } from '@/app/paths'

/*
 * Regras de exibição da Administração (RN §8, §9, §10.2 e §14), sem componentes.
 * As regras de negócio (proteção, dependências, nomes únicos) ficam na API
 * (mocks/domain/usuarios.js e mocks/domain/administracao.js).
 */

/** As duas frentes da Administração e suas páginas (Sitemap v1.1, 2ª etapa). */
export const FRENTES = [
  {
    id: 'estrutura',
    label: 'Estrutura Organizacional e Contas',
    icone: 'corporate_fare',
    descricao: 'Quem acessa o Lufus e como a operação está organizada.',
    paginas: [
      { to: PATHS.administracaoUsuarios, label: 'Usuários', icone: 'group' },
      { to: PATHS.administracaoDepartamentos, label: 'Departamentos', icone: 'apartment' },
      { to: PATHS.administracaoEquipes, label: 'Equipes', icone: 'groups' },
    ],
  },
  {
    id: 'configuracoes',
    label: 'Configurações Administrativas',
    icone: 'settings',
    descricao: 'O que cada perfil pode fazer, os status e a trilha de registros.',
    paginas: [
      { to: PATHS.administracaoPerfis, label: 'Perfis de Acesso', icone: 'shield_person' },
      { to: PATHS.administracaoStatus, label: 'Status de Atendimento', icone: 'rule' },
      { to: PATHS.administracaoAuditoria, label: 'Auditoria e Registros', icone: 'receipt_long' },
    ],
  },
]

/** Perfil de acesso e função operacional são conceitos distintos (RN §8.1). */
export const nomesDosPerfis = (usuario) => usuario.perfis.map((p) => p.nome).join(', ') || '—'
export const nomeDaFuncao = (usuario) => usuario.funcao?.nome ?? 'Não alocado'

export const contaAtiva = (usuario) => usuario.ativo

/** Filtro de situação das contas. */
export const SITUACOES = [
  { value: 'todos', label: 'Todos' },
  { value: 'ativos', label: 'Ativos' },
  { value: 'inativos', label: 'Inativos' },
]

export function filtrarSituacao(usuarios, situacao) {
  if (situacao === 'ativos') return usuarios.filter(contaAtiva)
  if (situacao === 'inativos') return usuarios.filter((u) => !u.ativo)
  return usuarios
}

/**
 * Prévia do nome de usuário (nomeSobrenomeNNN). O número é definido pela API
 * ao criar a conta, por isso aparece como NNN. Nulo enquanto faltar o sobrenome.
 */
export function previaUsername(nomeCompleto) {
  const partes = nomeCompleto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^A-Za-z\s]/g, ' ')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
  if (partes.length < 2) return null
  const ultimo = partes.at(-1)
  return `${partes[0]}${ultimo.charAt(0).toUpperCase()}${ultimo.slice(1)}NNN`
}

/**
 * Usuários vinculados às Equipes informadas e ao Departamento, sem repetição,
 * com o papel no vínculo: supervisão (Departamento ou Equipe) ou membro.
 */
export function usuariosVinculados(equipes, supervisoresDoDepartamento = []) {
  const vinculos = new Map()
  const incluir = (usuario, papel) => {
    if (!vinculos.has(usuario.id_usuario)) vinculos.set(usuario.id_usuario, { ...usuario, papel })
  }
  supervisoresDoDepartamento.forEach((u) => incluir(u, 'Supervisor de departamento'))
  for (const equipe of equipes) {
    equipe.supervisores.forEach((u) => incluir(u, 'Supervisor'))
    equipe.membros.forEach((u) => incluir(u, 'Membro'))
  }
  return [...vinculos.values()]
}

/** Papel do membro na Equipe, pela função operacional da conta. */
export const papelNaEquipe = (usuarios, idUsuario, padrao) =>
  usuarios.find((u) => u.id_usuario === idUsuario)?.funcao?.nome ?? padrao

/** Origem do status de Demanda: rótulo e tom da etiqueta. */
export const ORIGEM_STATUS = {
  nativo: { rotulo: 'Nativo', tone: 'primary', icon: 'lock' },
  automatico: { rotulo: 'Automático', tone: 'neutral', icon: 'lock' },
  personalizado: { rotulo: 'Personalizado', tone: 'info' },
}

/** Abas da Auditoria: cada uma reúne um conjunto de módulos da PA-14.1. */
export const ABAS_AUDITORIA = [
  { valor: 'acessos', icone: 'login', rotulo: 'Registros de Acesso', modulos: [] },
  {
    valor: 'alteracoes',
    icone: 'history',
    rotulo: 'Histórico de Alterações',
    descricao: 'Contas, perfis, estrutura, alocação e parâmetros do sistema.',
    modulos: [
      'usuarios',
      'perfis-acesso',
      'estrutura-organizacional',
      'alocacao',
      'catalogo-parametros',
      'configuracoes-sla',
    ],
  },
  {
    valor: 'operacional',
    icone: 'receipt_long',
    rotulo: 'Auditoria Operacional',
    descricao: 'Andamento de Tickets, Demandas e Serviços realizados.',
    modulos: ['tickets', 'demandas', 'servicos-realizados'],
  },
]
