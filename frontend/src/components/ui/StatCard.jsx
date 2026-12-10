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

/**
 * Card de indicador: rótulo, valor em destaque e texto auxiliar.
 * Ocupa toda a célula da grade (cards da mesma linha com a mesma altura) e
 * mantém o texto auxiliar na base, como na padronização de StatCards das
 * novas propostas.
 * `valueKind="text"`: valor textual (ex.: nome de um serviço) no tamanho de
 * título, para não competir com os números em destaque dos demais indicadores.
 */
export default function StatCard({
  label,
  value,
  helper,
  valueTone = 'default',
  valueKind = 'number',
  helperTone = 'default',
  className,
}) {
  return (
    <Card as="article" padding="md" className={cn('flex h-full min-w-0 flex-col gap-1', className)}>
      <span className="font-label text-label-md text-light-on-surface-variant">{label}</span>
      <span
        className={cn(
          valueKind === 'text'
            ? 'font-title text-title-lg break-words'
            : 'font-headline text-headline-lg tabular-nums',
          valueTones[valueTone],
        )}
      >
        {value}
      </span>
      {helper && (
        <span className={cn('mt-auto pt-1 font-label text-label-sm', helperTones[helperTone])}>
          {helper}
        </span>
      )}
    </Card>
  )
}
