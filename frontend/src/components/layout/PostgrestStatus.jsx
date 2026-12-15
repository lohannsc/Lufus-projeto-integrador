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
  // Aviso do modo demonstração no padrão de alertas do sistema (tom informativo).
  if (!real)
    return (
      <Alert tone="info" className="mb-4">
        Modo demonstração: sem JWT e sem conexão real ao PostgREST.
      </Alert>
    )
  return (
    <section
      aria-label="Conexão PostgREST"
      className="mb-4 rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 text-body-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong>PostgREST — {POSTGREST_URL}</strong>
          <p
            role="status"
            className={query.isSuccess ? 'text-green-700' : query.isError ? 'text-light-error' : ''}
          >
            {query.isFetching
              ? 'Verificando JWT e permissão de leitura…'
              : query.isSuccess
                ? 'Conectado · HTTP 200 · JWT aceito'
                : query.isError
                  ? `${query.error.status ? `HTTP ${query.error.status} · ` : ''}${query.error.message}`
                  : 'Aguardando autenticação'}
          </p>
          <p>Role: {user?.role ?? '—'} · GET /ticket (limite 1)</p>
        </div>
        <button
          type="button"
          className="rounded-full border px-3 py-1"
          disabled={query.isFetching || !token}
          onClick={() => query.refetch()}
        >
          Testar novamente
        </button>
      </div>
      <p className="mt-2 text-xs text-light-on-surface-variant">
        {user?.mockAvailable
          ? 'Módulos de negócio: dados simulados (MSW). Identidade e teste acima são reais.'
          : 'Módulos de negócio ainda não integrados para esta conta. Identidade e teste acima são reais.'}
      </p>
    </section>
  )
}
