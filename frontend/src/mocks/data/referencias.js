/*
 * Tabelas de referência: perfis de acesso, funções operacionais, status e
 * prioridades.
 *
 * - Status: nomes funcionais da Especificação §6.2 e RN §3.5/§4.4. Os status
 *   antigos do banco (Aberto, Em triagem…) não são usados (M-01, M-02).
 * - Prioridades: Baixa, Média, Alta e Crítica (RN §6; M-04).
 * - `codigo` é um identificador estável usado pelo frontend; o banco atual
 *   identifica esses registros apenas pelo nome (M-25).
 */

export const perfisAcesso = [
  {
    id_perfil_acesso: 1,
    codigo: 'administrador',
    nome: 'Administrador',
    descricao: 'Gestão de contas, estrutura organizacional, perfis, status e auditoria.',
    protegido: true,
    ativo: true,
  },
  {
    id_perfil_acesso: 2,
    codigo: 'gerente',
    nome: 'Gerente',
    descricao: 'Visão global, relatórios, alocação operacional e configurações de SLA e catálogo.',
    protegido: true,
    ativo: true,
  },
  {
    id_perfil_acesso: 3,
    codigo: 'supervisor',
    nome: 'Supervisor',
    descricao: 'Gestão da própria equipe, alocação de demandas e execução sem limite simultâneo.',
    protegido: false,
    ativo: true,
  },
  {
    id_perfil_acesso: 4,
    codigo: 'tecnico',
    nome: 'Atendente Técnico',
    descricao: 'Atendimento das Demandas encaminhadas à Equipe.',
    protegido: false,
    ativo: true,
  },
  {
    id_perfil_acesso: 5,
    codigo: 'triagem',
    nome: 'Atendente de Triagem',
    descricao: 'Triagem e acompanhamento de Tickets e validação de Demandas.',
    protegido: false,
    ativo: true,
  },
]

/** RN §8.2. A ausência de função caracteriza o usuário Não Atribuído (RN §8.1). */
export const funcoesOperacionais = [
  { id_funcao_operacional: 1, codigo: 'administrador', nome: 'Administrador', ativo: true },
  { id_funcao_operacional: 2, codigo: 'gerente', nome: 'Gerente', ativo: true },
  { id_funcao_operacional: 3, codigo: 'supervisor', nome: 'Supervisor', ativo: true },
  { id_funcao_operacional: 4, codigo: 'tecnico', nome: 'Atendente Técnico', ativo: true },
  { id_funcao_operacional: 5, codigo: 'triagem', nome: 'Atendente de Triagem', ativo: true },
]

/** Especificação §6.2. */
export const statusTicket = [
  {
    id_status_ticket: 1,
    codigo: 'em-analise',
    nome: 'Em análise',
    finalizador: false,
    ativo: true,
  },
  { id_status_ticket: 2, codigo: 'analisado', nome: 'Analisado', finalizador: false, ativo: true },
  {
    id_status_ticket: 3,
    codigo: 'em-acompanhamento',
    nome: 'Em acompanhamento',
    finalizador: false,
    ativo: true,
  },
  { id_status_ticket: 4, codigo: 'encerrado', nome: 'Encerrado', finalizador: true, ativo: true },
  { id_status_ticket: 5, codigo: 'cancelado', nome: 'Cancelado', finalizador: true, ativo: true },
]

/** Especificação §6.2 e RN §4.4. */
export const statusDemanda = [
  { id_status_demanda: 1, codigo: 'pendente', nome: 'Pendente', finalizador: false, ativo: true },
  {
    id_status_demanda: 2,
    codigo: 'em-atendimento',
    nome: 'Em atendimento',
    finalizador: false,
    ativo: true,
  },
  {
    id_status_demanda: 3,
    codigo: 'aguardando-validacao',
    nome: 'Aguardando validação',
    finalizador: false,
    ativo: true,
  },
  {
    id_status_demanda: 4,
    codigo: 'em-revisao',
    nome: 'Em revisão',
    finalizador: false,
    ativo: true,
  },
  {
    id_status_demanda: 5,
    codigo: 'pendente-em-atendimento',
    nome: 'Pendente em atendimento',
    finalizador: false,
    ativo: true,
  },
  { id_status_demanda: 6, codigo: 'encerrada', nome: 'Encerrada', finalizador: true, ativo: true },
]

/** RN §6. `nivel` cresce com a urgência (campo equivalente do banco). */
export const prioridades = [
  { id_prioridade: 1, codigo: 'baixa', nome: 'Baixa', nivel: 1, ativo: true },
  { id_prioridade: 2, codigo: 'media', nome: 'Média', nivel: 2, ativo: true },
  { id_prioridade: 3, codigo: 'alta', nome: 'Alta', nivel: 3, ativo: true },
  { id_prioridade: 4, codigo: 'critica', nome: 'Crítica', nivel: 4, ativo: true },
]
