import Icon from './Icon'
import { cn } from '@/lib/cn'

/**
 * Abas sublinhadas (sub-navegação dos módulos e abas internas de cards),
 * conforme references/imagens/demandas_minha_fila_de_demandas_png: divisória de
 * 1px, ícone outline de 16px, rótulo e contador entre parênteses; a ativa em
 * burgundy com sublinhado de 2px. Toda navegação por abas usa este componente;
 * pílulas (FilterChips) são só para filtros de lista.
 *
 * Uso controlado:
 *   <Tabs label="Seções" items={[{ value, label, icon, count }]} value={v} onChange={setV} />
 *
 * Para navegação por rotas (próximas etapas), use <TabList> + <Tab as={Link} active />.
 */
export function TabList({ label, size = 'lg', className, children }) {
  return (
    <nav
      aria-label={label}
      className={cn(
        'flex flex-wrap items-center border-b border-[#eae4ee]',
        size === 'lg' ? 'gap-6' : 'gap-5',
        className,
      )}
    >
      {children}
    </nav>
  )
}

export function Tab({
  as: Component = 'button',
  active = false,
  icon,
  size = 'lg',
  className,
  children,
  ...props
}) {
  const extra =
    Component === 'button'
      ? { type: 'button', 'aria-pressed': active }
      : { 'aria-current': active ? 'page' : undefined }
  return (
    <Component
      className={cn(
        '-mb-px flex items-center gap-2 border-b-2 font-label transition-colors duration-state-change ease-state-change',
        'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
        // Abas: Plus Jakarta Sans 14px (tabela tipográfica oficial).
        size === 'lg' ? 'pb-3 text-label-lg leading-none' : 'pb-2.5 text-label-lg leading-none',
        active
          ? 'border-light-primary font-semibold text-light-primary'
          : 'border-transparent font-medium text-light-on-surface-variant hover:text-light-on-surface',
        className,
      )}
      {...extra}
      {...props}
    >
      {icon && <Icon name={icon} size={16} />}
      <span>{children}</span>
    </Component>
  )
}

export default function Tabs({ label, items, value, onChange, size = 'lg', className }) {
  return (
    <TabList label={label} size={size} className={className}>
      {items.map((item) => (
        <Tab
          key={item.value}
          size={size}
          icon={item.icon}
          active={item.value === value}
          onClick={() => onChange?.(item.value)}
        >
          {item.label}
          {item.count != null && ` (${item.count})`}
        </Tab>
      ))}
    </TabList>
  )
}
