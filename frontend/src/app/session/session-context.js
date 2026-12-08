import { createContext, useContext } from 'react'

export const SessionContext = createContext(null)

/**
 * Sessão real JWT ou modo de demonstração explícito, somente DEV.
 * Retorna { status, user, signIn, signOut, expire }.
 * `status`: 'signed-out' | 'active' | 'expired'.
 */
export function useSession() {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession deve ser usado dentro de <SessionProvider>.')
  return value
}
