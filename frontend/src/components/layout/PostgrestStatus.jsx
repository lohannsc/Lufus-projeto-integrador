import { useQuery } from '@tanstack/react-query'
import { useSession } from '@/app/session/session-context'
import { probePostgrest } from '@/services/auth'

/** Verificação do PostgREST na sessão real. O aviso visual está oculto. */
export default function PostgrestStatus() {
  const { token, real } = useSession()
  useQuery({
    queryKey: ['postgrest-probe', token],
    queryFn: () => probePostgrest(token),
    enabled: Boolean(real && token),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 30000,
  })
  return null
}
