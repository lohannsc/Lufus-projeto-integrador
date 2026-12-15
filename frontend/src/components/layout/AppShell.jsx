import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useMatches, useNavigate } from 'react-router'
import { AdministracaoIcon, BrandGradientDefs } from '@/components/brand/NavIcons'
import { MAIN_NAV, RECURSOS_NAV, isNavItemActive } from '@/app/navigation'
import { PATHS } from '@/app/paths'
import { AplicarPaginaInicial } from '@/app/preferencias/AplicarPreferencias'
import { encerrarEntrada } from '@/app/preferencias/preferencias'
import { useSession } from '@/app/session/session-context'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import EclipseCanvas from './EclipseCanvas'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import PostgrestStatus from './PostgrestStatus'

/**
 * Estrutura das telas internas: fundo Eclipse, janela com moldura luminosa,
 * barra lateral e área de trabalho clara. A área de trabalho não usa mais o
 * zoom de 85% dos protótipos antigos: a escala tipográfica aprovada
 * (decisoes-tipografia.txt) vale em tamanho real, reduzida por um zoom
 * proporcional de 0.85 no bloco cabeçalho + conteúdo (base compacta v2).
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
 * Nova proposta visual: área de trabalho em superfície clara única, cabeçalho em faixa
 * única (nome da página ou trilha) e, no rodapé, o horário comercial do SLA.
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
  // Opcionais: texto da barra superior e da aba quando diferem do título (ex.: Visão Geral).
  const localizacao =
    typeof handle.localizacao === 'function' ? handle.localizacao(user) : handle.localizacao
  const tituloDocumento = handle.tituloDocumento ?? title
  // `back` também pode depender da navegação (ex.: retorno de Alterar senha).
  const back = typeof handle.back === 'function' ? handle.back(user, location) : handle.back
  // Área do menu em que a página está, para a localização no cabeçalho.
  const itemAtivo = [...MAIN_NAV, ...RECURSOS_NAV].find((item) => isNavItemActive(item, pathname))
  const area = itemAtivo?.label
  // Entrada do módulo: sem trilha na barra superior. A Visão Geral mantém a sua,
  // que informa o papel do usuário (o título é a saudação).
  const raiz = pathname !== PATHS.visaoGeral && pathname === (itemAtivo?.base ?? itemAtivo?.to)

  // Detalhes (cabeçalho com dados) e saudações: o H1 abre o conteúdo, e a barra
  // superior mostra a trilha. Nas demais páginas o H1 fica na própria barra.
  const tituloNoConteudo = Boolean(handle.Cabecalho || handle.localizacao)

  async function handleSignOut() {
    encerrarEntrada()
    try {
      await signOut()
    } catch (e) {
      window.alert(`Sessão local encerrada, mas não foi possível confirmar revogação: ${e.message}`)
    }
    navigate(PATHS.login, { replace: true })
  }

  // A rolagem fica dentro da superfície branca: ao trocar de página, volta ao topo.
  const areaRolagem = useRef(null)
  useEffect(() => {
    if (areaRolagem.current) areaRolagem.current.scrollTop = 0
  }, [pathname])

  return (
    // Moldura travada na altura da janela: só o miolo da superfície branca rola.
    <EclipseCanvas className="flex h-screen items-center justify-center overflow-hidden p-2 sm:p-4 lg:p-5">
      <title>{tituloDocumento ? `${tituloDocumento} · Lufus Helpdesk` : 'Lufus Helpdesk'}</title>
      {/* Gradientes usados pelos ícones ativos da barra lateral. */}
      <BrandGradientDefs />
      <div className="relative z-10 flex h-[calc(100vh-1rem)] w-full max-w-[1680px] overflow-hidden rounded-xl luminous-ring-frame shadow-2xl sm:h-[calc(100vh-2rem)] lg:h-[calc(100vh-2.5rem)]">
        <Sidebar user={user} open={navOpen} onClose={closeNav} />
        {/*
         * Janela clara: superfície única e contínua (#FAF8FB) para cabeçalho,
         * conteúdo e rodapé, sem moldura intermediária. Os cards são brancos.
         */}
        <div className="janela-clara flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg bg-light-surface">
          {/*
           * Área de trabalho clara em escala compacta proporcional (zoom 0.85):
           * cabeçalho e conteúdo reduzem na mesma proporção, sem deformar. A
           * barra lateral escura e o rodapé ficam fora da escala.
           */}
          <div className="flex min-h-0 min-w-0 flex-1 [zoom:0.85] flex-col">
            <Topbar
              area={area}
              raiz={raiz}
              localizacao={localizacao}
              Localizacao={handle.Localizacao}
              title={title}
              subtitle={subtitle}
              back={back}
              tituloNoConteudo={tituloNoConteudo}
              showUser={handle.showUser ?? true}
              user={user}
              navOpen={navOpen}
              onOpenNav={openNav}
              onSignOut={handleSignOut}
            />
            {/* Cabeçalho e rodapé fixos; só o conteúdo rola, até a borda direita da janela. */}
            <main
              ref={areaRolagem}
              className="min-h-0 w-full min-w-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6"
            >
              <PostgrestStatus />
              {tituloNoConteudo && (
                <CabecalhoNoConteudo
                  title={title}
                  subtitle={subtitle}
                  Cabecalho={handle.Cabecalho}
                  Acoes={handle.Acoes}
                />
              )}
              <Outlet />
            </main>
          </div>
          <RodapeSla />
        </div>
        {/* Dentro da janela: mesmo contexto de empilhamento do menu em gaveta. */}
        <AcessoConfiguracoes ativo={pathname === PATHS.configuracoes} />
      </div>
      <AplicarPaginaInicial />
    </EclipseCanvas>
  )
}

/** Título no topo do conteúdo: card do registro (detalhes) ou saudação e subtítulo. */
function CabecalhoNoConteudo({ title, subtitle, Cabecalho, Acoes }) {
  if (Cabecalho) {
    return (
      <Card as="div" className="mb-section">
        <Cabecalho acoes={Acoes ? <Acoes /> : null} />
      </Card>
    )
  }
  return (
    <div className="mb-gutter-lg flex flex-col gap-1">
      <h1 className="font-headline text-headline-md text-lufus-plum">{title}</h1>
      {subtitle && (
        <p className="font-body text-subtitle text-light-on-surface-variant">{subtitle}</p>
      )}
    </div>
  )
}

const LINK_RODAPE =
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-label text-label-sm text-lufus-muted transition-colors hover:text-lufus-plum focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none'

/**
 * Rodapé das páginas claras: links rápidos de Wiki e Ajuda à esquerda e o
 * horário comercial usado no cálculo do SLA à direita. Os links têm nome
 * acessível próprio para não duplicar os itens "Wiki"/"Ajuda" do menu.
 * Sempre com recuo à direita para não ficar sob o atalho fixo de
 * Configurações (no celular, alinhado à esquerda e quebrando em duas linhas).
 */
function RodapeSla() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-[#eae4ee] py-3 pr-20 pl-4 sm:pl-6">
      <nav aria-label="Links do rodapé" className="flex items-center gap-1">
        <Link to={PATHS.wiki} aria-label="Abrir a Wiki" className={LINK_RODAPE}>
          <Icon name="menu_book" size={16} />
          Wiki
        </Link>
        <span aria-hidden="true" className="text-lufus-muted">
          ·
        </span>
        <Link to={PATHS.ajuda} aria-label="Abrir a Ajuda" className={LINK_RODAPE}>
          <Icon name="help_outline" size={16} />
          Ajuda
        </Link>
      </nav>
      <p className="inline-flex flex-wrap items-center gap-x-gutter-sm gap-y-0.5 rounded-2xl border border-[#eae4ee] bg-light-surface-container-lowest px-3 py-1 shadow-sm sm:rounded-full">
        <Icon name="schedule" size={16} className="text-lufus-violet" />
        <span className="font-label text-label-sm text-lufus-muted">Horário comercial SLA</span>
        <span className="font-label text-label-sm text-lufus-plum">
          Seg–Sex • <span className="font-mono text-mono-sm">08h às 18h</span>
        </span>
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
