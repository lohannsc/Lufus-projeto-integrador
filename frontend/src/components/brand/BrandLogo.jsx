import logo from '@/assets/brand/logo.png'
import { cn } from '@/lib/cn'

/*
 * Logo do Lufus Helpdesk.
 *
 * LIMITAÇÃO REGISTRADA: o arquivo disponível (references/logo/logo.png) é RGB
 * sem transparência, com fundo preto. Os protótipos o exibem sobre fundo claro.
 * O desenho não foi alterado; aguarda-se um asset com fundo transparente.
 */

const markVariants = {
  // Barra lateral: círculo claro.
  light: 'h-9 w-9 border-white/25 bg-light-surface p-1.5',
  // Cartão da Sessão expirada: círculo obsidiana.
  dark: 'h-10 w-10 border-white/15 bg-eclipse-obsidian p-1',
}

/** Marca circular: logo dentro de um círculo (`variant`: light | dark). */
export function BrandMark({ variant = 'light', className }) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full border shadow-md',
        markVariants[variant],
        className,
      )}
    >
      <img src={logo} alt="Logo Lufus Helpdesk" className="h-full w-full object-contain" />
    </span>
  )
}

/*
 * Tipografia dos lockups (13/12/2026): Bebas Neue (`font-brand text-brand`,
 * 28px, letter-spacing 0.06em) somente na palavra LUFUS; "Helpdesk" usa
 * Radio Canada Big (`font-label`). Nunca aplicar Bebas Neue à expressão inteira.
 */

/** Marca + nome usados no topo da barra lateral ("LUFUS / Helpdesk"). */
export function BrandSidebarLockup({ className }) {
  return (
    <div className={cn('flex items-center gap-gutter-md', className)}>
      <BrandMark />
      <div className="flex flex-col leading-tight">
        <span className="font-brand text-brand text-white uppercase">Lufus</span>
        <span className="font-label text-label-md text-white/70">Helpdesk</span>
      </div>
    </div>
  )
}

/** Logo grande com o nome (painel claro das telas de autenticação). */
export function BrandHero({ className }) {
  return (
    <div className={cn('flex flex-col items-center gap-5 text-center', className)}>
      <img
        src={logo}
        alt="Logo Lufus Helpdesk"
        className="h-32 w-32 object-contain"
        style={{ filter: 'drop-shadow(0 8px 20px rgba(20, 16, 22, 0.22))' }}
      />
      <span className="flex items-baseline gap-2 text-light-on-surface">
        <span className="font-brand text-brand uppercase">Lufus</span>
        <span className="font-label text-title-md">Helpdesk</span>
      </span>
    </div>
  )
}
