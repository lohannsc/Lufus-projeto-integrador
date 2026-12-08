import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import { BrandSidebarLockup } from '@/components/brand/BrandLogo'
import SidebarNavItem from '@/components/navigation/SidebarNavItem'
import IconButton from '@/components/ui/IconButton'
import { RECURSOS_NAV, areasVisiveis, isNavItemActive } from '@/app/navigation'
import { cn } from '@/lib/cn'

/**
 * Barra lateral da aplicação (estrutura das telas internas dos protótipos).
 * O menu principal exibe só as áreas que o usuário pode acessar (PA-12); o
 * grupo Recursos (Wiki e Ajuda) fica abaixo dele e acima do painel de SLA.
 * Ocultar um item não autoriza nem bloqueia nada: os guards das rotas
 * continuam verificando o acesso.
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

          <GrupoNavegacao rotulo="Navegação" ariaLabel="Menu do sistema">
            {areasVisiveis(user).map((item) => (
              <li key={item.area}>
                <SidebarNavItem
                  as={Link}
                  to={item.to}
                  icon={item.icon}
                  label={item.label}
                  active={isNavItemActive(item, pathname)}
                  onClick={onClose}
                />
              </li>
            ))}
          </GrupoNavegacao>

          <GrupoNavegacao rotulo="Recursos" ariaLabel="Recursos">
            {RECURSOS_NAV.map((item) => (
              <li key={item.id}>
                <SidebarNavItem
                  as={Link}
                  to={item.to}
                  icon={item.icon}
                  label={item.label}
                  active={isNavItemActive(item, pathname)}
                  onClick={onClose}
                />
              </li>
            ))}
          </GrupoNavegacao>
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

/** Grupo de itens da barra lateral, com o rótulo em caixa alta dos protótipos. */
function GrupoNavegacao({ rotulo, ariaLabel, children }) {
  return (
    <nav aria-label={ariaLabel} className="flex flex-col gap-gutter-xs">
      <span className="mb-1 px-2.5 font-label text-label-sm tracking-wider text-white/65 uppercase">
        {rotulo}
      </span>
      <ul className="flex flex-col gap-1.5">{children}</ul>
    </nav>
  )
}
