import Icon from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/**
 * Item da navegação principal (barra lateral escura).
 * Estados dos protótipos: ativo (pílula clara + ícone com brilho), padrão e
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
        'flex items-center gap-gutter-md rounded-full border px-2 py-2',
        'transition-colors duration-state-change ease-state-change',
        'focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none',
        active
          ? 'border-white/15 bg-white/15 text-white'
          : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          active
            ? 'border border-white/25 bg-eclipse-obsidian eclipse-icon-glow'
            : 'bg-white/10 text-white/85',
        )}
      >
        <IconComponent active={active} />
      </span>
      <span className="font-label text-label-lg">{label}</span>
    </Component>
  )
}
