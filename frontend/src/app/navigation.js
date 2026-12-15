import {
  AdministracaoIcon,
  ConsultaIcon,
  DemandasIcon,
  GerenciamentoIcon,
  TriagemIcon,
  VisaoGeralIcon,
} from '@/components/brand/NavIcons'
import { AjudaIcon, WikiIcon } from '@/components/navigation/RecursosIcons'
import { canAccessArea } from './access'
import { PATHS } from './paths'

/*
 * Menu principal (RN §12.1). `to` é o destino do item, igual aos links da
 * barra lateral dos protótipos; `base` define quando o item fica ativo.
 */
export const MAIN_NAV = [
  {
    area: 'visao-geral',
    label: 'Visão Geral',
    icon: VisaoGeralIcon,
    to: PATHS.visaoGeral,
    base: '/',
  },
  { area: 'triagem', label: 'Triagem', icon: TriagemIcon, to: PATHS.triagem, base: PATHS.triagem },
  {
    area: 'demandas',
    // Menu "Atendimento": Minha Fila de Demandas e Fila da equipe.
    label: 'Atendimento',
    icon: DemandasIcon,
    to: PATHS.demandas,
    base: PATHS.demandas,
  },
  {
    // Consulta unificada de Tickets e Demandas (oculta para não alocados, PA-12).
    area: 'consulta',
    label: 'Consulta',
    icon: ConsultaIcon,
    to: PATHS.consulta,
    base: PATHS.consulta,
  },
  {
    area: 'gerenciamento',
    label: 'Gerenciamento',
    icon: GerenciamentoIcon,
    to: PATHS.gerenciamentoAlocacoes,
    base: PATHS.gerenciamento,
  },
  {
    area: 'administracao',
    label: 'Administração',
    icon: AdministracaoIcon,
    to: PATHS.administracao,
    base: PATHS.administracao,
  },
]

/** Áreas do menu principal que o usuário pode acessar (mesma regra dos guards). */
export const areasVisiveis = (user) => MAIN_NAV.filter((item) => canAccessArea(user, item.area))

/*
 * Recursos (PA-12): Wiki e Ajuda, disponíveis a todo usuário autenticado e
 * acessados pelos links do rodapé da área de trabalho (não ficam na barra
 * lateral). Esta lista dá o título da página no cabeçalho; as rotas ficam
 * protegidas apenas pela sessão, como Meu Perfil.
 */
export const RECURSOS_NAV = [
  { id: 'wiki', label: 'Wiki', icon: WikiIcon, to: PATHS.wiki },
  { id: 'ajuda', label: 'Ajuda', icon: AjudaIcon, to: PATHS.ajuda },
]

/** Indica se o caminho atual pertence ao item. A Visão Geral só vale na raiz. */
export function isNavItemActive(item, pathname) {
  const base = item.base ?? item.to
  if (base === '/') return pathname === '/'
  return pathname === base || pathname.startsWith(`${base}/`)
}
