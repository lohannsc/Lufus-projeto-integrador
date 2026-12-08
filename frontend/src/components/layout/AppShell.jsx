import { useCallback, useState } from 'react'
import { Outlet, useLocation, useMatches, useNavigate } from 'react-router'
import { BrandGradientDefs } from '@/components/brand/NavIcons'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import EclipseCanvas from './EclipseCanvas'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import PostgrestStatus from './PostgrestStatus'

/**
 * Estrutura das telas internas: fundo Eclipse, janela com moldura luminosa,
 * barra lateral e área de trabalho clara (com a escala de 85% dos protótipos).
 * A janela ocupa quase toda a largura disponível (até 1680 px), com margem
 * externa reduzida, para aproveitar a área útil das telas operacionais (VIS-02).
 *
 * Título e subtítulo vêm do `handle` da rota ativa; `title` pode ser uma
 * função que recebe o usuário (ex.: "Visão Geral — Gerente").
 * `Cabecalho` / `Acoes`: componentes opcionais da rota para cabeçalhos que
 * dependem dos dados da página (ex.: código, assunto e status do Ticket).
 */
export default function AppShell() {
  const { user, signOut } = useSession()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [nav, setNav] = useState({ open: false, path: pathname })

  // Fecha a gaveta ao trocar de página (ajuste de estado durante a renderização).
  const navOpen = nav.open && nav.path === pathname
  const openNav = () => setNav({ open: true, path: pathname })
  const closeNav = useCallback(() => setNav((current) => ({ ...current, open: false })), [])

  const handle = useMatches().findLast((match) => match.handle?.title)?.handle ?? {}
  const title = typeof handle.title === 'function' ? handle.title(user) : handle.title
  const subtitle = typeof handle.subtitle === 'function' ? handle.subtitle(user) : handle.subtitle

  async function handleSignOut() {
    try { await signOut() } catch (e) { window.alert(`Sessão local encerrada, mas não foi possível confirmar revogação: ${e.message}`) }
    navigate(PATHS.login, { replace: true })
  }

  return (
    <EclipseCanvas className="flex items-center justify-center p-2 sm:p-4 lg:p-5">
      <title>{title ? `${title} · Lufus Helpdesk` : 'Lufus Helpdesk'}</title>
      {/* Gradientes usados pelos ícones ativos da barra lateral. */}
      <BrandGradientDefs />
      <div className="relative z-10 flex min-h-[calc(100vh-1rem)] w-full max-w-[1680px] overflow-hidden rounded-xl luminous-ring-frame shadow-2xl sm:min-h-[calc(100vh-2rem)] lg:min-h-[calc(100vh-2.5rem)]">
        <Sidebar user={user} open={navOpen} onClose={closeNav} />
        <div className="flex min-w-0 flex-1 workspace-scale flex-col overflow-hidden rounded-xl bg-light-surface">
          <Topbar
            title={title}
            subtitle={subtitle}
            back={handle.back}
            Cabecalho={handle.Cabecalho}
            Acoes={handle.Acoes}
            showUser={handle.showUser ?? true}
            user={user}
            navOpen={navOpen}
            onOpenNav={openNav}
            onSignOut={handleSignOut}
          />
          <main className="flex-1 p-5">
            <PostgrestStatus />
            <Outlet />
          </main>
        </div>
      </div>
    </EclipseCanvas>
  )
}
