import { cn } from '@/lib/cn'

/*
 * Tabela no padrão dos protótipos: cabeçalho lilás claro, linhas com destaque
 * ao passar o mouse e divisórias suaves. Use dentro de <Card padding="none">.
 */

export function Table({ className, children, ...props }) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full border-collapse text-left', className)} {...props}>
        {children}
      </table>
    </div>
  )
}

export function THead({ children }) {
  return (
    <thead className="border-b border-light-outline-variant bg-light-surface-container-low">
      {children}
    </thead>
  )
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-light-outline-variant">{children}</tbody>
}

export function TR({ selected = false, className, children, ...props }) {
  return (
    <tr
      aria-selected={selected || undefined}
      className={cn(
        'transition-colors hover:bg-light-surface-container-low/60',
        selected && 'bg-light-surface-container-low',
        className,
      )}
      {...props}
    >
      {children}
    </tr>
  )
}

export function TH({ align = 'left', className, children, ...props }) {
  return (
    <th
      scope="col"
      className={cn(
        'px-5 py-3.5 font-label text-label-md whitespace-nowrap text-light-on-surface-variant',
        align === 'right' && 'text-right',
        className,
      )}
      {...props}
    >
      {children}
    </th>
  )
}

/** Célula. `variant`: text (padrão) | title | mono (números e códigos). */
export function TD({ align = 'left', variant = 'text', className, children, ...props }) {
  return (
    <td
      className={cn(
        'px-5 py-4',
        variant === 'text' && 'font-body text-body-sm text-light-on-surface',
        variant === 'title' && 'font-title text-title-md text-light-on-surface',
        variant === 'mono' &&
          'font-mono text-mono-sm whitespace-nowrap text-light-on-surface tabular-nums',
        align === 'right' && 'text-right',
        className,
      )}
      {...props}
    >
      {children}
    </td>
  )
}
