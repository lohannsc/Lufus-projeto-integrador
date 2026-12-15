import { cn } from '@/lib/cn'

/**
 * Seleção nativa estilizada (seta do plugin de formulários, como nos protótipos).
 * `options`: [{ value, label }] ou use `children` com <option>.
 */
export default function Select({
  options,
  placeholder,
  size = 'md',
  invalid,
  className,
  children,
  ...props
}) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(
        'w-full rounded-sm border border-light-outline-variant bg-light-surface-container-lowest pl-3.5 text-light-on-surface',
        'transition-colors duration-state-change ease-state-change',
        'focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none',
        'disabled:cursor-not-allowed disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant',
        'aria-invalid:border-light-error',
        size === 'sm' ? 'h-[34px] py-0 text-body-md' : 'h-9 py-0 text-body-md',
        className,
      )}
      {...props}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options?.map((opt) => (
        <option key={opt.value} value={opt.value} disabled={opt.disabled}>
          {opt.label}
        </option>
      ))}
      {children}
    </select>
  )
}
