import Icon from './Icon'
import Spinner from './Spinner'
import { cn } from '@/lib/cn'

// Base comum dos botões em pílula dos protótipos.
const pill =
  'inline-flex items-center justify-center gap-1.5 rounded-full font-label font-semibold whitespace-nowrap ' +
  'transition-all duration-state-change ease-state-change active:scale-[0.99] ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:ring-offset-1 ' +
  'disabled:cursor-not-allowed disabled:active:scale-100'

const variants = {
  // Ação principal: "Salvar", "Criar conta", "Finalizar demanda".
  primary:
    'bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-burgundy-hover ' +
    'disabled:bg-light-surface-container-highest disabled:text-light-on-surface-variant disabled:shadow-none',
  // Ação de destaque com gradiente Eclipse: "+ Novo usuário", "Nova demanda".
  gradient:
    'luminous-pill-gradient text-white shadow-sm hover:opacity-95 ' +
    'disabled:bg-none disabled:bg-light-surface-container-highest disabled:text-light-on-surface-variant disabled:shadow-none',
  // Ação secundária com contorno: "Cancelar", "Redefinir senha", "Sair".
  secondary:
    'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface shadow-sm ' +
    'hover:bg-light-surface-container-low ' +
    'disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant',
  // Ação destrutiva: "Inativar conta", "Inativar departamento".
  danger:
    'border border-light-error text-light-error hover:bg-light-error-container/30 ' +
    'disabled:border-light-outline-variant disabled:text-light-on-surface-variant',
  // Botão claro sobre fundo escuro (login).
  light:
    'bg-light-surface-container-lowest text-light-on-surface shadow-md hover:bg-light-surface-container-low ' +
    'focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-eclipse-obsidian ' +
    'disabled:opacity-60',
}

// Ações em texto: "Detalhes", "Ver contas" (primary) e "Inativar" (muted).
const textVariants = {
  link: 'text-light-primary',
  'link-muted': 'text-light-on-surface-variant',
}

const sizes = {
  sm: 'px-3 py-1.5 text-label-md',
  md: 'px-4 py-2 text-label-md',
  lg: 'px-6 py-2.5 text-label-lg tracking-wide',
}

/**
 * Botão do Design System.
 * - `variant`: primary | gradient | secondary | danger | light | link | link-muted
 * - `size`: sm | md | lg (não se aplica às variantes de texto)
 * - `loading`: mostra o indicador e desabilita o botão
 * - `as`: permite renderizar como link (ex.: componente de rota nas próximas etapas)
 */
export default function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  icon,
  iconEnd,
  loading = false,
  disabled,
  className,
  children,
  ...props
}) {
  const isText = variant in textVariants
  const isDisabled = disabled || loading
  const iconSize = size === 'lg' ? 20 : 18

  const classes = isText
    ? cn(
        'inline-flex items-center gap-1 rounded-sm font-label text-label-md font-semibold whitespace-nowrap hover:underline',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/40',
        'disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50',
        textVariants[variant],
        className,
      )
    : cn(pill, sizes[size], variants[variant], className)

  const extra = Component === 'button' ? { type: props.type ?? 'button', disabled: isDisabled } : {}

  return (
    <Component className={classes} aria-busy={loading || undefined} {...props} {...extra}>
      {loading ? (
        <Spinner size={iconSize} label="Processando" />
      ) : (
        icon && <Icon name={icon} size={iconSize} />
      )}
      {children}
      {iconEnd && !loading && <Icon name={iconEnd} size={iconSize} />}
    </Component>
  )
}
