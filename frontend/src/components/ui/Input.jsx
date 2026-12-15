import Icon from './Icon'
import { cn } from '@/lib/cn'

/*
 * Aparência fiel às capturas:
 * - `default`: campos das telas internas, com cantos arredondados (8px) como
 *   nas novas propostas visuais. Os protótipos antigos mostravam cantos retos
 *   por um erro de exportação da classe de raio (`rounded-full-full`).
 * - `dark`: campos em pílula sobre o fundo Eclipse (login, senha). A borda
 *   cinza reproduz o padrão do plugin de formulários, que prevalece nas capturas.
 */
const variants = {
  default:
    'rounded-sm border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface ' +
    'focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 ' +
    'read-only:bg-light-surface-container-low read-only:text-light-on-surface-variant ' +
    'disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant ' +
    'aria-invalid:border-light-error aria-invalid:focus:ring-light-error/20',
  dark:
    'rounded-full border-[#6b7280] bg-white/[0.03] px-5 text-white placeholder:text-white/55 ' +
    'focus:border-white/45 focus:ring-2 focus:ring-white/10 ' +
    'aria-invalid:border-dark-error',
}

const sizes = {
  md: 'py-2.5',
  sm: 'py-2',
}

/**
 * Campo de texto.
 * - `icon`: ícone à esquerda (ex.: "search" nas buscas).
 * - `endAdornment`: elemento à direita (ex.: botão de mostrar senha).
 */
export default function Input({
  variant = 'default',
  size = 'md',
  icon,
  endAdornment,
  invalid,
  className,
  ...props
}) {
  return (
    <div className="relative flex w-full items-center">
      {icon && (
        <Icon
          name={icon}
          size={20}
          className={cn(
            'pointer-events-none absolute left-3.5',
            variant === 'dark' ? 'text-white/65' : 'text-light-on-surface-variant',
          )}
        />
      )}
      <input
        aria-invalid={invalid || undefined}
        className={cn(
          'w-full border transition-colors duration-state-change ease-state-change focus:outline-none',
          'disabled:cursor-not-allowed',
          variant === 'default' && 'px-4',
          sizes[size],
          // 14px nas telas internas; 15px nos campos do login e das senhas.
          variant === 'dark' ? 'text-input-auth' : 'text-body-md',
          // Base compacta v2 (área de trabalho): campos de 34–36px de altura.
          variant === 'default' && (size === 'sm' ? 'h-[34px] py-0' : 'h-9 py-0'),
          variants[variant],
          icon && 'pl-10',
          endAdornment && 'pr-11',
          className,
        )}
        {...props}
      />
      {endAdornment && <div className="absolute right-3 flex items-center">{endAdornment}</div>}
    </div>
  )
}
