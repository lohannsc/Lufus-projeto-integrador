import Icon from './Icon'
import { cn } from '@/lib/cn'

const variants = {
  // Fechar modal, menu "more_vert".
  ghost: 'text-light-on-surface-variant hover:bg-light-surface-container-low',
  // Botões redondos com contorno (abrir menu, ações da área de trabalho).
  outline:
    'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface shadow-sm hover:bg-light-surface-container-low',
  // Ação principal circular (concluir atendimento).
  primary: 'bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-burgundy-hover',
  // Sobre fundo escuro (barra lateral, login).
  dark: 'text-white/80 hover:bg-white/10 hover:text-white',
}

const sizes = { sm: 'h-8 w-8', md: 'h-10 w-10' }

/**
 * Botão circular apenas com ícone. `label` é obrigatório para acessibilidade.
 * `as` permite renderizar como link (ex.: `Link`) com o mesmo visual.
 */
export default function IconButton({
  as: Component = 'button',
  icon,
  label,
  variant = 'ghost',
  size = 'sm',
  iconSize = 20,
  className,
  ...props
}) {
  return (
    <Component
      type={Component === 'button' ? 'button' : undefined}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        'transition-all duration-state-change ease-state-change active:scale-[0.99]',
        'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
        'disabled:cursor-not-allowed disabled:opacity-50',
        sizes[size],
        variants[variant],
        className,
      )}
      {...props}
    >
      <Icon name={icon} size={iconSize} />
    </Component>
  )
}
