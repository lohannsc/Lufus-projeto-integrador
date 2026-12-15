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
        // Superfície branca unificada: #FFFFFF, borda 1px #EAE4EE, raio 16px.
        'border bg-light-surface-container-lowest shadow-card',
        radius === 'lg' ? 'rounded-lg' : 'rounded-md',
        padding === 'none' ? 'overflow-hidden' : paddings[padding],
        selected ? 'border-[1.5px] border-light-primary' : 'border-[#eae4ee]',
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

/** Divisória fina das zonas dos cards (1px #EAE4EE). */
const DIVISOR = 'border-[#eae4ee]'

/** Zona 1: título/subtítulo à esquerda e métrica ou badge à direita; filete abaixo. */
export function ZonaCabecalho({ className, children }) {
  return (
    <div
      className={cn(
        'flex w-full items-start justify-between gap-gutter-md border-b pb-3',
        DIVISOR,
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Zona 2: corpo flexível (grade de dados com rótulo acima e valor abaixo). */
export function ZonaCorpo({ as: Component = 'div', className, children }) {
  return <Component className={cn('min-w-0', className)}>{children}</Component>
}

/**
 * Zona 3: metadado à esquerda e ação compacta à direita; filete acima.
 * `alinhar="fim"`: só ações, alinhadas à direita.
 */
export function ZonaRodape({ alinhar = 'entre', className, children }) {
  return (
    <div
      className={cn(
        'flex w-full flex-wrap items-center gap-gutter-sm border-t pt-3',
        alinhar === 'fim' ? 'justify-end' : 'justify-between',
        DIVISOR,
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Item da grade de dados: rótulo (dt) acima e valor (dd) abaixo. */
export function DadoCard({ rotulo, children, className }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-0.5', className)}>
      <dt className="font-label text-label-sm text-light-on-surface-variant">{rotulo}</dt>
      <dd className="font-body text-body-sm text-light-on-surface">{children}</dd>
    </div>
  )
}
