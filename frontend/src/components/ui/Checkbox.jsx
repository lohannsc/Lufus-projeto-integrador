import { cn } from '@/lib/cn'

/**
 * Caixa de seleção com rótulo.
 * - `shape="square"`: padrão ("Lembrar de mim").
 * - `shape="round"`: marcação circular usada na lista de permissões.
 * - `dark`: sobre fundo escuro.
 */
export default function Checkbox({
  label,
  description,
  shape = 'square',
  dark = false,
  className,
  ...props
}) {
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer items-start gap-2 select-none has-disabled:cursor-not-allowed has-disabled:opacity-60',
        className,
      )}
    >
      <input
        type="checkbox"
        className={cn(
          'mt-0.5 h-4 w-4 shrink-0 text-light-primary disabled:cursor-not-allowed',
          shape === 'round' ? 'rounded-full' : 'rounded',
          dark
            ? 'border-white/30 bg-white/10 focus:ring-white/30 focus:ring-offset-0'
            : 'border-light-outline focus:ring-light-primary',
        )}
        {...props}
      />
      {(label || description) && (
        <span className="flex flex-col">
          {label && (
            <span
              className={cn(
                'font-body text-body-sm',
                dark ? 'text-white/80' : 'text-light-on-surface',
              )}
            >
              {label}
            </span>
          )}
          {description && (
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  )
}
