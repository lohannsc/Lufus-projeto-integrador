import { Navigate, Outlet, useLocation } from 'react-router'
import { canAccessArea } from '@/app/access'
import { MAIN_NAV, isNavItemActive } from '@/app/navigation'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'

/**
 * Barra a área proibida antes de montar o layout (AppShell): o título e o
 * cabeçalho da página não chegam a ser exibidos nem a consultar dados. Cada
 * grupo de rotas mantém também o próprio RequireArea.
 */
export default function RequireAreaDoMenu() {
  const { user } = useSession()
  const { pathname } = useLocation()
  const item = MAIN_NAV.find((i) => isNavItemActive(i, pathname))
  if (item && !canAccessArea(user, item.area)) return <Navigate to={PATHS.acessoNegado} replace />
  return <Outlet />
}
