import logo from '@/assets/brand/logo-lufus-transparent.png'
import { cn } from '@/lib/cn'

/*
 * Logo do Lufus Helpdesk — duas versões em src/assets/brand:
 * - logo-lufus-dark.png: espiral sobre fundo preto. Arte original, guardada como referência;
 * - logo-lufus-transparent.png: espiral sem fundo, usada em toda a interface:
 *   solta nos painéis claros (login e telas Eclipse) e no círculo claro da
 *   barra lateral. Copiada para public/favicon-lufus.png (favicon).
 */

/** Marca circular: espiral centralizada em um círculo claro de 36px. */
export function BrandMark({ className }) {
  return (
    <span
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-light-surface p-1.5 shadow-md',
        className,
      )}
    >
      <img src={logo} alt="Logo Lufus Helpdesk" className="h-full w-full object-contain" />
    </span>
  )
}

/*
 * Nome da marca no login e nas telas Eclipse: "LUFUS HELPDESK" em um único
 * estilo, como em references/html/login_eclipse_split/code.html (caixa alta,
 * altura 1 e letter-spacing 0.05em), em Bebas Neue.
 */
const NOME = 'font-brand text-brand uppercase'

/**
 * Marca + nome no topo da barra lateral, empilhados ("Lufus" / "Helpdesk"), como
 * em references/html/administra_o_equipes/code.html.
 */
export function BrandSidebarLockup({ className }) {
  return (
    <div className={cn('flex items-center gap-gutter-md', className)}>
      <BrandMark />
      <div className="flex flex-col leading-tight">
        <span className="font-title text-title-lg text-white">Lufus</span>
        <span className="font-label text-label-md text-white/70">Helpdesk</span>
      </div>
    </div>
  )
}

/** Marca + nome em uma linha, para os painéis claros das telas Eclipse. */
export function BrandInlineLockup({ className }) {
  return (
    <div className={cn('flex items-center justify-center gap-2.5', className)}>
      <img src={logo} alt="Logo Lufus Helpdesk" className="h-10 w-10 object-contain" />
      <span className={cn(NOME, 'whitespace-nowrap text-light-on-surface')}>Lufus Helpdesk</span>
    </div>
  )
}

/**
 * Logo grande com o nome (painel claro do login). A espiral tem os 124px de
 * references/imagens/login_eclipse_split_png/screen.png; o nome usa os
 * 37,6px (2.35rem) do code.html.
 */
export function BrandHero({ className }) {
  return (
    <div className={cn('flex flex-col items-center gap-5 text-center', className)}>
      {/* Espiral solta sobre o alabastro, só com a sombra suave da referência. */}
      <img
        src={logo}
        alt="Logo Lufus Helpdesk"
        className="w-[124px]"
        style={{ filter: 'drop-shadow(0 8px 12px rgba(20, 16, 22, 0.16))' }}
      />
      <span className="font-brand text-[37.6px] leading-none tracking-[0.05em] whitespace-nowrap text-light-on-surface uppercase">
        Lufus Helpdesk
      </span>
    </div>
  )
}
