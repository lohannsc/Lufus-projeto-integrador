import { Navigate, createBrowserRouter } from 'react-router'
import AppShell from '@/components/layout/AppShell'
import DemandaDetalhesPage, {
  DemandaAcoes,
  DemandaCabecalho,
} from '@/features/demandas/DemandaDetalhesPage'
import FilaEquipePage from '@/features/demandas/FilaEquipePage'
import MinhaFilaDemandasPage from '@/features/demandas/MinhaFilaDemandasPage'
import MinhaFilaTicketsPage from '@/features/triagem/MinhaFilaTicketsPage'
import TicketDetalhesPage, {
  TicketAcoes,
  TicketCabecalho,
} from '@/features/triagem/TicketDetalhesPage'
import TriagemMonitoramentoPage from '@/features/triagem/TriagemMonitoramentoPage'
import ValidacaoDemandasPage from '@/features/triagem/ValidacaoDemandasPage'
import FilaVencidaPage from '@/features/triagem/FilaVencidaPage'
import AlocacaoUsuariosPage from '@/features/gerenciamento/AlocacaoUsuariosPage'
import {
  CategoriasPage,
  ServicosPage,
  SubcategoriasPage,
  TiposServicoPage,
} from '@/features/gerenciamento/CatalogoPages'
import ConfiguracaoSlaPage from '@/features/gerenciamento/ConfiguracaoSlaPage'
import ConsultaDepartamentosPage from '@/features/gerenciamento/ConsultaDepartamentosPage'
import ConsultaEquipesPage from '@/features/gerenciamento/ConsultaEquipesPage'
import ConsultaTicketsPage from '@/features/gerenciamento/ConsultaTicketsPage'
import {
  DepartamentosOperacionalPage,
  EquipesOperacionalPage,
} from '@/features/gerenciamento/EstruturaOperacionalPages'
import LimiteDemandasPage from '@/features/gerenciamento/LimiteDemandasPage'
import RelatoriosPage from '@/features/gerenciamento/RelatoriosPage'
import DepartamentoDetalhesPage, {
  DepartamentoAcoes,
  DepartamentoCabecalho,
} from '@/features/administracao/DepartamentoDetalhesPage'
import EquipeDetalhesPage, {
  EquipeAcoes,
  EquipeCabecalho,
} from '@/features/administracao/EquipeDetalhesPage'
import { DepartamentosPage, EquipesPage } from '@/features/administracao/EstruturaPages'
import {
  PerfisPage,
  PermissoesAcoes,
  PermissoesCabecalho,
  PermissoesPerfilPage,
} from '@/features/administracao/PerfisPages'
import { AuditoriaPage, StatusPage } from '@/features/administracao/StatusAuditoriaPages'
import UsuarioDetalhesPage, {
  UsuarioAcoes,
  UsuarioCabecalho,
} from '@/features/administracao/UsuarioDetalhesPage'
import UsuariosPage from '@/features/administracao/UsuariosPage'
import VisaoGeralPage from '@/features/visao-geral/VisaoGeralPage'
import LoginPage from '@/features/auth/LoginPage'
import PrimeiroAcessoPage from '@/features/auth/PrimeiroAcessoPage'
import RecuperarSenhaPage from '@/features/auth/RecuperarSenhaPage'
import RedefinirSenhaPage from '@/features/auth/RedefinirSenhaPage'
import AlterarSenhaPage from '@/features/conta/AlterarSenhaPage'
import ConfiguracoesPage from '@/features/conta/ConfiguracoesPage'
import { retornoAlterarSenha } from '@/features/conta/retornoAlterarSenha'
import MeuPerfilPage from '@/features/conta/MeuPerfilPage'
import AjudaPage from '@/features/recursos/AjudaPage'
import WikiPage from '@/features/recursos/WikiPage'
import AcessoNegadoPage from '@/features/sistema/AcessoNegadoPage'
import ErroInesperadoPage from '@/features/sistema/ErroInesperadoPage'
import NaoEncontradaPage from '@/features/sistema/NaoEncontradaPage'
import SessaoExpiradaPage from '@/features/sistema/SessaoExpiradaPage'
import { VISOES } from './access'
import RequireArea from './guards/RequireArea'
import RequireSession from './guards/RequireSession'
import { PATHS } from './paths'
import RootLayout from './RootLayout'

/*
 * Rotas da aplicação (caminhos da matriz de rastreabilidade da Etapa 0).
 *
 * `handle.title` / `handle.subtitle` alimentam o cabeçalho do AppShell e
 * repetem os textos dos protótipos de destino de cada item do menu.
 * As páginas das demais áreas são provisórias até as etapas de cada módulo.
 */

const devRoutes = import.meta.env.DEV
  ? [
      {
        path: PATHS.designSystem,
        lazy: async () => ({
          Component: (await import('@/features/design-system/DesignSystemPage')).default,
        }),
      },
    ]
  : []

// Subtítulo da Visão Geral por visão (telas 10 a 16).
const HOME_SUBTITLES = {
  administrador: 'Resumo estrutural de contas, departamentos, equipes e perfis de acesso.',
  gerente: 'Visão consolidada da operação em todos os departamentos e desempenho pessoal.',
  supervisor: (user) => {
    const { departamentos, equipes } = user.supervisao
    if (departamentos.length) {
      return `Acompanhamento das demandas e carga das equipes do departamento ${nomes(departamentos)}.`
    }
    if (!equipes.length) return 'Acompanhamento das demandas e carga das equipes supervisionadas.'
    return equipes.length > 1
      ? `Acompanhamento das demandas e carga das equipes ${nomes(equipes)}.`
      : `Acompanhamento das demandas e carga da equipe ${nomes(equipes)}.`
  },
  triagem: 'Recepção de tickets por e-mail, desdobramento em demandas e validação final.',
  tecnico: 'Suas demandas atribuídas, prazos próximos e situação da equipe.',
  'nao-atribuido': 'Acompanhe o status da sua conta e alocação operacional.',
}

/** "A", "A e B", "A, B e C". */
const nomes = (lista) => new Intl.ListFormat('pt-BR').format(lista.map((item) => item.nome))

function homeSubtitle(user) {
  const subtitle = HOME_SUBTITLES[user.visao]
  return typeof subtitle === 'function' ? subtitle(user) : subtitle
}

export const routes = [
  {
    element: <RootLayout />,
    // Falha inesperada de qualquer página: tela de sistema em vez da padrão do roteador.
    errorElement: <ErroInesperadoPage />,
    // Evita tela vazia/aviso ao abrir direto uma rota carregada sob demanda.
    HydrateFallback: () => null,
    children: [
      { path: PATHS.login, element: <LoginPage /> },
      { path: PATHS.recuperarSenha, element: <RecuperarSenhaPage /> },
      { path: PATHS.redefinirSenha, element: <RedefinirSenhaPage /> },
      { path: PATHS.primeiroAcesso, element: <PrimeiroAcessoPage /> },
      { path: PATHS.sessaoExpirada, element: <SessaoExpiradaPage /> },
      ...devRoutes,
      {
        element: <RequireSession />,
        children: [
          { path: PATHS.acessoNegado, element: <AcessoNegadoPage /> },
          {
            element: <AppShell />,
            children: [
              {
                element: <RequireArea area="visao-geral" />,
                children: [
                  {
                    index: true,
                    element: <VisaoGeralPage />,
                    handle: {
                      title: (user) => VISOES[user.visao].home,
                      subtitle: homeSubtitle,
                    },
                  },
                ],
              },
              {
                path: PATHS.triagem,
                element: <RequireArea area="triagem" />,
                children: [
                  {
                    index: true,
                    element: <TriagemMonitoramentoPage />,
                    handle: {
                      title: 'Triagem e Monitoramento',
                      subtitle:
                        'Receba tickets originados por e-mail, classifique em demandas e acompanhe o atendimento.',
                    },
                  },
                  {
                    path: 'minha-fila',
                    element: <MinhaFilaTicketsPage />,
                    handle: {
                      title: 'Minha Fila de Tickets',
                      subtitle:
                        'Tickets sob seu acompanhamento contínuo até a validação final e encerramento.',
                    },
                  },
                  {
                    path: 'validacao',
                    element: <ValidacaoDemandasPage />,
                    handle: {
                      title: 'Validação de Demandas',
                      subtitle:
                        'Revise demandas finalizadas pelas equipes técnicas para aprovar o encerramento ou devolver para revisão.',
                    },
                  },
                  {
                    path: 'vencida',
                    element: <FilaVencidaPage />,
                    handle: {
                      title: 'Fila Vencida',
                      subtitle:
                        'Demandas com SLA expirado, encaminhadas automaticamente à Central para reencaminhamento ou cancelamento.',
                    },
                  },
                  {
                    path: 'tickets/:idTicket',
                    element: <TicketDetalhesPage />,
                    handle: {
                      title: 'Detalhes do Ticket',
                      Cabecalho: TicketCabecalho,
                      Acoes: TicketAcoes,
                    },
                  },
                ],
              },
              {
                path: PATHS.demandas,
                element: <RequireArea area="demandas" />,
                children: [
                  {
                    index: true,
                    element: <MinhaFilaDemandasPage />,
                    handle: {
                      title: 'Minha Fila de Demandas',
                      subtitle: 'Demandas técnicas atribuídas diretamente a você.',
                    },
                  },
                  {
                    path: 'equipe',
                    element: <FilaEquipePage />,
                    handle: {
                      title: 'Atendimento em equipe',
                      subtitle:
                        'Demandas disponíveis, em revisão devolvidas para a equipe e em execução.',
                    },
                  },
                  {
                    path: ':idDemanda',
                    element: <DemandaDetalhesPage />,
                    handle: {
                      title: 'Detalhes da Demanda',
                      Cabecalho: DemandaCabecalho,
                      Acoes: DemandaAcoes,
                    },
                  },
                ],
              },
              {
                path: PATHS.gerenciamento,
                element: <RequireArea area="gerenciamento" />,
                children: [
                  {
                    index: true,
                    element: <Navigate to={PATHS.gerenciamentoConsultaTickets} replace />,
                  },
                  {
                    path: 'consulta/tickets',
                    element: <ConsultaTicketsPage />,
                    handle: {
                      title: 'Gerenciamento — Consulta de Tickets',
                      subtitle: 'Acompanhamento gerencial de tickets em toda a organização.',
                    },
                  },
                  {
                    path: 'consulta/departamentos',
                    element: <ConsultaDepartamentosPage />,
                    handle: {
                      title: 'Gerenciamento — Consulta de Departamentos',
                      subtitle:
                        'Desempenho operacional, equipes vinculadas e SLA por departamento.',
                    },
                  },
                  {
                    path: 'consulta/equipes',
                    element: <ConsultaEquipesPage />,
                    handle: {
                      title: 'Gerenciamento — Consulta de Equipes',
                      subtitle: 'Capacidade, supervisão e volume de demandas por equipe técnica.',
                    },
                  },
                  {
                    path: 'consulta/relatorios',
                    element: <RelatoriosPage />,
                    handle: {
                      title: 'Gerenciamento — Relatórios Operacionais',
                      subtitle:
                        'Indicadores consolidados de SLA, volume de tickets e produtividade.',
                    },
                  },
                  {
                    path: 'operacional/alocacoes',
                    element: <AlocacaoUsuariosPage />,
                    handle: {
                      title: 'Gerenciamento — Alocação de Usuários',
                      subtitle:
                        'Função operacional, departamento e equipe de cada usuário (sem alterar contas).',
                    },
                  },
                  {
                    path: 'operacional/departamentos',
                    element: <DepartamentosOperacionalPage />,
                    handle: {
                      title: 'Gerenciamento — Departamentos (Operacional)',
                      subtitle: 'Visão gerencial da estrutura operacional, equipes e responsáveis.',
                    },
                  },
                  {
                    path: 'operacional/equipes',
                    element: <EquipesOperacionalPage />,
                    handle: {
                      title: 'Gerenciamento — Equipes (Operacional)',
                      subtitle: 'Supervisores, subcategorias atendidas e composição operacional.',
                    },
                  },
                  {
                    path: 'configuracoes/sla',
                    element: <ConfiguracaoSlaPage />,
                    handle: {
                      title: 'Gerenciamento — Configuração de SLA',
                      subtitle:
                        'Prazos em horas úteis, calendário operacional e histórico de alterações.',
                    },
                  },
                  {
                    path: 'configuracoes/limites',
                    element: <LimiteDemandasPage />,
                    handle: {
                      title: 'Gerenciamento — Limite de Demandas Simultâneas',
                      subtitle:
                        'Quantas demandas em atendimento um Atendente Técnico pode assumir ao mesmo tempo.',
                    },
                  },
                  {
                    path: 'configuracoes/categorias',
                    element: <CategoriasPage />,
                    handle: {
                      title: 'Gerenciamento — Categorias',
                      subtitle:
                        'Agrupamentos principais utilizados na classificação de tickets e demandas.',
                    },
                  },
                  {
                    path: 'configuracoes/subcategorias',
                    element: <SubcategoriasPage />,
                    handle: {
                      title: 'Gerenciamento — Subcategorias',
                      subtitle:
                        'Subcategorias vinculadas às categorias e às equipes responsáveis pelo atendimento.',
                    },
                  },
                  {
                    path: 'configuracoes/tipos-servico',
                    element: <TiposServicoPage />,
                    handle: {
                      title: 'Gerenciamento — Tipos de Serviço',
                      subtitle: 'Tipos de serviço de cada subcategoria, base dos prazos de SLA.',
                    },
                  },
                  {
                    path: 'configuracoes/servicos',
                    element: <ServicosPage />,
                    handle: {
                      title: 'Gerenciamento — Serviços',
                      subtitle:
                        'Catálogo de serviços executáveis vinculados às subcategorias e tipos de serviço.',
                    },
                  },
                ],
              },
              {
                path: PATHS.administracao,
                element: <RequireArea area="administracao" />,
                children: [
                  { index: true, element: <Navigate to={PATHS.administracaoUsuarios} replace /> },
                  {
                    path: 'usuarios',
                    element: <UsuariosPage />,
                    handle: {
                      title: 'Administração — Usuários',
                      subtitle:
                        'Contas de acesso com perfil, função operacional e situação de cada usuário.',
                    },
                  },
                  {
                    path: 'usuarios/:idUsuario',
                    element: <UsuarioDetalhesPage />,
                    handle: {
                      title: 'Detalhes do Usuário',
                      Cabecalho: UsuarioCabecalho,
                      Acoes: UsuarioAcoes,
                    },
                  },
                  {
                    path: 'departamentos',
                    element: <DepartamentosPage />,
                    handle: {
                      title: 'Administração — Departamentos',
                      subtitle:
                        'Estrutura organizacional: departamentos, equipes vinculadas e Central de Atendimento protegida.',
                    },
                  },
                  {
                    path: 'departamentos/:idDepartamento',
                    element: <DepartamentoDetalhesPage />,
                    handle: {
                      title: 'Detalhes do Departamento',
                      Cabecalho: DepartamentoCabecalho,
                      Acoes: DepartamentoAcoes,
                    },
                  },
                  {
                    path: 'equipes',
                    element: <EquipesPage />,
                    handle: {
                      title: 'Administração — Equipes',
                      subtitle: 'Equipes de cada departamento, supervisão e composição.',
                    },
                  },
                  {
                    path: 'equipes/:idEquipe',
                    element: <EquipeDetalhesPage />,
                    handle: {
                      title: 'Detalhes da Equipe',
                      Cabecalho: EquipeCabecalho,
                      Acoes: EquipeAcoes,
                    },
                  },
                  {
                    path: 'perfis',
                    element: <PerfisPage />,
                    handle: {
                      title: 'Administração — Perfis de Acesso',
                      subtitle:
                        'Perfis definem as permissões do usuário no sistema, independentemente da função operacional.',
                    },
                  },
                  {
                    path: 'perfis/:idPerfil/permissoes',
                    element: <PermissoesPerfilPage />,
                    handle: {
                      title: 'Permissões do Perfil',
                      Cabecalho: PermissoesCabecalho,
                      Acoes: PermissoesAcoes,
                    },
                  },
                  {
                    path: 'status',
                    element: <StatusPage />,
                    handle: {
                      title: 'Administração — Status de Atendimento',
                      subtitle:
                        'Distinção explícita entre o ciclo de vida de Tickets e o ciclo de vida de Demandas.',
                    },
                  },
                  {
                    path: 'auditoria',
                    element: <AuditoriaPage />,
                    handle: {
                      title: 'Administração — Auditoria e Registros',
                      subtitle:
                        'Rastreabilidade imutável de ações administrativas, acessos e alterações críticas.',
                    },
                  },
                ],
              },
              {
                path: PATHS.meuPerfil,
                element: <MeuPerfilPage />,
                handle: {
                  title: 'Meu Perfil',
                  subtitle: 'Desempenho pessoal, histórico operacional e dados da sua conta.',
                },
              },
              {
                path: PATHS.alterarSenha,
                element: <AlterarSenhaPage />,
                handle: {
                  title: 'Alterar senha',
                  // Retorno conforme a origem: Meu Perfil (padrão) ou Configurações.
                  back: (_user, location) => ({
                    ...retornoAlterarSenha(location),
                    current: 'Alteração de Senha',
                  }),
                  showUser: false,
                },
              },
              {
                path: PATHS.configuracoes,
                element: <ConfiguracoesPage />,
                handle: {
                  title: 'Configurações',
                  subtitle: 'Preferências pessoais da sua experiência na plataforma.',
                },
              },
              // Recursos (PA-12): todo usuário autenticado; sem RequireArea.
              {
                path: PATHS.wiki,
                element: <WikiPage />,
                handle: {
                  title: 'Wiki',
                  subtitle: 'Conteúdos e orientações sobre a utilização da plataforma.',
                },
              },
              {
                path: PATHS.ajuda,
                element: <AjudaPage />,
                handle: {
                  title: 'Ajuda',
                  subtitle: 'Como obter suporte ao encontrar dificuldades na plataforma.',
                },
              },
            ],
          },
        ],
      },
      { path: '*', element: <NaoEncontradaPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
