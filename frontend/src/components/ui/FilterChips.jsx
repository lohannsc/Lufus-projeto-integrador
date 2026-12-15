import { cn } from '@/lib/cn'

/** Pílula de filtro ("Todos (148)", "Ativos (136)"). `as={Link}`: 3º nível por rota. */
export function FilterChip({
  as: Component = 'button',
  selected = false,
  className,
  children,
  ...props
}) {
  const extra =
    Component === 'button'
      ? { type: 'button', 'aria-pressed': selected }
      : { 'aria-current': selected ? 'page' : undefined }
  return (
    <Component
      {...extra}
      className={cn(
        'inline-flex h-[34px] shrink-0 items-center rounded-full px-3.5 font-label text-[calc(13px*var(--escala-texto))] leading-none font-semibold whitespace-nowrap shadow-sm',
        'transition-all duration-state-change ease-state-change active:scale-[0.99]',
        'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
        selected
          ? 'bg-light-primary text-light-on-primary'
          : 'border border-lufus-sand bg-light-surface-container-lowest text-light-on-surface hover:bg-lufus-cream-low',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  )
}

/** Grupo de filtros com seleção única. `items`: [{ value, label, count }]. */
export default function FilterChips({ label, items, value, onChange, className }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex flex-wrap items-center gap-gutter-sm', className)}
    >
      {items.map((item) => (
        <FilterChip
          key={item.value}
          selected={item.value === value}
          onClick={() => onChange?.(item.value)}
        >
          {item.label}
          {item.count != null && ` (${item.count})`}
        </FilterChip>
      ))}
    </div>
  )
}
