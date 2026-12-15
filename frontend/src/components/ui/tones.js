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

// Ponto indicador dos badges de status (proposta v2): reforça o tom sem
// acrescentar texto ao badge. A cor nunca é o único indicador: o rótulo segue.
export const DOT_TONES = {
  success: 'bg-light-success',
  warning: 'bg-light-warning',
  info: 'bg-light-info',
  error: 'bg-light-error',
  primary: 'bg-light-primary',
  neutral: 'bg-light-outline',
  outline: 'bg-light-outline',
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

/*
 * Estados semânticos de feedback (Design System Lufus Helpdesk; tokens da
 * paleta Eclipse em theme.css). Sempre texto + ícone: a cor nunca é o único
 * indicador do estado.
 *   success: operação concluída · error: erro, falha ou situação crítica
 *   warning: atenção necessária · info: informação ou orientação
 * O token oficial de warning é âmbar (light-warning / dark-warning); não há
 * amarelo puro na paleta.
 * As cores decorativas da marca (eclipse-teal, -coral, -amber) não indicam estado.
 */
export const FEEDBACK_ICONS = {
  success: 'check_circle',
  error: 'error',
  warning: 'warning',
  info: 'info',
}

export const FEEDBACK_LABELS = {
  success: 'Sucesso',
  error: 'Erro',
  warning: 'Atenção',
  info: 'Informação',
}

// Notificações (toast) sobre a pílula obsidiana: tokens `dark-*` de cada estado.
export const TOAST_TONES = {
  success: { icon: FEEDBACK_ICONS.success, label: 'Sucesso', className: 'text-dark-success' },
  error: { icon: FEEDBACK_ICONS.error, label: 'Erro', className: 'text-dark-error' },
  warning: { icon: FEEDBACK_ICONS.warning, label: 'Atenção', className: 'text-dark-warning' },
  info: { icon: FEEDBACK_ICONS.info, label: 'Informação', className: 'text-dark-info' },
}

// Alertas inline (Alert): par container/on-container e ícone na cor do estado.
export const ALERT_TONES = {
  success: {
    box: 'border-light-success/30 bg-light-success-container/50 text-light-on-success-container',
    icon: 'text-light-success',
  },
  error: {
    box: 'border-light-error/30 bg-light-error-container/60 text-light-on-error-container',
    icon: 'text-light-error',
  },
  warning: {
    box: 'border-light-warning/30 bg-light-warning-container/60 text-light-on-warning-container',
    icon: 'text-light-warning',
  },
  info: {
    box: 'border-light-info/30 bg-light-info-container/60 text-light-on-info-container',
    icon: 'text-light-info',
  },
}

// Ícone do EmptyState: neutro (padrão dos protótipos) ou de estado.
export const EMPTY_STATE_TONES = {
  primary: 'border-light-outline-variant bg-light-surface-container-low text-light-primary',
  error: 'border-light-error/30 bg-light-error-container/60 text-light-error',
  warning: 'border-light-warning/30 bg-light-warning-container/60 text-light-warning',
}

/** Medidas comuns das pílulas: 24px de altura, padding 3px 11px e gap de 6px. */
export const PILULA =
  'inline-flex h-6 w-fit shrink-0 items-center gap-1.5 rounded-full px-[11px] py-[3px] font-semibold whitespace-nowrap'
