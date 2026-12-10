import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import IconButton from './IconButton'
import { cn } from '@/lib/cn'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

const widths = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-2xl' }

/**
 * Diálogo modal no padrão dos protótipos: fundo obsidiana translúcido,
 * painel branco com raio `xl` e sombra forte.
 * Fecha com Esc, clique fora ou botão de fechar; mantém o foco dentro do painel
 * e devolve o foco ao elemento de origem ao fechar.
 */
export default function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  children,
}) {
  const titleId = useId()
  const descId = useId()
  const panelRef = useRef(null)
  // Ref evita reexecutar o efeito (e roubar o foco) quando o pai recria onClose.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement
    const panel = panelRef.current
    // Foco inicial no primeiro controle do conteúdo; se não houver, no botão de fechar.
    const focusables = [...(panel?.querySelectorAll(FOCUSABLE) ?? [])]
    const first = focusables.find((el) => !el.closest('[data-modal-header]')) ?? focusables[0]
    ;(first ?? panel)?.focus()

    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current?.()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const items = [...panel.querySelectorAll(FOCUSABLE)]
      if (items.length === 0) return
      const firstItem = items[0]
      const lastItem = items[items.length - 1]
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault()
        lastItem.focus()
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault()
        firstItem.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-eclipse-obsidian/65 p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          'flex max-h-[calc(100vh-2rem)] w-full flex-col gap-4 overflow-y-auto rounded-xl border border-light-outline-variant',
          'bg-light-surface-container-lowest p-5 shadow-2xl focus:outline-none sm:p-6',
          widths[size],
        )}
      >
        <div data-modal-header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {/* Título de modal = H2 (18px) na escala tipográfica aprovada. */}
            <h2 id={titleId} className="font-headline text-headline-sm text-lufus-plum">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                {description}
              </p>
            )}
          </div>
          <IconButton icon="close" label="Fechar" onClick={onClose} />
        </div>
        {children}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-lufus-sand pt-4">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
