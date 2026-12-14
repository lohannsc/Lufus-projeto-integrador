import Badge from './Badge'
import { rotuloStatus } from './statusApresentacao'
import { STATUS_TONES } from './statusTones'

/**
 * Badge de status/prioridade com tom definido pelo tipo.
 * `type`: ticket | demanda | prioridade | situacao
 * `value`: nome INTERNO do status (ex.: "Pendente em atendimento"). O tom é
 * buscado pelo nome interno (statusTones.js); o texto exibido é o rótulo
 * oficial (statusApresentacao.js; ex.: "Para retomada"). Valores
 * desconhecidos usam tom neutro e são exibidos como recebidos.
 */
export default function StatusBadge({ type, value, className }) {
  const tone = STATUS_TONES[type]?.[value] ?? 'neutral'
  return (
    <Badge tone={tone} dot className={className}>
      {rotuloStatus(type, value)}
    </Badge>
  )
}
