import Icon from './Icon'
import { cn } from '@/lib/cn'

/**
 * Trilha de retorno das telas de detalhe: "← Usuários / Camila Duarte".
 * `back`: { label, href?, onClick?, as? } — `as` permite usar o Link do roteador.
 * `mono`: exibe o item atual como código (ex.: DM-7811).
 */
export default function Breadcrumb({ back, current, mono = false, className }) {
  const BackComponent = back.as ?? (back.href ? 'a' : 'button')
  const backProps = back.as
    ? { to: back.to }
    : back.href
      ? { href: back.href }
      : { type: 'button', onClick: back.onClick }

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        'flex items-center gap-2 font-label text-label-md text-light-on-surface-variant',
        className,
      )}
    >
      <BackComponent
        className="inline-flex items-center gap-1 hover:text-light-on-surface focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none"
        {...backProps}
      >
        <Icon name="arrow_back" />
        {back.label}
      </BackComponent>
      <span aria-hidden="true">/</span>
      <span
        aria-current="page"
        className={cn(mono && 'font-mono text-mono-sm font-semibold text-light-primary')}
      >
        {current}
      </span>
    </nav>
  )
}
