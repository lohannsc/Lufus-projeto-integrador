import logo from '@/assets/brand/logo-lufus-transparent.png'
import { cn } from '@/lib/cn'

/*
 * Logo do Lufus Helpdesk — duas versões em src/assets/brand:
 * - logo-lufus-dark.png: espiral sobre fundo preto. Usada nos emblemas da marca
 *   (bolinha da barra lateral, login e Design System), sempre sobre o círculo
 *   obsidiana (#141016, `bg-eclipse-obsidian`);
 * - logo-lufus-transparent.png: espiral sem fundo. Copiada para
 *   public/favicon-lufus.png e usada como favicon (index.html).
 */

const markVariants = {
  // Barra lateral e Design System: círculo obsidiana.
  light: 'h-9 w-9 border-white/15 bg-eclipse-obsidian',
  // Cartão da Sessão expirada: círculo obsidiana maior.
  dark: 'h-10 w-10 border-white/15 bg-eclipse-obsidian',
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
      <img src={logo} alt="Logo Lufus Helpdesk" className="h-full w-full object-cover" />
    </span>
  )
}

/*
 * Tipografia dos lockups (13/12/2026): Bebas Neue (`font-brand text-brand`,
 * 28px, letter-spacing 0.06em) somente na palavra LUFUS; "Helpdesk" usa
 * Plus Jakarta Sans (`font-label`). Nunca aplicar Bebas Neue à expressão inteira.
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
      {/* Emblema sobre o quadrado obsidiana da identidade (raio 16px); a arte preenche o quadrado. */}
      <span
        className="flex h-[124px] w-[124px] items-center justify-center overflow-hidden rounded-[16px] bg-eclipse-obsidian"
        style={{ boxShadow: '0 8px 20px rgba(20, 16, 22, 0.22)' }}
      >
        <img src={logo} alt="Logo Lufus Helpdesk" className="h-full w-full object-cover" />
      </span>
      {/* LUFUS (Bebas Neue 32px) e Helpdesk (Plus Jakarta Sans 600 16px) na mesma linha de base. */}
      <span className="flex items-baseline justify-center gap-2">
        <span className="font-brand text-brand leading-none tracking-[0.06em] text-light-on-surface uppercase">
          Lufus
        </span>
        <span className="font-label text-[16px] leading-none font-semibold text-light-on-surface-variant">
          Helpdesk
        </span>
      </span>
    </div>
  )
}
