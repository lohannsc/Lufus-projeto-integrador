import Badge from './Badge'
import { STATUS_TONES } from './statusTones'

/**
 * Badge de status/prioridade com tom definido pelo tipo.
 * `type`: ticket | demanda | prioridade | situacao
 * `value`: nome exibido (ex.: "Em atendimento"). Valores desconhecidos usam tom neutro.
 */
export default function StatusBadge({ type, value, className }) {
  const tone = STATUS_TONES[type]?.[value] ?? 'neutral'
  return (
    <Badge tone={tone} className={className}>
      {value}
    </Badge>
  )
}
