import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'

/*
 * Tabela no padrão dos protótipos: cabeçalho claro, linhas com destaque ao
 * passar o mouse e divisórias suaves. Use dentro de <Card padding="none">.
 *
 * Tipografia em tamanho real (escala aprovada, sem o zoom de 85%): as células
 * usam espaçamento compacto (12px nas laterais até 1536px) para que as
 * colunas continuem cabendo em notebooks de 1280px.
 * Quando a tabela é mais larga que o espaço disponível:
 * - a área rola na horizontal, com sombra na borda indicando a rolagem e
 *   foco pelo teclado (setas) para rolar;
 * - a coluna de ações (TH com `acoes`, ou a última coluna "Ações") fica fixa
 *   à direita, para que as ações nunca fiquem escondidas ou cortadas.
 * `empilhar`: no celular (abaixo de `sm`), cada linha vira um bloco com
 * "rótulo: valor" (TD com `rotulo`), para tabelas curtas de resumo em que a
 * rolagem esconderia colunas importantes. Nenhuma informação é omitida.
 * Paleta: divisórias em areia e cabeçalho creme (nova identidade visual).
 */

export function Table({ empilhar = false, className, children, ...props }) {
  const area = useRef(null)
  const [rola, setRola] = useState(false)

  useEffect(() => {
    const el = area.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const medir = () => setRola(el.scrollWidth > el.clientWidth + 1)
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    if (el.firstElementChild) observador.observe(el.firstElementChild)
    return () => observador.disconnect()
  }, [])

  return (
    <div
      ref={area}
      data-rolagem={rola || undefined}
      data-empilhar={empilhar || undefined}
      tabIndex={rola ? 0 : undefined}
      className="tabela-lufus overflow-x-auto focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none"
    >
      <table className={cn('w-full border-collapse text-left', className)} {...props}>
        {children}
      </table>
    </div>
  )
}

export function THead({ children }) {
  return <thead className="border-b border-lufus-sand bg-lufus-cream-low">{children}</thead>
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-lufus-sand/80">{children}</tbody>
}

export function TR({ selected = false, className, children, ...props }) {
  return (
    <tr
      aria-selected={selected || undefined}
      className={cn(
        'h-10 transition-colors hover:bg-lufus-cream-low/70',
        selected && 'bg-lufus-cream-low',
        className,
      )}
      {...props}
    >
      {children}
    </tr>
  )
}

/** Cabeçalho de coluna. `acoes`: coluna de ações (fixa à direita quando a tabela rola). */
export function TH({ align = 'left', acoes, className, children, ...props }) {
  const colunaAcoes = acoes ?? children === 'Ações'
  return (
    <th
      scope="col"
      data-acoes={colunaAcoes || undefined}
      className={cn(
        'px-3 py-2 font-label text-label-sm whitespace-nowrap text-light-on-surface-variant 2xl:px-4',
        align === 'right' && 'text-right',
        className,
      )}
      {...props}
    >
      {children}
    </th>
  )
}

/**
 * Célula. `variant`: text (padrão) | title | numero (contagens e percentuais) |
 * mono (somente data, horário, duração de SLA e códigos TK-/DM-).
 * `rotulo`: nome da coluna exibido antes do valor nas tabelas empilhadas.
 */
export function TD({ align = 'left', variant = 'text', rotulo, className, children, ...props }) {
  return (
    <td
      data-rotulo={rotulo}
      className={cn(
        'px-3 py-2 2xl:px-4',
        variant === 'text' && 'font-body text-body-sm text-light-on-surface',
        variant === 'title' && 'font-title text-title-md text-light-on-surface',
        variant === 'numero' &&
          'font-body text-body-sm whitespace-nowrap text-light-on-surface tabular-nums',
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
