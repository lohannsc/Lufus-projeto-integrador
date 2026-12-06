import Icon from './Icon'
import { cn } from '@/lib/cn'

/** Indicador de carregamento com o símbolo `progress_activity` da mesma família de ícones. */
export default function Spinner({ size = 18, label = 'Carregando', className }) {
  return (
    <span role="status" className={cn('inline-flex', className)}>
      <Icon name="progress_activity" size={size} className="animate-spin" />
      <span className="sr-only">{label}</span>
    </span>
  )
}
