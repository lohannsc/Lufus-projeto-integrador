import Icon from './Icon'
import { BUBBLE_TONES } from './tones'
import { cn } from '@/lib/cn'

const paddings = {
  none: '',
  md: 'p-gutter-xl',
  lg: 'p-section',
}

/**
 * Card das áreas de trabalho: superfície branca, borda suave, raio `md` (16px)
 * ou `lg` (22px) e a elevação `shadow-card` dos protótipos.
 * Use `padding="none"` para cards que contêm tabelas.
 */
export default function Card({
  as: Component = 'section',
  radius = 'md',
  padding = 'lg',
  interactive = false,
  selected = false,
  className,
  children,
  ...props
}) {
  return (
    <Component
      className={cn(
        'border bg-light-surface-container-lowest shadow-card',
        radius === 'lg' ? 'rounded-lg' : 'rounded-md',
        padding === 'none' ? 'overflow-hidden' : paddings[padding],
        selected ? 'border-[1.5px] border-light-primary' : 'border-light-outline-variant',
        interactive &&
          'cursor-pointer transition-all duration-state-change ease-state-change hover:-translate-y-0.5 hover:shadow-md ' +
            'focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:outline-none',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  )
}

/** Bolha circular de ícone usada nos cabeçalhos de card. */
export function IconBubble({ icon, tone = 'primary', className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
        BUBBLE_TONES[tone],
        className,
      )}
    >
      <Icon name={icon} size={18} />
    </span>
  )
}

/**
 * Cabeçalho de card: ícone, título, subtítulo opcional e ação à direita.
 * Em larguras estreitas a ação passa para a linha de baixo, em vez de
 * espremer o título em várias linhas.
 */
export function CardHeader({ icon, iconTone, title, subtitle, action, titleAs: Title = 'h2' }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-gutter-md">
      <div className="flex min-w-48 flex-1 items-center gap-3">
        {icon && <IconBubble icon={icon} tone={iconTone} />}
        <div className="min-w-0">
          <Title className="font-title text-title-lg text-light-on-surface">{title}</Title>
          {subtitle && (
            <p className="font-body text-body-sm text-light-on-surface-variant">{subtitle}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  )
}
