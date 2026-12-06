/*
 * Tons visuais compartilhados por badges, bolhas de ícone e barras.
 * Cada tom usa o par container/on-container da paleta, como nos protótipos.
 */
export const BADGE_TONES = {
  success: 'bg-light-success-container text-light-on-success-container',
  warning: 'bg-light-warning-container text-light-on-warning-container',
  info: 'bg-light-info-container text-light-on-info-container',
  error: 'bg-light-error-container text-light-on-error-container',
  primary: 'bg-light-primary-container text-light-on-primary-container',
  neutral: 'bg-light-surface-container-high text-light-on-surface-variant',
  outline:
    'border border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant',
}

// Bolhas circulares de ícone nos cabeçalhos de cards.
export const BUBBLE_TONES = {
  primary: 'bg-light-primary-container/60 text-light-primary',
  secondary: 'bg-light-secondary-container/70 text-light-secondary',
  warning: 'bg-light-warning-container/70 text-light-warning',
  neutral: 'bg-light-surface-container-high text-light-on-surface',
}

// Preenchimento das barras de progresso (SLA, capacidade).
export const BAR_TONES = {
  primary: 'bg-light-primary',
  success: 'bg-light-success',
  warning: 'bg-light-warning',
  error: 'bg-light-error',
  secondary: 'bg-eclipse-teal',
}
