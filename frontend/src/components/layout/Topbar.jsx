import { Link } from 'react-router'
import UserChip from '@/components/navigation/UserChip'
import Breadcrumb from '@/components/ui/Breadcrumb'
import Button from '@/components/ui/Button'
import IconButton from '@/components/ui/IconButton'
import { PATHS } from '@/app/paths'

/**
 * Cabeçalho das telas internas: botão do menu (abaixo de `lg`), título e
 * subtítulo da página, identificação do usuário (leva a Meu Perfil) e "Sair".
 * `back`: { label, to } — trilha de retorno acima do título (ex.: Alterar senha).
 * `showUser`: o protótipo de Alteração de senha não exibe a identificação.
 * `Cabecalho`: substitui o bloco de título quando ele depende dos dados da
 * página (Detalhes do Ticket); `Acoes`: botões da página antes da identificação.
 */
export default function Topbar({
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
    <header className="relative z-10 flex flex-wrap items-center justify-between gap-gutter-lg border-b border-light-outline-variant bg-light-surface-container-lowest px-6 py-3.5 shadow-header">
      <div className="flex items-center gap-gutter-md">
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
        {Cabecalho ? (
          <Cabecalho />
        ) : (
          <div className={back ? 'flex flex-col gap-1' : undefined}>
            {back && <Breadcrumb back={{ ...back, as: Link }} current={back.current} />}
            <h1 className="font-headline text-headline-md text-light-on-surface">{title}</h1>
            {subtitle && (
              <p className="font-body text-body-sm text-light-on-surface-variant">{subtitle}</p>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-gutter-md">
        {Acoes && <Acoes />}
        {showUser && (
          <UserChip
            as={Link}
            to={PATHS.meuPerfil}
            variant="outlined"
            name={user.name}
            subtitle={user.subtitle}
            avatarSrc={user.avatar}
            className="focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none active:scale-[0.99]"
          />
        )}
        <Button variant="secondary" size="sm" onClick={onSignOut}>
          Sair
        </Button>
      </div>
    </header>
  )
}
