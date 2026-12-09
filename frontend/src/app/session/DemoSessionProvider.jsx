import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toSessionUser } from '@/app/access'
import { setSessionUser } from '@/services/http'
import { queryKeys } from '@/services/queries/keys'
import { obterSessao } from '@/services/sessao'
import { SessionContext } from './session-context'

const STORAGE_KEY = 'lufus.demo.session'
const SIGNED_OUT = { status: 'signed-out', userId: null }

function readStored() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY))
    if (
      ['active', 'expired', 'signed-out'].includes(stored?.status) &&
      (stored.userId == null || Number.isInteger(stored.userId))
    ) {
      return stored
    }
  } catch {
    // Valor ausente ou inválido: começa sem sessão.
  }
  return SIGNED_OUT
}

/** O cliente HTTP só identifica o usuário enquanto a sessão estiver ativa. */
function applyToHttp(session) {
  setSessionUser(session.status === 'active' ? session.userId : null)
}

/**
 * Sessão simulada: guarda o estado da sessão e o id do usuário no
 * sessionStorage da aba. Os dados do usuário (perfis, função, vínculos) vêm da
 * API — GET /sessao — e ficam no cache compartilhado.
 * A autenticação (login, primeiro acesso, recuperação) é da Etapa 5.
 */
export default function DemoSessionProvider({ children }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState(() => {
    const stored = readStored()
    applyToHttp(stored)
    return stored
  })
  const sessionRef = useRef(session)

  // Grava de forma síncrona: a sessão fica salva mesmo se a página recarregar em seguida.
  const update = useCallback((change) => {
    const next = typeof change === 'function' ? change(sessionRef.current) : change
    sessionRef.current = next
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    applyToHttp(next)
    setSession(next)
  }, [])

  const signIn = useCallback(
    (userId) => {
      // Dados em cache pertencem à sessão anterior.
      queryClient.clear()
      update({ status: 'active', userId: Number(userId) })
    },
    [queryClient, update],
  )
  // Mantém o último usuário para a próxima entrada simulada.
  const signOut = useCallback(
    () => update((current) => ({ ...current, status: 'signed-out' })),
    [update],
  )
  const expire = useCallback(
    () => update((current) => (current.userId ? { ...current, status: 'expired' } : current)),
    [update],
  )

  const active = session.status === 'active'
  const query = useQuery({
    queryKey: queryKeys.sessao(session.userId),
    queryFn: obterSessao,
    enabled: active,
    staleTime: Infinity,
  })

  // Conta inexistente ou inativa: a API recusa a sessão.
  const rejected = active && query.error?.status === 401
  useEffect(() => {
    if (rejected) update(SIGNED_OUT)
  }, [rejected, update])

  const value = useMemo(
    () => ({
      status: session.status,
      user: active && query.data ? toSessionUser(query.data) : null,
      loading: active && query.isPending,
      error: active && !rejected ? query.error : null,
      retry: query.refetch,
      lastUserId: session.userId,
      signIn,
      signOut,
      expire,
    }),
    [
      session,
      active,
      query.data,
      query.isPending,
      query.error,
      query.refetch,
      rejected,
      signIn,
      signOut,
      expire,
    ],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
