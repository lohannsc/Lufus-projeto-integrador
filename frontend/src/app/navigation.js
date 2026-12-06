import {
  AdministracaoIcon,
  DemandasIcon,
  GerenciamentoIcon,
  TriagemIcon,
  VisaoGeralIcon,
} from '@/components/brand/NavIcons'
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
    label: 'Demandas',
    icon: DemandasIcon,
    to: PATHS.demandas,
    base: PATHS.demandas,
  },
  {
    area: 'gerenciamento',
    label: 'Gerenciamento',
    icon: GerenciamentoIcon,
    to: PATHS.gerenciamentoConsultaTickets,
    base: PATHS.gerenciamento,
  },
  {
    area: 'administracao',
    label: 'Administração',
    icon: AdministracaoIcon,
    to: PATHS.administracaoUsuarios,
    base: PATHS.administracao,
  },
]

/** Indica se o caminho atual pertence ao item. A Visão Geral só vale na raiz. */
export function isNavItemActive(item, pathname) {
  if (item.base === '/') return pathname === '/'
  return pathname === item.base || pathname.startsWith(`${item.base}/`)
}
