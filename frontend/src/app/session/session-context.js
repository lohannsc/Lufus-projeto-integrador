import { createContext, useContext } from 'react'

export const SessionContext = createContext(null)

/**
 * Sessão simulada (Etapa 3). Não há autenticação real.
 * Retorna { status, user, signIn, signOut, expire }.
 * `status`: 'signed-out' | 'active' | 'expired'.
 */
export function useSession() {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession deve ser usado dentro de <SessionProvider>.')
  return value
}
