import { useCallback, useState } from 'react'
import { Link, Outlet, useLocation, useMatches, useNavigate } from 'react-router'
import { AdministracaoIcon, BrandGradientDefs } from '@/components/brand/NavIcons'
import { MAIN_NAV, RECURSOS_NAV, isNavItemActive } from '@/app/navigation'
import { PATHS } from '@/app/paths'
import { AplicarPaginaInicial } from '@/app/preferencias/AplicarPreferencias'
import { encerrarEntrada } from '@/app/preferencias/preferencias'
import { useSession } from '@/app/session/session-context'
import Icon from '@/components/ui/Icon'
import EclipseCanvas from './EclipseCanvas'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import PostgrestStatus from './PostgrestStatus'

/**
 * Estrutura das telas internas: fundo Eclipse, janela com moldura luminosa,
 * barra lateral e área de trabalho clara. A área de trabalho não usa mais o
 * zoom de 85% dos protótipos antigos: a escala tipográfica aprovada
 * (decisoes-tipografia.txt) vale em tamanho real.
 * A janela ocupa quase toda a largura disponível (até 1680 px), com margem
 * externa reduzida, para aproveitar a área útil das telas operacionais (VIS-02).
 *
 * Título e subtítulo vêm do `handle` da rota ativa; `title` pode ser uma
 * função que recebe o usuário (ex.: "Visão Geral — Gerente"); `back` pode ser
 * uma função que recebe o usuário e a localização atual.
 * `Cabecalho` / `Acoes`: componentes opcionais da rota para cabeçalhos que
 * dependem dos dados da página (ex.: código, assunto e status do Ticket).
 * No canto inferior direito, o acesso às Configurações pessoais, com o ícone
 * de engrenagem já usado na barra lateral.
 * Nova proposta visual: área de trabalho em creme, cabeçalho em duas faixas
 * (localização + título) e, no rodapé, o horário comercial do SLA.
 */
export default function AppShell() {
  const { user, signOut } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const { pathname } = location
  const [nav, setNav] = useState({ open: false, path: pathname })

  // Fecha a gaveta ao trocar de página (ajuste de estado durante a renderização).
  const navOpen = nav.open && nav.path === pathname
  const openNav = () => setNav({ open: true, path: pathname })
  const closeNav = useCallback(() => setNav((current) => ({ ...current, open: false })), [])

  const handle = useMatches().findLast((match) => match.handle?.title)?.handle ?? {}
  const title = typeof handle.title === 'function' ? handle.title(user) : handle.title
  const subtitle = typeof handle.subtitle === 'function' ? handle.subtitle(user) : handle.subtitle
  // `back` também pode depender da navegação (ex.: retorno de Alterar senha).
  const back = typeof handle.back === 'function' ? handle.back(user, location) : handle.back
  // Área do menu em que a página está, para a localização no cabeçalho.
  const area = [...MAIN_NAV, ...RECURSOS_NAV].find((item) => isNavItemActive(item, pathname))?.label

  async function handleSignOut() {
    encerrarEntrada()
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
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl bg-lufus-cream">
          <Topbar
            area={area}
            title={title}
            subtitle={subtitle}
            back={back}
            Cabecalho={handle.Cabecalho}
            Acoes={handle.Acoes}
            showUser={handle.showUser ?? true}
            user={user}
            navOpen={navOpen}
            onOpenNav={openNav}
            onSignOut={handleSignOut}
          />
          {/* Container das páginas autenticadas: até 1260px, centralizado (Documento Mestre, seção F). */}
          <main className="mx-auto w-full max-w-[1260px] min-w-0 flex-1 px-4 pt-4 pb-5 sm:px-6 lg:px-8 lg:pb-7">
            <PostgrestStatus />
            <Outlet />
          </main>
          <RodapeSla />
        </div>
        {/* Dentro da janela: mesmo contexto de empilhamento do menu em gaveta. */}
        <AcessoConfiguracoes ativo={pathname === PATHS.configuracoes} />
      </div>
      <AplicarPaginaInicial />
    </EclipseCanvas>
  )
}

/**
 * Rodapé das páginas claras: horário comercial usado no cálculo do SLA.
 * Sempre com recuo à direita para não ficar sob o atalho fixo de
 * Configurações (no celular, alinhado à esquerda e quebrando em duas linhas).
 */
function RodapeSla() {
  return (
    <footer className="flex justify-start py-0 pr-20 pb-5 pl-4 sm:justify-end sm:pl-6">
      <p className="inline-flex flex-wrap items-center gap-x-gutter-sm gap-y-0.5 rounded-2xl border border-lufus-sand bg-lufus-offwhite px-3 py-1 shadow-sm sm:rounded-full">
        <Icon name="schedule" size={16} className="text-lufus-violet" />
        <span className="font-label text-label-sm text-lufus-muted">Horário comercial SLA</span>
        <span className="font-mono text-mono-sm text-lufus-plum">Seg–Sex • 08h às 18h</span>
      </p>
    </footer>
  )
}

/**
 * Atalho fixo para Configurações (canto inferior direito), para todo usuário
 * autenticado. Fica dentro da área de trabalho (afastado da moldura da janela)
 * e abaixo do fundo escurecido do menu em telas estreitas (z-30 < z-40).
 */
function AcessoConfiguracoes({ ativo }) {
  return (
    <Link
      to={PATHS.configuracoes}
      aria-label="Configurações"
      title="Configurações"
      aria-current={ativo ? 'page' : undefined}
      className="fixed right-5 bottom-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-eclipse-obsidian text-white shadow-2xl transition-colors duration-state-change ease-state-change hover:bg-eclipse-obsidian/90 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none sm:right-8 sm:bottom-8 lg:right-9 lg:bottom-9"
    >
      <span className={ativo ? 'eclipse-icon-glow' : undefined}>
        <AdministracaoIcon active={ativo} />
      </span>
    </Link>
  )
}
