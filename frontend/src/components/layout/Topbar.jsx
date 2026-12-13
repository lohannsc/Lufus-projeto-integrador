import { Link } from 'react-router'
import UserChip from '@/components/navigation/UserChip'
import Breadcrumb from '@/components/ui/Breadcrumb'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import IconButton from '@/components/ui/IconButton'
import { PATHS } from '@/app/paths'

/**
 * Cabeçalho das telas internas (nova proposta visual), em duas faixas:
 * 1. Barra superior clara: botão do menu (abaixo de `lg`), localização
 *    ("Área › Página"), identificação do usuário (leva a Meu Perfil) e "Sair".
 * 2. Título da página sobre o fundo creme: trilha de retorno, título,
 *    subtítulo e ações da página.
 * `area`: nome da área do menu em que a página está (pode faltar, ex.: Conta).
 * `back`: { label, to } — trilha de retorno acima do título (ex.: Alterar senha).
 * `showUser`: o protótipo de Alteração de senha não exibe a identificação.
 * `Cabecalho`: substitui o bloco de título quando ele depende dos dados da
 * página (Detalhes do Ticket); `Acoes`: botões da página, à direita do título.
 * Cabeçalhos com `integraAcoes` (CabecalhoDetalhes, em três níveis) recebem as
 * ações pela prop `acoes` e as posicionam no nível 1, alinhadas ao título.
 * A faixa do título usa o mesmo container de até 1260px do conteúdo.
 */
export default function Topbar({
  area,
  title,
  subtitle,
  back,
  Cabecalho,
  Acoes,
  showUser = true,
  user,
  navOpen,
  onOpenNav,
  onSignOut,
}) {
  return (
    <header className="relative z-10 flex flex-col">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-gutter-lg gap-y-2 border-b border-lufus-sand bg-lufus-offwhite px-4 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-gutter-md">
          <IconButton
            icon="menu"
            label="Abrir menu de navegação"
            variant="outline"
            size="md"
            aria-controls="app-sidebar"
            aria-expanded={navOpen}
            onClick={onOpenNav}
            className="lg:hidden"
          />
          <Localizacao area={area} pagina={title} />
        </div>

        {/* No celular, ocupa a segunda linha: o nome encurta em vez de empurrar "Sair". */}
        <div className="flex min-w-0 items-center gap-gutter-md max-sm:w-full max-sm:justify-between">
          {showUser && (
            <UserChip
              as={Link}
              to={PATHS.meuPerfil}
              variant="outlined"
              name={user.name}
              subtitle={user.subtitle}
              avatarSrc={user.avatar}
              title={[user.name, user.subtitle].filter(Boolean).join(' — ')}
              className="min-w-0 focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none active:scale-[0.99]"
            />
          )}
          <Button variant="secondary" size="sm" onClick={onSignOut}>
            Sair
          </Button>
        </div>
      </div>

      {/* Mesmo container de até 1260px do conteúdo da página (AppShell). */}
      <div className="mx-auto flex w-full max-w-[1260px] flex-wrap items-start justify-between gap-gutter-lg px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
        {Cabecalho?.integraAcoes ? (
          // Cabeçalho de detalhe em três níveis: as ações ficam no nível 1, ao lado do título.
          <Cabecalho acoes={Acoes ? <Acoes /> : null} />
        ) : Cabecalho ? (
          <Cabecalho />
        ) : (
          <div className="flex max-w-full min-w-0 flex-col gap-1">
            {back && <Breadcrumb back={{ ...back, as: Link }} current={back.current} />}
            <h1 className="font-headline text-headline-md text-lufus-plum">{title}</h1>
            {subtitle && <p className="font-body text-body-sm text-lufus-muted">{subtitle}</p>}
          </div>
        )}
        {Acoes && !Cabecalho?.integraAcoes && (
          <div className="flex max-w-full flex-wrap items-center gap-gutter-md">
            <Acoes />
          </div>
        )}
      </div>
    </header>
  )
}

/** Localização da página na barra superior: "Área › Página" (texto, sem links). */
function Localizacao({ area, pagina }) {
  if (!pagina) return null
  return (
    <p className="flex min-w-0 items-center gap-gutter-xs font-body text-body-sm text-lufus-muted">
      {area && area !== pagina && (
        <>
          <span className="truncate">{area}</span>
          <Icon name="chevron_right" size={16} />
        </>
      )}
      <span className="truncate font-label text-label-md text-lufus-plum">{pagina}</span>
    </p>
  )
}
