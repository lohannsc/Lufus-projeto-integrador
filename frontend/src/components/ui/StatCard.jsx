import Card from './Card'
import { BADGE_TONES } from './tones'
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
 * `helperVariant="pill"`: o texto auxiliar aparece em pílula colorida (tom de
 * `helperTone`; "default" vira neutro), como nas propostas do Stitch. O texto
 * é o mesmo; só a apresentação muda.
 */
export default function StatCard({
  label,
  value,
  helper,
  valueTone = 'default',
  valueKind = 'number',
  helperTone = 'default',
  helperVariant = 'text',
  className,
}) {
  return (
    <Card
      as="article"
      padding="none"
      className={cn(
        'grid h-full min-w-0 grid-rows-[auto_1fr_auto] gap-1 bg-light-surface-container-low px-4 py-3',
        className,
      )}
    >
      <span className="font-label text-label-sm text-light-on-surface-variant">{label}</span>
      <span
        className={cn(
          valueKind === 'text'
            ? 'font-title text-title-lg break-words'
            : 'self-center font-headline text-headline-lg tabular-nums',
          valueTones[valueTone],
        )}
      >
        {value}
      </span>
      {helper &&
        (helperVariant === 'pill' ? (
          <span className="pt-1">
            <span
              className={cn(
                'inline-flex w-fit max-w-full rounded-full px-2.5 py-0.5 font-label text-badge',
                BADGE_TONES[helperTone === 'default' ? 'neutral' : helperTone],
              )}
            >
              {helper}
            </span>
          </span>
        ) : (
          <span className={cn('pt-1 font-label text-label-sm', helperTones[helperTone])}>
            {helper}
          </span>
        ))}
    </Card>
  )
}
