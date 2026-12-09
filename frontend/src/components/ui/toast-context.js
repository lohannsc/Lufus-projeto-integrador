import { createContext, useContext } from 'react'

export const ToastContext = createContext(null)

/**
 * Exibe uma notificação temporária.
 *   const toast = useToast()
 *   toast('Limite atualizado.')
 *   toast('Falha ao salvar.', { tone: 'error' })
 * Tons: success (padrão) | error | warning | info — ver tones.js.
 */
export function useToast() {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast deve ser usado dentro de <ToastProvider>.')
  return show
}

/*
 * Tempo de exibição por estado. Sucesso mantém o tempo dos protótipos;
 * atenção e erro ficam mais tempo, para que a mensagem possa ser lida.
 * Em todos os casos o tempo pausa com o ponteiro ou o foco sobre a
 * notificação, e o botão "Fechar notificação" a dispensa.
 */
export const TOAST_DURATIONS = {
  success: 3200,
  info: 5000,
  warning: 7000,
  error: 10000,
}
