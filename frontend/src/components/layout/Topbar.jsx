import { Link } from 'react-router'
import UserChip from '@/components/navigation/UserChip'
import Icon from '@/components/ui/Icon'
import IconButton from '@/components/ui/IconButton'
import { PATHS } from '@/app/paths'
import { cn } from '@/lib/cn'

/**
 * Cabeçalho das telas internas, em faixa única na mesma
 * superfície do conteúdo: botão do menu
 * (abaixo de `lg`), nome da página com o subtítulo, identificação do usuário
 * (leva a Meu Perfil) e "Sair", como em references/imagens/demandas_minha_fila_de_demandas_png.
 *
 * - Entrada de um módulo (`raiz`) ou página sem área: só o nome (H1). Na Visão
 *   Geral, o nome é a saudação "Oi, {Nome}".
 * - Página interna: trilha "Área › Página", em que a página é o H1.
 * - `tituloNoConteudo`: o H1 e o subtítulo ficam no topo do conteúdo
 *   (Fila da equipe e páginas de detalhe); aqui aparece só a trilha.
 * `Localizacao`: componente com o nome da página quando ele depende dos dados
 *   (ex.: o código do Ticket em "Consulta › TK-2493").
 * `localizacao`: texto da trilha quando difere do título (ex.: Fila da equipe).
 * `back`: { label, to } — primeiro nível da trilha como link de retorno
 *   (ex.: Alterar senha).
 * `showUser`: o protótipo de Alteração de senha não exibe a identificação.
 */
export default function Topbar({
  area,
  raiz = false,
  localizacao,
  Localizacao: LocalizacaoDaPagina,
  title,
  subtitle,
  back,
  tituloNoConteudo = false,
  showUser = true,
  user,
  navOpen,
  onOpenNav,
  onSignOut,
}) {
  return (
    <header className="relative z-10 flex min-h-14 flex-wrap items-center justify-between gap-x-gutter-lg gap-y-2 border-b border-[#eae4ee] px-4 py-3 sm:px-6">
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
        <div className="flex min-w-0 flex-col gap-0.5">
          <NomeDaPagina
            area={raiz ? undefined : area}
            back={back}
            title={title}
            pagina={LocalizacaoDaPagina ? <LocalizacaoDaPagina /> : (localizacao ?? title)}
            como={tituloNoConteudo ? 'span' : 'h1'}
          />
          {subtitle && !tituloNoConteudo && (
            <p className="font-body text-subtitle text-light-on-surface-variant">{subtitle}</p>
          )}
        </div>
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
        {/* Mesma altura e acabamento da pílula do usuário. */}
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex h-[42px] shrink-0 items-center gap-2 rounded-full border border-[#e2dae8] bg-light-surface-container-lowest px-4 font-label text-[calc(13px*var(--escala-texto))] leading-none font-semibold text-light-on-surface shadow-[0_1px_4px_rgba(40,12,26,0.08)] transition-all duration-state-change ease-state-change hover:border-light-primary/35 hover:bg-[#fdf2f0] hover:text-light-primary focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none active:scale-[0.99]"
        >
          <Icon name="logout" size={16} />
          Sair
        </button>
      </div>
    </header>
  )
}

/** Nome da página, precedido da área (ou do link de retorno) nas páginas internas. */
function NomeDaPagina({ area, back, title, pagina, como: Elemento }) {
  // "Administração — Usuários" já traz a área no título: na trilha fica "Usuários".
  const prefixo = `${area} — `
  const nome =
    typeof pagina === 'string' && pagina.startsWith(prefixo) ? pagina.slice(prefixo.length) : pagina
  const atual = (
    <Elemento
      // O nome acessível do H1 continua sendo o título completo da página.
      aria-label={Elemento === 'h1' && nome !== title ? title : undefined}
      className="flex min-w-0 items-center font-headline text-headline-md text-lufus-plum"
    >
      {nome}
    </Elemento>
  )
  if (!back && (!area || area === pagina)) return atual

  const Trilha = back ? 'nav' : 'div'
  const nivel = 'font-label text-label-lg font-medium text-lufus-muted'
  return (
    <Trilha
      {...(back ? { 'aria-label': 'Breadcrumb' } : { role: 'group', 'aria-label': 'Localização' })}
      className="flex min-w-0 flex-wrap items-center gap-x-gutter-xs"
    >
      {back ? (
        <Link
          to={back.to}
          className={cn(
            nivel,
            'inline-flex items-center gap-1 hover:text-lufus-plum focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
          )}
        >
          <Icon name="arrow_back" size={18} />
          {back.label}
        </Link>
      ) : (
        <span className={nivel}>{area}</span>
      )}
      <Icon name="chevron_right" size={18} className="text-lufus-muted" />
      {atual}
    </Trilha>
  )
}
