import { useId } from 'react'
import Icon from './Icon'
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
            'font-label text-label-sm',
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
        <FieldError id={errorId} dark={dark}>
          {error}
        </FieldError>
      )}
    </div>
  )
}

/**
 * Mensagem de erro de validação (campo obrigatório, dado inválido): texto em
 * vermelho com o ícone de erro. O texto é anunciado de imediato
 * (); o ícone é decorativo e fica fora do anúncio.
 * Usada pelo Field e por validações fora de um campo (ex.: período inválido).
 */
export function FieldError({ id, dark = false, className, children }) {
  return (
    <div
      className={cn(
        'flex items-start gap-1 font-body text-body-sm',
        dark ? 'px-1 text-dark-error' : 'text-light-error',
        className,
      )}
    >
      <Icon name="error" size={16} className="mt-px shrink-0" />
      <p id={id} role="alert">
        {children}
      </p>
    </div>
  )
}
