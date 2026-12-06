import { createContext, useContext } from 'react'

export const ToastContext = createContext(null)

/**
 * Exibe uma notificação temporária.
 *   const toast = useToast()
 *   toast('Limite atualizado.')
 *   toast('Falha ao salvar.', { tone: 'error' })
 */
export function useToast() {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast deve ser usado dentro de <ToastProvider>.')
  return show
}
