import { cn } from '@/lib/cn'

/**
 * Ícone Material Symbols Outlined (mesma família dos protótipos).
 * `name` é o nome do símbolo (ex.: "search", "check_circle").
 * `size` em px; os protótipos usam 16, 18 e 20 com mais frequência.
 * `filled` ativa o eixo FILL da fonte variável.
 */
export default function Icon({ name, size, filled = false, label, className, style, ...props }) {
  return (
    <span
      className={cn('material-symbols-outlined', className)}
      style={{
        ...(size ? { fontSize: `${size}px` } : null),
        ...(filled ? { fontVariationSettings: "'FILL' 1" } : null),
        ...style,
      }}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      {...props}
    >
      {name}
    </span>
  )
}
