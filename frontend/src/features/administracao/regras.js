import { PATHS } from '@/app/paths'

/*
 * Regras de exibição da Administração (RN §8, §9, §10.2 e §14), sem componentes.
 * As regras de negócio (proteção, dependências, nomes únicos) ficam na API
 * (mocks/domain/usuarios.js e mocks/domain/administracao.js).
 */

/** As duas frentes da Administração e as páginas do Menu rápido de cada uma. */
export const FRENTES = [
  {
    id: 'operacao',
    label: 'Operação',
    icone: 'corporate_fare',
    paginas: [
      {
        to: PATHS.administracaoUsuarios,
        titulo: 'Usuários',
        detalhe: 'Contas e perfis de acesso',
        icon: 'manage_accounts',
        tone: 'success',
      },
      {
        to: PATHS.administracaoDepartamentos,
        titulo: 'Departamentos',
        detalhe: 'Estrutura da operação',
        icon: 'corporate_fare',
        tone: 'turquoise',
      },
      {
        to: PATHS.administracaoEquipes,
        titulo: 'Equipes',
        detalhe: 'Equipes por departamento',
        icon: 'groups',
        tone: 'violet',
      },
    ],
  },
  {
    id: 'sistema',
    label: 'Sistema',
    icone: 'settings',
    paginas: [
      {
        to: PATHS.administracaoPerfis,
        titulo: 'Perfis de Acesso',
        detalhe: 'Permissões por módulo',
        icon: 'admin_panel_settings',
        tone: 'amber',
      },
      {
        to: PATHS.administracaoStatus,
        titulo: 'Status de Atendimento',
        detalhe: 'Ciclo de vida de Tickets e Demandas',
        icon: 'rule',
        tone: 'info',
      },
      {
        to: PATHS.administracaoAuditoria,
        titulo: 'Auditoria e Registros',
        detalhe: 'Trilha de registros do sistema',
        icon: 'history',
        tone: 'neutral',
      },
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
