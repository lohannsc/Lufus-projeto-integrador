import Icon from '@/components/ui/Icon'

/*
 * Ícones do grupo Recursos da barra lateral (PA-12), da família Material
 * Symbols já usada no projeto. Mesma interface dos ícones de NavIcons
 * (recebem `active`), para serem usados pelo SidebarNavItem; o destaque do
 * item ativo vem do próprio SidebarNavItem.
 */

export function WikiIcon() {
  return <Icon name="menu_book" size={18} />
}

export function AjudaIcon() {
  return <Icon name="help_outline" size={18} />
}
