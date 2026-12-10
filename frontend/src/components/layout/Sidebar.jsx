import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import { BrandSidebarLockup } from '@/components/brand/BrandLogo'
import SidebarNavItem from '@/components/navigation/SidebarNavItem'
import Avatar from '@/components/ui/Avatar'
import IconButton from '@/components/ui/IconButton'
import { RECURSOS_NAV, areasVisiveis, isNavItemActive } from '@/app/navigation'
import { PATHS } from '@/app/paths'
import { cn } from '@/lib/cn'

/**
 * Barra lateral da aplicação (nova proposta visual: fundo ameixa).
 * O menu principal exibe só as áreas que o usuário pode acessar (PA-12); o
 * grupo Recursos (Wiki e Ajuda) fica abaixo dele. No rodapé, a identificação
 * do usuário (nome, perfil de acesso e função), que leva a Meu Perfil.
 * O horário comercial do SLA fica no rodapé das páginas (AppShell).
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
          'fixed inset-y-0 left-0 z-50 w-sidebar-width shrink-0 flex-col justify-between overflow-y-auto border-r border-lufus-plum-soft bg-lufus-plum text-lufus-offwhite',
          'lg:static lg:flex',
          open ? 'flex' : 'hidden',
        )}
      >
        <div className="flex flex-col gap-4 p-gutter-lg">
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

        <IdentificacaoUsuario user={user} ativo={pathname === PATHS.meuPerfil} onClick={onClose} />
      </aside>
    </>
  )
}

/**
 * Rodapé da barra lateral: avatar, nome e "perfil de acesso · função".
 * Quando a função já começa pelo nome do perfil (ex.: Administrador, ou
 * "Supervisor • Infraestrutura & Redes"), o perfil não é repetido.
 * A descrição ocupa até duas linhas; o texto completo fica na dica.
 */
function IdentificacaoUsuario({ user, ativo, onClick }) {
  const perfil = user.perfisNomes?.join(', ')
  const repetido = perfil && user.subtitle?.startsWith(perfil)
  const descricao = [repetido ? null : perfil, user.subtitle].filter(Boolean).join(' · ')
  return (
    <div className="mt-6 border-t border-lufus-plum-soft p-gutter-md">
      <Link
        to={PATHS.meuPerfil}
        aria-current={ativo ? 'page' : undefined}
        onClick={onClick}
        title={descricao ? `${user.name} — ${descricao}` : user.name}
        className="flex items-center gap-gutter-md rounded-md px-2 py-1.5 transition-colors duration-state-change ease-state-change hover:bg-lufus-plum-soft focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none"
      >
        <Avatar name={user.name} src={user.avatar} size="sm" tone="dark" />
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate font-label text-label-md text-lufus-offwhite">{user.name}</span>
          {descricao && (
            <span className="line-clamp-2 font-label text-label-sm text-lufus-sand">
              {descricao}
            </span>
          )}
        </span>
      </Link>
    </div>
  )
}

/** Grupo de itens da barra lateral, com o rótulo em caixa alta dos protótipos. */
function GrupoNavegacao({ rotulo, ariaLabel, children }) {
  return (
    <nav aria-label={ariaLabel} className="flex flex-col gap-gutter-xs">
      <span className="mb-1 px-2.5 font-label text-label-sm tracking-wider text-lufus-sand/80 uppercase">
        {rotulo}
      </span>
      <ul className="flex flex-col gap-1">{children}</ul>
    </nav>
  )
}
