import Icon from './Icon'
import { EMPTY_STATE_TONES } from './tones'
import { cn } from '@/lib/cn'

/**
 * Estado vazio de listas e buscas (padrão "search_off" dos protótipos).
 * `tone`: primary (padrão) | error | warning — cor do ícone para estados de
 * falha ou atenção (ex.: falha ao carregar dados).
 * `role`: anuncia título e descrição a leitores de tela (ex.: "alert" na falha).
 */
export default function EmptyState({
  icon = 'search_off',
  title,
  description,
  action,
  tone = 'primary',
  role,
  className,
}) {
  const textos = (
    <>
      {title && <p className="font-title text-title-md text-light-on-surface">{title}</p>}
      {description && (
        <p className="max-w-sm font-body text-body-sm text-light-on-surface-variant">
          {description}
        </p>
      )}
    </>
  )
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2.5 p-10 text-center',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border',
          EMPTY_STATE_TONES[tone] ?? EMPTY_STATE_TONES.primary,
        )}
      >
        <Icon name={icon} size={20} />
      </span>
      {role ? (
        <div role={role} className="flex flex-col items-center gap-2.5">
          {textos}
        </div>
      ) : (
        textos
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
