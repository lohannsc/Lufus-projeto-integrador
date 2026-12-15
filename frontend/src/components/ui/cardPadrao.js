import { cn } from '@/lib/cn'

/*
 * Classes do padrão de cards (referencias-ui/stitch/padrao-cards.png),
 * compartilhadas por StatCard, Card e indicadores locais das telas.
 */

/** Sombra sutil dos StatCards (padronização de cards e StatCards). */
export const SOMBRA_STATCARD =
  'shadow-[0_0.5px_4px_rgba(40,12,26,0.10),0_0.5px_1.5px_rgba(40,12,26,0.06)]'

/** Superfície e grade de 3 faixas dos StatCards (reutilizada por indicadores locais). */
export const STATCARD_BASE = cn(
  'grid h-full min-w-0 grid-rows-[auto_1fr_auto] justify-items-center gap-1 text-center',
  'rounded-md border border-[#eae4ee] bg-light-surface-container-lowest px-4 py-3',
  SOMBRA_STATCARD,
)

/** Faixa 1: rótulo com altura de duas linhas reservada (cards da linha alinhados). */
export const STATCARD_ROTULO =
  'flex min-h-[2lh] items-end justify-center font-label text-label-sm text-light-on-surface-variant'

/**
 * Card operacional em 3 zonas (padrao-cards.png): use como `className` de um
 * Card (`grid-template-rows: auto 1fr auto`, altura total da célula) e
 * componha com ZonaCabecalho, ZonaCorpo e ZonaRodape.
 */
export const CARD_TRES_ZONAS = 'grid h-full grid-rows-[auto_1fr_auto] gap-gutter-md'
