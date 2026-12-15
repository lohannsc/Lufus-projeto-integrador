import { BADGE_TONES, PILULA } from './tones'
import { STATCARD_BASE, STATCARD_ROTULO } from './cardPadrao'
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
 * Card de indicador em grade fixa de 3 faixas (padrao-cards.png):
 * 1. rótulo no topo, com altura reservada para duas linhas;
 * 2. valor em destaque (Plus Jakarta Sans, numerais tabulares) centralizado entre as faixas;
 * 3. texto auxiliar ou pílula ancorados na base.
 * Superfície branca, borda 1px #EAE4EE, raio 12px e sombra sutil. Ocupa toda a
 * célula da grade (cards da mesma linha com a mesma altura).
 * `valueKind="text"`: valor textual (ex.: nome de um serviço) no tamanho de
 * título, para não competir com os números em destaque dos demais indicadores.
 * `helperVariant="pill"`: o texto auxiliar aparece em pílula colorida (tom de
 * `helperTone`; "default" vira neutro). O texto é o mesmo; só a apresentação muda.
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
    <article className={cn(STATCARD_BASE, className)}>
      <span className={STATCARD_ROTULO}>{label}</span>
      <span
        className={cn(
          'self-center',
          valueKind === 'text'
            ? 'font-title text-title-lg break-words'
            : 'font-headline text-headline-lg tabular-nums',
          valueTones[valueTone],
        )}
      >
        {value}
      </span>
      {helper ? (
        helperVariant === 'pill' ? (
          <span className="pt-1">
            <span
              className={cn(
                PILULA,
                'font-label text-badge leading-none',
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
        )
      ) : (
        // Faixa 3 vazia mantém o valor centralizado como nos demais cards.
        <span aria-hidden="true" />
      )}
    </article>
  )
}
