import { useQuery } from '@tanstack/react-query'
import Alert from '@/components/ui/Alert'
import { useSession } from '@/app/session/session-context'
import { probePostgrest, POSTGREST_URL } from '@/services/auth'
export default function PostgrestStatus() {
  const { token, real, user } = useSession()
  const query = useQuery({
    queryKey: ['postgrest-probe', token],
    queryFn: () => probePostgrest(token),
    enabled: Boolean(real && token),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 30000,
  })
  
}
