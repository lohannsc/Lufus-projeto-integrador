import { useSyncExternalStore } from 'react'

const noop = () => () => {}

/** Lê o valor atual de uma variável CSS definida em :root (tokens do tema). */
export function useCssVariable(name) {
  return useSyncExternalStore(
    noop,
    () => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
    () => '',
  )
}
