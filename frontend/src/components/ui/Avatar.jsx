import { cn } from '@/lib/cn'

const sizes = {
  sm: 'h-8 w-8 text-label-md',
  md: 'h-10 w-10 text-label-lg',
  lg: 'h-14 w-14 text-title-lg',
}

/** Retorna as iniciais (primeiro e último nome). */
function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ''
  const first = parts[0][0]
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase()
}

const tones = {
  primary: 'bg-light-primary text-light-on-primary',
  // Fundo escuro da barra lateral (nova proposta visual).
  dark: 'border border-lufus-turquoise/40 bg-lufus-plum-soft text-lufus-offwhite',
}

/**
 * Avatar circular com foto ou iniciais sobre a cor primária, como nos protótipos.
 * `tone="dark"`: iniciais claras sobre ameixa, para a barra lateral.
 */
export default function Avatar({ name, src, size = 'sm', tone = 'primary', className }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-label',
        tones[tone],
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials(name)}
    </span>
  )
}
