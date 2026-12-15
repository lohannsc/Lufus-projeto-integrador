/*
 * Conteúdo da Ajuda (PA-11.1): orientações por perfil, resumo do fluxo
 * operacional e perguntas frequentes. Texto estático, alinhado às regras
 * aprovadas; nenhuma ação é executada a partir da Ajuda.
 */

/**
 * Orientações por perfil. `codigo` corresponde à função operacional da
 * sessão (ou ao perfil Administrador); "padrao" é a conta sem função.
 */
export const ORIENTACOES_POR_PERFIL = [
  {
    codigo: 'padrao',
    icone: 'person_off',
    nome: 'Padrão / Não alocado',
    resumo:
      'Conta recém-cadastrada ou sem função operacional. Solicitantes externos não acessam a plataforma: são atendidos por e-mail, pelo fluxo de Tickets.',
    recursos: [
      'Visão Geral, Wiki, Ajuda, Meu Perfil e Alterar senha.',
      'As áreas operacionais ficam disponíveis depois que o Gerente definir a sua função na Alocação.',
      'Perfis de acesso (como Administrador ou Gerente) são liberados pelo Administrador.',
    ],
  },
  {
    codigo: 'tecnico',
    icone: 'engineering',
    nome: 'Atendente Técnico',
    resumo: 'Atende as Demandas encaminhadas à fila da sua Equipe.',
    recursos: [
      'Minha Fila e Fila da Equipe: assuma Demandas disponíveis, respeitando o limite simultâneo da Equipe.',
      'Nos Detalhes da Demanda, registre os Serviços Realizados e os assentamentos do atendimento.',
      'Conclua enviando a Demanda para validação, ou solicite o cancelamento com justificativa.',
      'Transfira a Demanda para uma equipe técnica de outro Departamento quando ela não for da sua área.',
    ],
  },
  {
    codigo: 'triagem',
    icone: 'inbox',
    nome: 'Central de Triagem',
    resumo: 'Recebe os Tickets, cria as Demandas, valida os atendimentos e encerra os Tickets.',
    recursos: [
      'Assuma o Ticket que está Na fila para iniciar a triagem.',
      'Crie as Demandas do Ticket: encaminhe à Equipe na criação ou crie sem encaminhar e encaminhe depois.',
      'Valide as Demandas concluídas: aprove ou solicite revisão com parecer.',
      'Trate a fila Vencida: reencaminhe, encaminhe a um atendente ou cancele com justificativa.',
      'Encerre o Ticket quando todas as Demandas estiverem finalizadas; cancele-o apenas enquanto nenhuma Demanda tiver sido encaminhada.',
    ],
  },
  {
    codigo: 'supervisor',
    icone: 'supervisor_account',
    nome: 'Supervisor',
    resumo: 'Acompanha as filas e o atendimento das Equipes do seu escopo.',
    recursos: [
      'Consulte as filas e as Demandas das Equipes que você supervisiona.',
      'Retire a Demanda de um atendente e devolva-a à fila, ou assuma-a sem o limite simultâneo.',
      'Redistribua a Demanda para um atendente ou envie-a para a fila de outra Equipe do seu escopo.',
    ],
  },
  {
    codigo: 'gerente',
    icone: 'work',
    nome: 'Gerente',
    resumo: 'Acompanha toda a operação e define a alocação e as configurações gerenciais.',
    recursos: [
      'Gerenciamento: consulta de Tickets, Departamentos e Equipes e Relatórios.',
      'Alocação: define a função operacional e os vínculos das contas (contas com perfil Administrador ou Gerente não são alteradas por ela).',
      'Configurações de SLA e Limite de Demandas por Equipe.',
      'Encerra e cancela Tickets, nas mesmas condições da Central de Triagem.',
    ],
  },
  {
    codigo: 'administrador',
    icone: 'admin_panel_settings',
    nome: 'Administrador',
    resumo: 'Administra as contas de acesso e consulta a trilha de auditoria.',
    recursos: [
      'Usuários: cadastro, edição, perfis de acesso (nenhum, um ou vários), inativação e reativação.',
      'Consulta da estrutura organizacional, dos perfis e dos status de atendimento.',
      'Auditoria Geral: eventos de todos os módulos, com filtros e detalhes (acesso exclusivo).',
    ],
  },
]

/** Perfil exibido inicialmente: o papel do usuário (app/access.js) ou, sem papel, Padrão. */
export const perfilInicial = (user) =>
  ORIENTACOES_POR_PERFIL.some((p) => p.codigo === user?.visao) ? user.visao : 'padrao'

/** Resumo do fluxo operacional: Ticket → Triagem → Demanda → Validação → Encerramento. */
export const ETAPAS_FLUXO = [
  {
    nome: 'Ticket',
    descricao:
      'O e-mail enviado ao endereço de atendimento gera um Ticket, que entra Na fila da Central.',
  },
  {
    nome: 'Triagem',
    descricao:
      'A Central assume o Ticket (Em triagem), analisa a solicitação e define as Demandas necessárias.',
  },
  {
    nome: 'Demanda',
    descricao:
      'Cada Demanda é encaminhada à fila de uma Equipe técnica, onde um atendente a assume e executa o serviço.',
  },
  {
    nome: 'Validação',
    descricao:
      'A Demanda concluída volta à Central, que valida o atendimento ou solicita revisão ao atendente.',
  },
  {
    nome: 'Encerramento',
    descricao:
      'Com todas as Demandas finalizadas, a Central ou o Gerente encerra o Ticket e o solicitante recebe a resposta por e-mail.',
  },
]

/** Perguntas frequentes. */
export const PERGUNTAS_FREQUENTES = [
  {
    id: 'nao-alocado',
    pergunta: 'Acabei de receber acesso e apareço como "Não alocado". O que devo fazer?',
    resposta:
      'Sua conta ainda não tem função operacional. Para receber a função e a Equipe, solicite a alocação ao Gerente. Para receber um perfil de acesso (por exemplo, Administrador ou Gerente), solicite a liberação ao Administrador. Se não souber a quem recorrer, escreva para o e-mail institucional do suporte informando seu nome de usuário e o que você precisa.',
  },
  {
    id: 'perfil-funcao',
    pergunta: 'Qual a diferença entre perfil de acesso e função operacional?',
    resposta:
      'O perfil de acesso define permissões e é atribuído pelo Administrador (uma conta pode ter nenhum, um ou vários). A função operacional define o seu papel no atendimento (Atendente Técnico, Atendente de Triagem ou Supervisor) e é definida pelo Gerente na Alocação. Uma conta tem no máximo uma função.',
  },
  {
    id: 'abrir-ticket',
    pergunta: 'Como é aberto um Ticket?',
    resposta:
      'Somente por e-mail enviado ao endereço de atendimento. Não há abertura de Ticket por formulário ou por esta página.',
  },
  {
    id: 'assumir',
    pergunta: 'Por que não consigo assumir uma Demanda?',
    resposta:
      'O Atendente Técnico só assume Demandas da fila das suas Equipes e até o limite simultâneo definido para a Equipe. Demandas ainda não encaminhadas pela Central não aparecem nas filas.',
  },
  {
    id: 'vencida',
    pergunta: 'O que significa uma Demanda "Vencida"?',
    resposta:
      'O prazo de SLA da Demanda terminou. Ela passa para a fila Vencida da Central, que decide entre reencaminhar, encaminhar a um atendente ou cancelar.',
  },
]
