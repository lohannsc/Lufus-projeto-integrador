import Icon from './Icon'
import { cn } from '@/lib/cn'

/**
 * Indicador de carregamento com o símbolo `progress_activity` da mesma família de ícones.
 * Com a preferência "Reduzir animações" (Configurações), o símbolo giratório dá
 * lugar ao símbolo estático de espera `hourglass_empty` (ver preferencias.css),
 * para que o carregamento continue evidente sem movimento. O estado é sempre
 * anunciado por `role="status"` e pelo rótulo.
 */
export default function Spinner({ size = 18, label = 'Carregando', className }) {
  return (
    <span role="status" className={cn('inline-flex', className)}>
      <Icon name="progress_activity" size={size} className="spinner-animado animate-spin" />
      <Icon name="hourglass_empty" size={size} className="spinner-estatico" />
      <span className="sr-only">{label}</span>
    </span>
  )
}
