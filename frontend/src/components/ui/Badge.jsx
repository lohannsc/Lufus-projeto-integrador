import Icon from './Icon'
import { BADGE_TONES } from './tones'
import { cn } from '@/lib/cn'

/** Etiqueta em pílula. `tone`: success | warning | info | error | primary | neutral | outline. */
export default function Badge({ tone = 'neutral', icon, className, children, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-label-sm whitespace-nowrap',
        BADGE_TONES[tone],
        className,
      )}
      {...props}
    >
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  )
}
