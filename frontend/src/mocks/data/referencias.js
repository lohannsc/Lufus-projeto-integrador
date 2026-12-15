import { permissoesIniciais } from './permissoes'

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

// Protegidos: Administrador, Gerente (Gerência) e Atendente de Triagem (Central).
export const perfisAcesso = [
  {
    id_perfil_acesso: 1,
    codigo: 'administrador',
    nome: 'Administrador',
    descricao: 'Gestão de contas, estrutura organizacional, perfis, status e auditoria.',
    protegido: true,
    ativo: true,
    permissoes: permissoesIniciais.administrador,
  },
  {
    id_perfil_acesso: 2,
    codigo: 'gerente',
    nome: 'Gerente',
    descricao: 'Visão global, relatórios, alocação operacional e configurações de SLA e catálogo.',
    protegido: true,
    ativo: true,
    permissoes: permissoesIniciais.gerente,
  },
  {
    id_perfil_acesso: 3,
    codigo: 'supervisor',
    nome: 'Supervisor',
    descricao: 'Gestão da própria equipe, alocação de demandas e execução sem limite simultâneo.',
    protegido: false,
    ativo: true,
    permissoes: permissoesIniciais.supervisor,
  },
  {
    id_perfil_acesso: 4,
    codigo: 'tecnico',
    nome: 'Atendente Técnico',
    descricao: 'Atendimento das Demandas encaminhadas à Equipe.',
    protegido: false,
    ativo: true,
    permissoes: permissoesIniciais.tecnico,
  },
  {
    id_perfil_acesso: 5,
    codigo: 'triagem',
    nome: 'Atendente de Triagem',
    descricao: 'Triagem e acompanhamento de Tickets e validação de Demandas.',
    protegido: true,
    ativo: true,
    permissoes: permissoesIniciais.triagem,
  },
]

/** RN §8.2. A ausência de função caracteriza o usuário Não alocado (RN §8.1; M-16). */
export const funcoesOperacionais = [
  { id_funcao_operacional: 1, codigo: 'administrador', nome: 'Administrador', ativo: true },
  { id_funcao_operacional: 2, codigo: 'gerente', nome: 'Gerente', ativo: true },
  { id_funcao_operacional: 3, codigo: 'supervisor', nome: 'Supervisor', ativo: true },
  { id_funcao_operacional: 4, codigo: 'tecnico', nome: 'Atendente Técnico', ativo: true },
  { id_funcao_operacional: 5, codigo: 'triagem', nome: 'Atendente de Triagem', ativo: true },
]

/**
 * Status oficiais do Ticket (Documento Mestre §7.2). A ausência de status
 * (NULL) é exibida como 'Sem status' e não é um registro desta tabela (§7.3).
 */
const st = (id_status_ticket, codigo, nome, finalizador = false) => ({
  id_status_ticket,
  codigo,
  nome,
  finalizador,
  ativo: true,
})
export const statusTicket = [
  st(1, 'na-fila', 'Na fila'),
  st(2, 'em-triagem', 'Em triagem'),
  st(3, 'demandas-geradas', 'Demandas geradas'),
  st(4, 'distribuido', 'Distribuído'),
  st(5, 'em-andamento', 'Em andamento'),
  st(6, 'em-validacao', 'Em validação'),
  st(7, 'encerrado', 'Encerrado', true),
  st(8, 'cancelado', 'Cancelado', true),
]

/**
 * Status da Demanda (Especificação §6.2 e RN §4.4). `origem`:
 * - nativo: os 6 status do ciclo obrigatório;
 * - automatico: Cancelado (desistência validada pela Central; DM §7.6 e §8.2) e
 *   Vencida (SLA expirado, fila Vencida da Central; 08/12/2026), aplicados pelo sistema;
 * - personalizado: criados na Administração (nunca na carga inicial).
 * Nativos e automáticos são protegidos (domain/administracao.js).
 */
const sd = (
  id_status_demanda,
  codigo,
  nome,
  descricao,
  origem = 'nativo',
  finalizador = false,
) => ({
  id_status_demanda,
  codigo,
  nome,
  descricao,
  origem,
  finalizador,
  ativo: true,
})
export const statusDemanda = [
  sd(1, 'pendente', 'Pendente', 'Aguarda um atendente na fila da equipe.'),
  sd(2, 'em-atendimento', 'Em atendimento', 'Assumida por um atendente e em execução.'),
  sd(3, 'aguardando-validacao', 'Aguardando validação', 'Execução concluída; aguarda a Central.'),
  sd(4, 'em-revisao', 'Em revisão', 'Devolvida pela Central para correção.'),
  sd(
    5,
    'pendente-em-atendimento',
    'Pendente em atendimento',
    'Atendimento já iniciado que voltou à fila da equipe.',
  ),
  sd(6, 'encerrada', 'Encerrada', 'Resolução validada pela Central.', 'nativo', true),
  sd(7, 'cancelado', 'Cancelado', 'Cancelamento confirmado pela Central.', 'automatico', true),
  sd(8, 'vencida', 'Vencida', 'Prazo de SLA encerrado; fica na Fila Vencida.', 'automatico'),
]

/** RN §6. `nivel` cresce com a urgência (campo equivalente do banco). */
export const prioridades = [
  { id_prioridade: 1, codigo: 'baixa', nome: 'Baixa', nivel: 1, ativo: true },
  { id_prioridade: 2, codigo: 'media', nome: 'Média', nivel: 2, ativo: true },
  { id_prioridade: 3, codigo: 'alta', nome: 'Alta', nivel: 3, ativo: true },
  { id_prioridade: 4, codigo: 'critica', nome: 'Crítica', nivel: 4, ativo: true },
]
