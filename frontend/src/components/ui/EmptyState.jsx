import Icon from './Icon'
import { cn } from '@/lib/cn'

/** Estado vazio de listas e buscas (padrão "search_off" dos protótipos). */
export default function EmptyState({ icon = 'search_off', title, description, action, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2.5 p-10 text-center',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-primary"
      >
        <Icon name={icon} size={20} />
      </span>
      {title && <p className="font-title text-title-md text-light-on-surface">{title}</p>}
      {description && (
        <p className="max-w-sm font-body text-body-sm text-light-on-surface-variant">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
