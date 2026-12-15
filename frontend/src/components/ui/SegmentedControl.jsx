import Icon from './Icon'
import { cn } from '@/lib/cn'

/**
 * Alternância compacta de visualização (cards × lista nas filas).
 * `items`: [{ value, icon, label }] — `label` é usado como nome acessível.
 */
export default function SegmentedControl({ label, items, value, onChange, className }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex h-[34px] shrink-0 items-center overflow-hidden rounded-full border border-light-outline-variant',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={active}
            aria-label={item.label}
            title={item.label}
            onClick={() => onChange?.(item.value)}
            className={cn(
              'flex h-full items-center justify-center px-3.5 transition-colors duration-state-change ease-state-change',
              'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none focus-visible:ring-inset',
              active
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low',
            )}
          >
            <Icon name={item.icon} size={18} />
          </button>
        )
      })}
    </div>
  )
}
