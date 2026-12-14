import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { TOAST_DURATIONS, ToastContext } from './toast-context'
import { TOAST_TONES } from './tones'
import { cn } from '@/lib/cn'

/**
 * Notificação em pílula obsidiana no canto superior direito (padrão dos
 * protótipos), com ícone e cor semântica do estado (tokens `dark-*`, próprios
 * para superfícies escuras).
 *
 * Leitores de tela: sucesso e informação são anunciados de forma educada
 * (região `status`); atenção e erro, de forma imediata (região assertiva).
 * As duas regiões ficam sempre presentes para que o anúncio aconteça.
 */
export default function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  const dismiss = useCallback(() => {
    clearTimeout(timer.current)
    setToast(null)
  }, [])

  const schedule = useCallback((tone) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), TOAST_DURATIONS[tone])
  }, [])

  const show = useCallback(
    (message, { tone = 'success' } = {}) => {
      const valid = TOAST_TONES[tone] ? tone : 'success'
      setToast({ message, tone: valid, key: Date.now() })
      schedule(valid)
    },
    [schedule],
  )

  useEffect(() => () => clearTimeout(timer.current), [])

  const urgente = toast && (toast.tone === 'error' || toast.tone === 'warning')
  const conteudo = toast && (
    <ToastPill
      key={toast.key}
      toast={toast}
      onDismiss={dismiss}
      onPause={() => clearTimeout(timer.current)}
      onResume={() => schedule(toast.tone)}
    />
  )

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed top-6 right-6 z-[60] flex flex-col items-end">
        <div role="status" aria-live="polite">
          {toast && !urgente && conteudo}
        </div>
        <div aria-live="assertive" aria-atomic="true">
          {urgente && conteudo}
        </div>
      </div>
    </ToastContext.Provider>
  )
}

function ToastPill({ toast, onDismiss, onPause, onResume }) {
  const tone = TOAST_TONES[toast.tone]
  return (
    <div
      data-tone={toast.tone}
      onMouseEnter={onPause}
      onMouseLeave={onResume}
      onFocus={onPause}
      onBlur={onResume}
      className={cn(
        'pointer-events-auto flex max-w-md items-center gap-2 rounded-full border border-white/15 bg-lufus-plum py-1.5 pr-1.5 pl-4',
        'font-label text-label-md text-lufus-cream-low shadow-xl',
      )}
    >
      <Icon name={tone.icon} size={18} className={tone.className} />
      <span className="sr-only">{tone.label}: </span>
      <span className="py-1">{toast.message}</span>
      <button
        type="button"
        aria-label="Fechar notificação"
        title="Fechar notificação"
        onClick={onDismiss}
        className="ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors duration-state-change ease-state-change hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}
