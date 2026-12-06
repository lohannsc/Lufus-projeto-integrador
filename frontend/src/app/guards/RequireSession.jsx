import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '@/app/session/session-context'
import { PATHS } from '@/app/paths'
import SessionPending from '@/app/session/SessionPending'

/**
 * Protege as rotas internas: sem sessão vai ao login; sessão expirada vai à
 * tela 7. Enquanto os dados do usuário são carregados da API, exibe o estado
 * de carregamento (ou de falha, com nova tentativa).
 */
export default function RequireSession() {
  const { status, user, loading, error, retry } = useSession()
  const location = useLocation()

  if (status === 'expired') return <Navigate to={PATHS.sessaoExpirada} replace />
  if (status !== 'active') return <Navigate to={PATHS.login} replace state={{ from: location }} />
  if (loading || error) return <SessionPending error={error} onRetry={retry} />
  // Sessão recusada pela API: o provedor encerra a sessão em seguida.
  if (!user) return null
  return <Outlet />
}
