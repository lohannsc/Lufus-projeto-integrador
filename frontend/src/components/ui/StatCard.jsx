import Card from './Card'
import { cn } from '@/lib/cn'

const valueTones = {
  default: 'text-light-on-surface',
  primary: 'text-light-primary',
  secondary: 'text-light-secondary',
  success: 'text-light-success',
  warning: 'text-light-warning',
  error: 'text-light-error',
  info: 'text-light-info',
}

const helperTones = {
  default: 'text-light-on-surface-variant',
  success: 'text-light-success',
  warning: 'text-light-warning',
  error: 'text-light-error',
  info: 'text-light-info',
  primary: 'text-light-primary',
}

/** Card de indicador: rótulo, valor em destaque e texto auxiliar. */
export default function StatCard({
  label,
  value,
  helper,
  valueTone = 'default',
  helperTone = 'default',
  className,
}) {
  return (
    <Card as="article" padding="md" className={cn('flex flex-col gap-1', className)}>
      <span className="font-label text-label-sm text-light-on-surface-variant">{label}</span>
      <span className={cn('font-headline text-headline-lg tabular-nums', valueTones[valueTone])}>
        {value}
      </span>
      {helper && (
        <span className={cn('font-label text-label-sm', helperTones[helperTone])}>{helper}</span>
      )}
    </Card>
  )
}
