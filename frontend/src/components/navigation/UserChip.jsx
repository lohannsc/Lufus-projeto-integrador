import Avatar from '@/components/ui/Avatar'
import { cn } from '@/lib/cn'

/**
 * Identificação do usuário no topo das telas internas.
 * Os protótipos usam duas aparências: `plain` (sem borda) e `outlined`
 * (pílula com borda e sombra).
 */
export default function UserChip({
  as: Component = 'div',
  name,
  subtitle,
  avatarSrc,
  variant = 'plain',
  className,
  ...props
}) {
  return (
    <Component
      className={cn(
        'flex items-center rounded-full transition-colors',
        variant === 'outlined'
          ? 'gap-gutter-sm border border-light-outline-variant bg-light-surface-container-lowest py-1 pr-3 pl-1.5 shadow-sm hover:bg-light-surface-container-low'
          : 'gap-2.5 px-3 py-1.5 hover:bg-light-surface-container-low',
        className,
      )}
      {...props}
    >
      <Avatar name={name} src={avatarSrc} />
      <span className="flex min-w-0 flex-col text-left leading-tight">
        <span className="truncate font-label text-label-md text-light-on-surface">{name}</span>
        {subtitle && (
          <span className="truncate font-label text-label-sm text-light-on-surface-variant">
            {subtitle}
          </span>
        )}
      </span>
    </Component>
  )
}
