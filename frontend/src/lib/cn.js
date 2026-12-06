/**
 * Junta nomes de classe, ignorando valores falsos.
 * Ex.: cn('px-4', ativo && 'bg-light-primary', className)
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}
