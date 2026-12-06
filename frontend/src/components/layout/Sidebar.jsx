import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import { BrandSidebarLockup } from '@/components/brand/BrandLogo'
import SidebarNavItem from '@/components/navigation/SidebarNavItem'
import IconButton from '@/components/ui/IconButton'
import { LOCKED_HINTS, canAccessArea } from '@/app/access'
import { MAIN_NAV, isNavItemActive } from '@/app/navigation'
import { cn } from '@/lib/cn'

/**
 * Barra lateral da aplicação (estrutura das telas internas dos protótipos).
 * Em telas largas fica fixa na janela; abaixo de `lg` vira gaveta sobre o
 * conteúdo, com fundo escurecido, botão de fechar e fechamento por Esc.
 */
export default function Sidebar({ user, open, onClose }) {
  const { pathname } = useLocation()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKeyDown = (event) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn('fixed inset-0 z-40 bg-black/50 lg:hidden', open ? 'block' : 'hidden')}
      />
      <aside
        id="app-sidebar"
        aria-label="Navegação principal"
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-sidebar-width shrink-0 flex-col justify-between overflow-y-auto p-gutter-lg text-white',
          'max-lg:bg-eclipse-obsidian lg:static lg:flex',
          open ? 'flex' : 'hidden',
        )}
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-gutter-md px-2 pt-2">
            <BrandSidebarLockup />
            <IconButton
              ref={closeRef}
              icon="close"
              label="Fechar menu"
              variant="dark"
              onClick={onClose}
              className="lg:hidden"
            />
          </div>

          <nav aria-label="Menu do sistema" className="flex flex-col gap-gutter-xs">
            <span className="mb-1 px-2.5 font-label text-label-sm tracking-wider text-white/65 uppercase">
              Navegação
            </span>
            <ul className="flex flex-col gap-1.5">
              {MAIN_NAV.map((item) => (
                <li key={item.area}>
                  <SidebarNavItem
                    as={Link}
                    to={item.to}
                    icon={item.icon}
                    label={item.label}
                    active={isNavItemActive(item, pathname)}
                    locked={!canAccessArea(user, item.area)}
                    lockedHint={LOCKED_HINTS[item.area]}
                    onClick={onClose}
                  />
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-6 rounded-md border border-white/10 bg-white/5 px-2.5 py-3">
          <span className="block font-label text-label-sm text-white/70">
            Horário comercial SLA
          </span>
          <span className="mt-0.5 block font-mono text-mono-sm text-white/90">
            Seg–Sex • 08h às 18h
          </span>
        </div>
      </aside>
    </>
  )
}
