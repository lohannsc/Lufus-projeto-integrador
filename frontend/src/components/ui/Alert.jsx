import Icon from './Icon'
import { ALERT_TONES, FEEDBACK_ICONS } from './tones'
import { cn } from '@/lib/cn'

/**
 * Mensagem de estado dentro da página, de modais ou formulários.
 * `tone`: success | error | warning | info — ícone e cor seguem o estado.
 * `title` (opcional): resumo em destaque antes do texto.
 *
 * Erro e atenção são anunciados de imediato (`role="alert"`); sucesso e
 * informação, de forma educada (`role="status"`). O papel fica no texto, e o
 * ícone (decorativo) fica fora dele.
 */
export default function Alert({ tone = 'info', title, className, children }) {
  const estilo = ALERT_TONES[tone] ?? ALERT_TONES.info
  const urgente = tone === 'error' || tone === 'warning'
  return (
    <div
      data-tone={tone}
      className={cn(
        'flex items-start gap-2 rounded border px-3.5 py-2 font-body text-body-sm',
        estilo.box,
        className,
      )}
    >
      <Icon
        name={FEEDBACK_ICONS[tone] ?? FEEDBACK_ICONS.info}
        size={18}
        className={cn('mt-px shrink-0', estilo.icon)}
      />
      <div role={urgente ? 'alert' : 'status'} className="min-w-0 flex-1">
        {title && <strong className="block font-label text-label-md">{title}</strong>}
        {children}
      </div>
    </div>
  )
}
