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

/** Avatar circular com foto ou iniciais sobre a cor primária, como nos protótipos. */
export default function Avatar({ name, src, size = 'sm', className }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-light-primary font-label text-light-on-primary',
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials(name)}
    </span>
  )
}
