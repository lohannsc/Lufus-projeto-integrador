import { QueryClient } from '@tanstack/react-query'

/** Repete somente falhas de rede ou do servidor; erros de regra (4xx) não. */
function retry(failureCount, error) {
  return (error?.status === 0 || error?.status >= 500) && failureCount < 2
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  })
}
