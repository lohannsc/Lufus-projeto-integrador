import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import IconButton from './IconButton'
import { cn } from '@/lib/cn'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// Padrão único do painel: raio 16px e padding 28px (20px em telas estreitas); só a largura varia.
const PADRAO = 'rounded-[16px] p-5 sm:p-[28px]'
const tamanhos = {
  sm: `max-w-sm ${PADRAO}`,
  md: `max-w-md ${PADRAO}`,
  lg: `max-w-lg ${PADRAO}`,
  xl: `max-w-2xl ${PADRAO}`,
  conta: `max-w-[520px] ${PADRAO}`,
  alocacao: `max-w-[540px] ${PADRAO}`,
  detalhe: `max-w-[780px] ${PADRAO}`,
}

// Modais abertos, do mais antigo ao mais recente: só o de cima responde ao teclado.
const abertos = []

/** Rodapé padrão dos modais: filete acima e ações à direita (cancelar, depois confirmar). */
export function ModalRodape({ children }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-lufus-sand pt-4">
      {children}
    </div>
  )
}

/**
 * Diálogo modal no padrão dos protótipos: fundo obsidiana translúcido,
 * painel branco com raio 16px e sombra forte.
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

    const instancia = {}
    abertos.push(instancia)

    function onKeyDown(event) {
      if (abertos.at(-1) !== instancia) return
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
      abertos.splice(abertos.indexOf(instancia), 1)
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
          'flex max-h-[calc(100vh-2rem)] w-full flex-col gap-4 overflow-y-auto border border-[#eae4ee]',
          'bg-light-surface-container-lowest shadow-2xl focus:outline-none',
          tamanhos[size],
        )}
      >
        <div data-modal-header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {/* Título de modal: mesma medida do H1 (22px) na tabela oficial. */}
            <h2 id={titleId} className="font-headline text-headline-md text-lufus-plum">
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
        {footer && <ModalRodape>{footer}</ModalRodape>}
      </div>
    </div>,
    document.body,
  )
}
