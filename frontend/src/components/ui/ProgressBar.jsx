import { BAR_TONES } from './tones'
import { cn } from '@/lib/cn'

/** Barra de progresso (consumo de SLA, capacidade). `value` de 0 a 100. */
export default function ProgressBar({
  value = 0,
  tone = 'primary',
  size = 'md',
  label,
  className,
}) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn(
        'w-full overflow-hidden rounded-full bg-light-surface-container-high',
        size === 'sm' ? 'h-2' : 'h-2.5',
        className,
      )}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-surface-enter ease-surface-enter',
          BAR_TONES[tone],
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
