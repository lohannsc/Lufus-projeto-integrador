import Icon from './Icon'
import { BADGE_TONES, DOT_TONES, PILULA } from './tones'
import { cn } from '@/lib/cn'

/** Etiqueta em pílula. `tone`: success | warning | info | error | primary | neutral | outline. */
export default function Badge({
  tone = 'neutral',
  icon,
  dot = false,
  className,
  children,
  ...props
}) {
  return (
    <span
      className={cn(PILULA, 'font-label text-badge leading-none', BADGE_TONES[tone], className)}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full', DOT_TONES[tone])}
        />
      )}
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  )
}
