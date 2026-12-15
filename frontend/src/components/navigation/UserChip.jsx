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
        'flex items-center rounded-full transition-all duration-state-change ease-state-change',
        variant === 'outlined'
          ? 'min-h-[42px] gap-2.5 border border-[#e2dae8] bg-light-surface-container-lowest py-1 pr-4 pl-1.5 shadow-[0_1px_4px_rgba(40,12,26,0.08)] hover:border-light-primary/35 hover:bg-[#fdfbfe] hover:shadow-[0_2px_8px_rgba(40,12,26,0.12)]'
          : 'gap-2.5 px-3 py-1.5 hover:bg-light-surface-container-low',
        className,
      )}
      {...props}
    >
      <Avatar
        name={name}
        src={avatarSrc}
        className={variant === 'outlined' ? 'ring-2 ring-[#f1e8f4]' : undefined}
      />
      <span className="flex min-w-0 flex-col text-left leading-tight">
        <span className="truncate font-label text-label-md font-semibold text-light-on-surface">
          {name}
        </span>
        {subtitle && (
          <span className="truncate font-label text-label-sm text-[#6c6574]">{subtitle}</span>
        )}
      </span>
    </Component>
  )
}
