import Icon from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/**
 * Item da navegação principal (barra lateral escura).
 * Estados (pílulas): ativo (pílula translúcida iluminada + ícone com brilho),
 * padrão (realce suave ao passar o mouse) e
 * bloqueado (cadeado, cursor de bloqueio e, quando houver, dica nativa `title`).
 *
 * `IconComponent` recebe `active` (ex.: VisaoGeralIcon).
 * `as` permite usar o Link/NavLink do roteador na Etapa 3.
 */
export default function SidebarNavItem({
  as: Component = 'a',
  icon: IconComponent,
  label,
  active = false,
  locked = false,
  lockedHint,
  className,
  ...props
}) {
  if (locked) {
    return (
      <span
        aria-disabled="true"
        title={lockedHint}
        className={cn(
          'flex cursor-not-allowed items-center justify-between gap-gutter-sm rounded-full border border-transparent px-2 py-2 text-white/60',
          className,
        )}
      >
        <span className="flex items-center gap-gutter-md">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/60">
            <IconComponent active={false} />
          </span>
          <span className="font-label text-label-lg">{label}</span>
        </span>
        <Icon name="lock" className="pr-1.5 text-white/65" />
        <span className="sr-only">(bloqueado)</span>
      </span>
    )
  }

  return (
    <Component
      aria-current={active ? 'page' : undefined}
      className={cn(
        // Mesma pílula para todos os itens (ativo e hover), qualquer que seja a área.
        'flex w-full items-center gap-gutter-md rounded-full border px-2 py-1.5',
        'transition-colors duration-state-change ease-state-change',
        'focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none',
        active
          ? // Ativo: pílula clara translúcida com borda e brilho suaves.
            'border-white/20 bg-white/[0.12] text-white shadow-[0_0_18px_rgba(255,92,38,0.14),inset_0_1px_0_rgba(255,255,255,0.12)]'
          : 'border-transparent text-white/80 hover:border-white/10 hover:bg-white/[0.06] hover:text-white',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          // Bolha do ícone idêntica em todos os itens; o ativo só ganha o brilho.
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10',
          active ? 'text-white eclipse-icon-glow' : 'text-white/85',
        )}
      >
        <IconComponent active={active} />
      </span>
      <span className="font-label text-label-lg">{label}</span>
    </Component>
  )
}
