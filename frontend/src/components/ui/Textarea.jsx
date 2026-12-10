import { cn } from '@/lib/cn'

/** Área de texto (parecer de validação, justificativas, assentamentos). */
export default function Textarea({ invalid, rows = 3, className, ...props }) {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(
        'w-full resize-y rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2.5',
        // Corpo de campo: 14px, como Input e Select (escala tipográfica aprovada).
        'text-body-md text-light-on-surface',
        'transition-colors duration-state-change ease-state-change',
        'focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none',
        'disabled:cursor-not-allowed disabled:bg-light-surface-container-low',
        'aria-invalid:border-light-error',
        className,
      )}
      {...props}
    />
  )
}
