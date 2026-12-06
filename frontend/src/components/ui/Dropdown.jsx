import { useEffect, useId, useRef, useState } from 'react'
import Icon from './Icon'
import { cn } from '@/lib/cn'

/**
 * Menu suspenso (padrão do menu da conta nos protótipos).
 *
 * - `trigger`: conteúdo do botão que abre o menu.
 * - `items`: [{ label, icon, onClick, tone: 'danger' }] ou { divider: true }.
 * - `align`: 'right' (padrão) | 'left'.
 *
 * Teclado: Enter/Espaço/↓ abrem; ↑/↓ navegam; Esc fecha e devolve o foco.
 */
export default function Dropdown({
  trigger,
  label,
  items,
  align = 'right',
  triggerClassName,
  className,
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const menuRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    menuRef.current?.querySelector('[role="menuitem"]')?.focus()

    function onPointer(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    return () => document.removeEventListener('mousedown', onPointer)
  }, [open])

  function close() {
    setOpen(false)
    buttonRef.current?.focus()
  }

  function onMenuKeyDown(event) {
    const options = [...menuRef.current.querySelectorAll('[role="menuitem"]')]
    const index = options.indexOf(document.activeElement)
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      options[(index + 1) % options.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      options[(index - 1 + options.length) % options.length]?.focus()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className={cn('relative inline-block', className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={label}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => event.key === 'ArrowDown' && (event.preventDefault(), setOpen(true))}
        className={cn(
          'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
          triggerClassName,
        )}
      >
        {trigger}
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          onKeyDown={onMenuKeyDown}
          className={cn(
            'absolute z-30 mt-2 w-48 rounded-md border border-light-outline-variant bg-light-surface-container-lowest py-1.5 shadow-lg',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {items.map((item, index) =>
            item.divider ? (
              <div
                key={`divider-${index}`}
                role="separator"
                className="my-1 border-t border-light-outline-variant"
              />
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  setOpen(false)
                  item.onClick?.()
                }}
                className={cn(
                  'flex w-full items-center gap-gutter-sm px-4 py-2 text-left font-body text-body-sm focus:outline-none',
                  item.tone === 'danger'
                    ? 'text-light-error hover:bg-light-error-container/40 focus:bg-light-error-container/40'
                    : 'text-light-on-surface hover:bg-light-surface-container-low focus:bg-light-surface-container-low',
                )}
              >
                {item.icon && (
                  <Icon
                    name={item.icon}
                    size={20}
                    className={item.tone === 'danger' ? undefined : 'text-light-on-surface-variant'}
                  />
                )}
                {item.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}
