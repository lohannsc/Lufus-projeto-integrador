import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { ToastContext } from './toast-context'
import { cn } from '@/lib/cn'

const DURATION = 3200 // mesmo tempo dos protótipos

const tones = {
  success: { icon: 'check_circle', className: 'text-eclipse-teal' },
  error: { icon: 'error', className: 'text-eclipse-coral' },
  info: { icon: 'info', className: 'text-eclipse-amber' },
}

/** Notificação em pílula obsidiana no canto superior direito. */
export default function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  const show = useCallback((message, { tone = 'success' } = {}) => {
    clearTimeout(timer.current)
    setToast({ message, tone, key: Date.now() })
    timer.current = setTimeout(() => setToast(null), DURATION)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  const tone = toast ? (tones[toast.tone] ?? tones.success) : null

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed top-6 right-6 z-[60]"
      >
        {toast && (
          <div
            key={toast.key}
            className={cn(
              'flex items-center gap-2 rounded-full border border-white/20 bg-eclipse-obsidian px-5 py-3',
              'font-label text-label-md text-white shadow-xl',
            )}
          >
            <Icon name={tone.icon} size={18} className={tone.className} />
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
