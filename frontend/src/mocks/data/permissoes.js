/*
 * Catálogo de permissões por módulo do menu (Sitemap v1.1, 2ª etapa) e
 * conjunto inicial de cada perfil, conforme a atuação já implementada.
 *
 * Alcance: registro administrativo (matriz da tela Perfis de Acesso). O acesso
 * às áreas e às operações continua decidido pela função operacional e pelos
 * perfis do sistema (app/access.js e mocks/domain/*); a matriz ainda não o altera.
 *
 * `exclusivo`: módulo reservado a um único perfil do sistema.
 */

const p = (codigo, nome) => ({ codigo, nome })

export const modulosPermissoes = [
  {
    codigo: 'visao-geral',
    nome: 'Visão Geral',
    permissoes: [
      p('VIS_GERAL_VIEW', 'Acessar a Visão Geral'),
      p('VIS_DESEMPENHO_VIEW', 'Ver o próprio desempenho'),
      p('VIS_EQUIPES_VIEW', 'Ver indicadores das equipes do escopo'),
    ],
  },
  {
    codigo: 'triagem',
    nome: 'Triagem',
    permissoes: [
      p('TRI_FILA_VIEW', 'Visualizar a fila de Tickets'),
      p('TRI_TICKET_ASSUME', 'Assumir Ticket'),
      p('TRI_DEMANDA_CREATE', 'Criar e encaminhar Demandas'),
      p('TRI_DEMANDA_VALIDATE', 'Validar Demandas ou solicitar revisão'),
      p('TRI_VENCIDA_MANAGE', 'Tratar a Fila Vencida'),
      p('TRI_TICKET_CLOSE', 'Encerrar e cancelar Tickets'),
    ],
  },
  {
    codigo: 'atendimento',
    nome: 'Atendimento',
    permissoes: [
      p('ATE_FILA_VIEW', 'Visualizar Minha Fila e Atendimento em equipe'),
      p('ATE_DEMANDA_ASSUME', 'Assumir Demanda'),
      p('ATE_SERVICO_CREATE', 'Registrar Serviços realizados'),
      p('ATE_VALIDACAO_SEND', 'Enviar Demanda para validação'),
      p('ATE_DEMANDA_REASSIGN', 'Redistribuir Demandas entre integrantes'),
    ],
  },
  {
    codigo: 'consulta',
    nome: 'Consulta',
    permissoes: [
      p('CON_TICKETS_VIEW', 'Consultar Tickets'),
      p('CON_DEMANDAS_VIEW', 'Consultar Demandas'),
      p('CON_ESTRUTURA_VIEW', 'Consultar Departamentos e Equipes'),
    ],
  },
  {
    codigo: 'gerenciamento',
    nome: 'Gerenciamento',
    permissoes: [
      p('GER_AREA_VIEW', 'Consultar as páginas do Gerenciamento'),
      p('GER_ALOCACAO_MANAGE', 'Alocar usuários'),
      p('GER_SLA_MANAGE', 'Configurar SLA e Calendário Operacional'),
      p('GER_LIMITE_MANAGE', 'Definir o Limite de Demandas das equipes'),
      p('GER_RELATORIOS_VIEW', 'Visualizar Relatórios operacionais'),
    ],
  },
  {
    codigo: 'administracao',
    nome: 'Administração',
    exclusivo: 'administrador',
    permissoes: [
      p('ADM_USUARIOS_MANAGE', 'Gerenciar contas de usuário'),
      p('ADM_ESTRUTURA_MANAGE', 'Gerenciar Departamentos e Equipes'),
      p('ADM_PERFIS_MANAGE', 'Gerenciar Perfis de Acesso e permissões'),
      p('ADM_STATUS_MANAGE', 'Gerenciar Status de Demanda'),
      p('ADM_AUDITORIA_VIEW', 'Consultar Auditoria e Registros'),
    ],
  },
]

const CONSULTA = ['CON_TICKETS_VIEW', 'CON_DEMANDAS_VIEW', 'CON_ESTRUTURA_VIEW']

export const permissoesIniciais = {
  administrador: [
    'VIS_GERAL_VIEW',
    ...CONSULTA,
    'GER_AREA_VIEW',
    'ADM_USUARIOS_MANAGE',
    'ADM_ESTRUTURA_MANAGE',
    'ADM_PERFIS_MANAGE',
    'ADM_STATUS_MANAGE',
    'ADM_AUDITORIA_VIEW',
  ],
  gerente: [
    'VIS_GERAL_VIEW',
    'VIS_EQUIPES_VIEW',
    'TRI_FILA_VIEW',
    'TRI_DEMANDA_CREATE',
    'TRI_TICKET_CLOSE',
    'ATE_FILA_VIEW',
    ...CONSULTA,
    'GER_AREA_VIEW',
    'GER_ALOCACAO_MANAGE',
    'GER_SLA_MANAGE',
    'GER_LIMITE_MANAGE',
    'GER_RELATORIOS_VIEW',
  ],
  supervisor: [
    'VIS_GERAL_VIEW',
    'VIS_DESEMPENHO_VIEW',
    'VIS_EQUIPES_VIEW',
    'ATE_FILA_VIEW',
    'ATE_DEMANDA_ASSUME',
    'ATE_SERVICO_CREATE',
    'ATE_VALIDACAO_SEND',
    'ATE_DEMANDA_REASSIGN',
    ...CONSULTA,
    'GER_AREA_VIEW',
    'GER_RELATORIOS_VIEW',
  ],
  tecnico: [
    'VIS_GERAL_VIEW',
    'VIS_DESEMPENHO_VIEW',
    'ATE_FILA_VIEW',
    'ATE_DEMANDA_ASSUME',
    'ATE_SERVICO_CREATE',
    'ATE_VALIDACAO_SEND',
    ...CONSULTA,
  ],
  triagem: [
    'VIS_GERAL_VIEW',
    'VIS_DESEMPENHO_VIEW',
    'TRI_FILA_VIEW',
    'TRI_TICKET_ASSUME',
    'TRI_DEMANDA_CREATE',
    'TRI_DEMANDA_VALIDATE',
    'TRI_VENCIDA_MANAGE',
    'TRI_TICKET_CLOSE',
    ...CONSULTA,
  ],
}
