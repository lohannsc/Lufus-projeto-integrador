import { Navigate, Outlet } from 'react-router'
import { canAccessArea } from '@/app/access'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'

/**
 * Bloqueia a área quando o usuário não tem acesso (ex.: Administração para
 * quem não é Administrador) e encaminha para a tela 5 — Acesso negado.
 */
export default function RequireArea({ area }) {
  const { user } = useSession()
  if (!canAccessArea(user, area)) return <Navigate to={PATHS.acessoNegado} replace />
  return <Outlet />
}
