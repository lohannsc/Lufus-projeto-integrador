import { useId } from 'react'
import { cn } from '@/lib/cn'

/**
 * Agrupa rótulo, controle, dica e mensagem de erro.
 * `children` recebe uma função ({ id, describedBy, invalid }) para ligar o
 * controle ao rótulo e às mensagens de forma acessível.
 * `dark`: textos para o fundo Eclipse (telas de autenticação).
 */
export default function Field({ label, hint, error, required, dark = false, className, children }) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label
          htmlFor={id}
          className={cn(
            'font-label text-label-md',
            dark ? 'text-white/85' : 'text-light-on-surface',
          )}
        >
          {label}
          {required && <span className="text-light-error"> *</span>}
        </label>
      )}
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && !error && (
        <p
          id={hintId}
          className={cn(
            'font-body text-body-sm',
            dark ? 'text-white/70' : 'text-light-on-surface-variant',
          )}
        >
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className={cn(
            'font-body text-body-sm',
            dark ? 'px-1 text-dark-error' : 'text-light-error',
          )}
        >
          {error}
        </p>
      )}
    </div>
  )
}
