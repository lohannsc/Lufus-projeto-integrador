/*
 * Caminhos da aplicação, conforme a matriz de rastreabilidade da Etapa 0.
 * Use estas constantes em vez de escrever URLs nos componentes.
 */
export const PATHS = {
  // Públicas / sistema (telas 1 a 7)
  login: '/login',
  recuperarSenha: '/recuperar-senha',
  redefinirSenha: '/redefinir-senha/:token',
  primeiroAcesso: '/primeiro-acesso/:token',
  acessoNegado: '/acesso-negado',
  sessaoExpirada: '/sessao-expirada',

  // Áreas do menu principal
  visaoGeral: '/',
  triagem: '/triagem',
  triagemMinhaFila: '/triagem/minha-fila',
  triagemValidacao: '/triagem/validacao',
  triagemVencida: '/triagem/vencida',
  triagemFinalizacao: '/triagem/finalizacao',
  triagemTicket: '/triagem/tickets/:idTicket',
  demandas: '/demandas',
  demandasEquipe: '/demandas/equipe',
  demanda: '/demandas/:idDemanda',
  // Consulta unificada (Sitemap v1.1): abas Tickets, Demandas, Departamentos e Equipes.
  consulta: '/consulta',
  consultaTicket: '/consulta/tickets/:idTicket',
  consultaTickets: '/consulta?aba=tickets',
  consultaDemandas: '/consulta?aba=demandas',
  consultaDepartamentos: '/consulta?aba=departamentos',
  consultaEquipes: '/consulta?aba=equipes',
  // Gerenciamento (Sitemap v1.1): Estrutura e Alocação, Configurações Gerenciais e Relatórios.
  gerenciamento: '/gerenciamento',
  gerenciamentoAlocacoes: '/gerenciamento/alocacoes',
  gerenciamentoDepartamentos: '/gerenciamento/departamentos',
  gerenciamentoDepartamento: '/gerenciamento/departamentos/:idDepartamento',
  gerenciamentoEquipes: '/gerenciamento/equipes',
  gerenciamentoEquipe: '/gerenciamento/equipes/:idEquipe',
  gerenciamentoRelatorios: '/gerenciamento/relatorios',
  gerenciamentoSla: '/gerenciamento/configuracoes/sla',
  gerenciamentoCalendario: '/gerenciamento/configuracoes/calendario',
  gerenciamentoLimites: '/gerenciamento/configuracoes/limites',
  gerenciamentoClassificacao: '/gerenciamento/configuracoes/classificacao',
  gerenciamentoCategorias: '/gerenciamento/configuracoes/classificacao/categorias',
  gerenciamentoSubcategorias: '/gerenciamento/configuracoes/classificacao/subcategorias',
  gerenciamentoTiposServico: '/gerenciamento/configuracoes/classificacao/tipos-servico',
  gerenciamentoServicos: '/gerenciamento/configuracoes/classificacao/servicos',
  gerenciamentoCatalogo: '/gerenciamento/configuracoes/catalogo',
  administracao: '/administracao',
  administracaoUsuarios: '/administracao/usuarios',
  administracaoUsuario: '/administracao/usuarios/:idUsuario',
  administracaoDepartamentos: '/administracao/departamentos',
  administracaoDepartamento: '/administracao/departamentos/:idDepartamento',
  administracaoEquipes: '/administracao/equipes',
  administracaoEquipe: '/administracao/equipes/:idEquipe',
  administracaoPerfis: '/administracao/perfis',
  administracaoStatus: '/administracao/status',
  administracaoAuditoria: '/administracao/auditoria',

  // Recursos (PA-12): disponíveis a todo usuário autenticado
  wiki: '/wiki',
  ajuda: '/ajuda',

  // Conta
  meuPerfil: '/conta/perfil',
  alterarSenha: '/conta/senha',
  configuracoes: '/conta/configuracoes',

  // Desenvolvimento
  designSystem: '/dev/design-system',
}

/** Detalhes do Ticket (Triagem). */
export const caminhoTicket = (idTicket) => `/triagem/tickets/${idTicket}`

/** A mesma página, pela Consulta, para quem não tem a área Triagem (ver caminhoTicketPara). */
export const caminhoTicketConsulta = (idTicket) => `/consulta/tickets/${idTicket}`

/** Validação de Demandas com a Demanda indicada já selecionada. */
export const caminhoValidacao = (idDemanda) =>
  idDemanda == null ? PATHS.triagemValidacao : `/triagem/validacao?demanda=${idDemanda}`

/** Detalhes da Demanda. */
export const caminhoDemanda = (idDemanda) => `/demandas/${idDemanda}`
export const caminhoDepartamentoGerencia = (id) => `/gerenciamento/departamentos/${id}`
export const caminhoEquipeGerencia = (id) => `/gerenciamento/equipes/${id}`
export const caminhoConsultaEquipesDoDepartamento = (id) =>
  `/consulta?aba=equipes&departamento=${id}`

/** Fila Geral da Equipe, opcionalmente com a Equipe indicada. */
export const caminhoFilaEquipe = (idEquipe) =>
  idEquipe == null ? PATHS.demandasEquipe : `/demandas/equipe?equipe=${idEquipe}`

/** Administração: detalhes de Usuário, Departamento e Equipe, e permissões do Perfil. */
export const caminhoUsuarioAdmin = (id) => `/administracao/usuarios/${id}`
export const caminhoDepartamentoAdmin = (id) => `/administracao/departamentos/${id}`
export const caminhoEquipeAdmin = (id) => `/administracao/equipes/${id}`
export const caminhoPerfilAdmin = (id) => `/administracao/perfis?perfil=${id}`
