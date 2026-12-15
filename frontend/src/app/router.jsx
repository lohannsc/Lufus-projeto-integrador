import { Navigate, createBrowserRouter } from 'react-router'
import AppShell from '@/components/layout/AppShell'
import DemandaDetalhesPage, {
  DemandaAcoes,
  DemandaCabecalho,
  DemandaLocalizacao,
} from '@/features/demandas/DemandaDetalhesPage'
import FilaEquipePage from '@/features/demandas/FilaEquipePage'
import MinhaFilaDemandasPage from '@/features/demandas/MinhaFilaDemandasPage'
import MinhaFilaTicketsPage from '@/features/triagem/MinhaFilaTicketsPage'
import TicketDetalhesPage, {
  TicketAcoes,
  TicketCabecalho,
  TicketLocalizacao,
} from '@/features/triagem/TicketDetalhesPage'
import TriagemMonitoramentoPage from '@/features/triagem/TriagemMonitoramentoPage'
import ValidacaoDemandasPage from '@/features/triagem/ValidacaoDemandasPage'
import FilaVencidaPage from '@/features/triagem/FilaVencidaPage'
import FinalizacaoPage from '@/features/triagem/FinalizacaoPage'
import AlocacaoUsuariosPage from '@/features/gerenciamento/AlocacaoUsuariosPage'
import {
  CategoriasPage,
  ServicosPage,
  SubcategoriasPage,
  TiposServicoPage,
} from '@/features/gerenciamento/CatalogoPages'
import ConfiguracaoSlaPage from '@/features/gerenciamento/ConfiguracaoSlaPage'
import CatalogoServicosPage from '@/features/gerenciamento/CatalogoServicosPage'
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
import AdministracaoInicioPage from '@/features/administracao/AdministracaoInicioPage'
import AuditoriaPage from '@/features/administracao/AuditoriaPage'
import { DepartamentosPage, EquipesPage } from '@/features/administracao/EstruturaPages'
import PerfisPage from '@/features/administracao/PerfisPage'
import PerfilRedirect from '@/features/administracao/PerfilRedirect'
import StatusPage from '@/features/administracao/StatusPage'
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
import { VISOES, papelNaVisaoGeral } from './access'
import RequireArea from './guards/RequireArea'
import RequireAreaDoMenu from './guards/RequireAreaDoMenu'
import ConsultaPage from '@/features/consulta/ConsultaPage'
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
  gerente: 'Visão consolidada da operação em todos os departamentos.',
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

/** Subtítulo da Visão Geral: "{Papel} · {resumo do escopo}". */
function homeSubtitle(user) {
  const subtitle = HOME_SUBTITLES[user.visao]
  const resumo = typeof subtitle === 'function' ? subtitle(user) : subtitle
  const papel = papelNaVisaoGeral(user)
  return papel && resumo ? `${papel} · ${resumo}` : resumo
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
            element: <RequireAreaDoMenu />,
            children: [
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
                          // Saudação no lugar de "Visão Geral — {Perfil}"; o papel abre o subtítulo.
                          title: (user) => `Oi, ${user.name}`,
                          subtitle: homeSubtitle,
                          // Barra superior: "Visão Geral › {Papel}"; aba do navegador: "Visão Geral".
                          localizacao: papelNaVisaoGeral,
                          tituloDocumento: 'Visão Geral',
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
                        path: 'finalizacao',
                        element: <FinalizacaoPage />,
                        handle: {
                          title: 'Finalização',
                          subtitle:
                            'Tickets com todas as demandas validadas, prontos para o encerramento formal.',
                        },
                      },
                      {
                        path: 'tickets/:idTicket',
                        element: <TicketDetalhesPage />,
                        handle: {
                          title: 'Detalhes do Ticket',
                          Localizacao: TicketLocalizacao,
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
                          // Cabeçalho com saudação (mesmo padrão da Visão Geral).
                          title: (user) => `Oi, ${user.name}`,
                          subtitle: (user) =>
                            `${VISOES[user.visao]?.label ?? 'Usuário'} · Atendimento em equipe e distribuição da fila`,
                          localizacao: 'Fila da equipe',
                          tituloDocumento: 'Fila da equipe',
                        },
                      },
                      {
                        path: ':idDemanda',
                        element: <DemandaDetalhesPage />,
                        handle: {
                          title: 'Detalhes da Demanda',
                          Localizacao: DemandaLocalizacao,
                          Cabecalho: DemandaCabecalho,
                          Acoes: DemandaAcoes,
                        },
                      },
                    ],
                  },
                  {
                    path: PATHS.consulta,
                    element: <RequireArea area="consulta" />,
                    children: [
                      {
                        index: true,
                        element: <ConsultaPage />,
                        handle: {
                          title: 'Consulta',
                          subtitle: 'Tickets e demandas da operação, com busca e filtros.',
                        },
                      },
                      {
                        // Supervisor e Técnico não têm a área Triagem: consultam o Ticket por aqui.
                        path: 'tickets/:idTicket',
                        element: <TicketDetalhesPage />,
                        handle: {
                          title: 'Detalhes do Ticket',
                          Localizacao: TicketLocalizacao,
                          Cabecalho: TicketCabecalho,
                          Acoes: TicketAcoes,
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
                        element: <Navigate to={PATHS.gerenciamentoAlocacoes} replace />,
                      },
                      {
                        path: 'alocacoes',
                        element: <AlocacaoUsuariosPage />,
                        handle: {
                          title: 'Gerenciamento — Alocação de Usuários',
                          subtitle:
                            'Função operacional, departamento e equipe de cada usuário (sem alterar contas).',
                        },
                      },
                      {
                        path: 'departamentos',
                        element: <DepartamentosOperacionalPage />,
                        handle: {
                          title: 'Gerenciamento — Departamentos',
                          subtitle:
                            'Estrutura operacional, equipes vinculadas e supervisão de cada departamento.',
                        },
                      },
                      {
                        path: 'departamentos/:idDepartamento',
                        element: <DepartamentosOperacionalPage />,
                        handle: {
                          title: 'Gerenciamento — Departamentos',
                          subtitle:
                            'Estrutura operacional, equipes vinculadas e supervisão de cada departamento.',
                        },
                      },
                      {
                        path: 'equipes',
                        element: <EquipesOperacionalPage />,
                        handle: {
                          title: 'Gerenciamento — Equipes',
                          subtitle:
                            'Supervisores, subcategorias atendidas e composição operacional.',
                        },
                      },
                      {
                        path: 'equipes/:idEquipe',
                        element: <EquipesOperacionalPage />,
                        handle: {
                          title: 'Gerenciamento — Equipes',
                          subtitle:
                            'Supervisores, subcategorias atendidas e composição operacional.',
                        },
                      },
                      {
                        path: 'configuracoes/sla',
                        element: <ConfiguracaoSlaPage />,
                        handle: {
                          title: 'Gerenciamento — Configuração de SLA',
                          subtitle:
                            'Prazos em horas úteis por Tipo de Serviço e Prioridade, com histórico de versões.',
                        },
                      },
                      {
                        path: 'configuracoes/calendario',
                        element: <ConfiguracaoSlaPage secao="calendario" />,
                        handle: {
                          title: 'Gerenciamento — Calendário Operacional',
                          subtitle:
                            'Dias, horário de expediente e intervalos usados na contagem do SLA.',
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
                        path: 'configuracoes/classificacao',
                        element: <Navigate to={PATHS.gerenciamentoCategorias} replace />,
                      },
                      {
                        path: 'configuracoes/classificacao/categorias',
                        element: <CategoriasPage />,
                        handle: {
                          title: 'Gerenciamento — Classificação de Demandas',
                          subtitle:
                            'Categorias: agrupamentos principais da classificação de tickets e demandas.',
                        },
                      },
                      {
                        path: 'configuracoes/classificacao/subcategorias',
                        element: <SubcategoriasPage />,
                        handle: {
                          title: 'Gerenciamento — Classificação de Demandas',
                          subtitle:
                            'Subcategorias vinculadas às categorias e às equipes responsáveis.',
                        },
                      },
                      {
                        path: 'configuracoes/classificacao/tipos-servico',
                        element: <TiposServicoPage />,
                        handle: {
                          title: 'Gerenciamento — Classificação de Demandas',
                          subtitle:
                            'Tipos de Serviço de cada subcategoria, base dos prazos de SLA.',
                        },
                      },
                      {
                        path: 'configuracoes/classificacao/servicos',
                        element: <ServicosPage />,
                        handle: {
                          title: 'Gerenciamento — Classificação de Demandas',
                          subtitle: 'Serviços vinculados às subcategorias e aos tipos de serviço.',
                        },
                      },
                      {
                        path: 'configuracoes/catalogo',
                        element: <CatalogoServicosPage />,
                        handle: {
                          title: 'Gerenciamento — Catálogo de Serviços',
                          subtitle:
                            'Grupos de Serviços, serviços e itens pendentes de classificação.',
                        },
                      },
                      {
                        path: 'relatorios',
                        element: <RelatoriosPage />,
                        handle: {
                          title: 'Gerenciamento — Relatórios Operacionais',
                          subtitle:
                            'Indicadores consolidados de SLA, volume de tickets e produtividade.',
                        },
                      },
                      // Caminhos anteriores ao Sitemap v1.1 (links salvos continuam funcionando).
                      {
                        path: 'consulta/tickets',
                        element: <Navigate to={PATHS.consultaTickets} replace />,
                      },
                      {
                        path: 'consulta/departamentos',
                        element: <Navigate to={PATHS.consultaDepartamentos} replace />,
                      },
                      {
                        path: 'consulta/equipes',
                        element: <Navigate to={PATHS.consultaEquipes} replace />,
                      },
                      {
                        path: 'consulta/relatorios',
                        element: <Navigate to={PATHS.gerenciamentoRelatorios} replace />,
                      },
                      {
                        path: 'operacional/alocacoes',
                        element: <Navigate to={PATHS.gerenciamentoAlocacoes} replace />,
                      },
                      {
                        path: 'operacional/departamentos',
                        element: <Navigate to={PATHS.gerenciamentoDepartamentos} replace />,
                      },
                      {
                        path: 'operacional/equipes',
                        element: <Navigate to={PATHS.gerenciamentoEquipes} replace />,
                      },
                      {
                        path: 'configuracoes/categorias',
                        element: <Navigate to={PATHS.gerenciamentoCategorias} replace />,
                      },
                      {
                        path: 'configuracoes/subcategorias',
                        element: <Navigate to={PATHS.gerenciamentoSubcategorias} replace />,
                      },
                      {
                        path: 'configuracoes/tipos-servico',
                        element: <Navigate to={PATHS.gerenciamentoTiposServico} replace />,
                      },
                      {
                        path: 'configuracoes/servicos',
                        element: <Navigate to={PATHS.gerenciamentoServicos} replace />,
                      },
                    ],
                  },
                  {
                    path: PATHS.administracao,
                    element: <RequireArea area="administracao" />,
                    children: [
                      {
                        index: true,
                        element: <AdministracaoInicioPage />,
                        handle: {
                          title: 'Administração',
                          subtitle: 'Contas, estrutura, perfis, status e auditoria do Lufus.',
                        },
                      },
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
                            'Estrutura organizacional: departamentos, equipes vinculadas e Central de Triagem protegida.',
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
                      // Endereço anterior da matriz: abre o perfil na tela unificada.
                      { path: 'perfis/:idPerfil/permissoes', element: <PerfilRedirect /> },
                      {
                        path: 'status',
                        element: <StatusPage />,
                        handle: {
                          title: 'Administração — Status de Atendimento',
                          subtitle:
                            'Status de Demanda, com personalizados, e status automáticos de Ticket.',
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
                      subtitle: 'Seus dados cadastrais, atividades e histórico no sistema.',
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
        ],
      },
      { path: '*', element: <NaoEncontradaPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
