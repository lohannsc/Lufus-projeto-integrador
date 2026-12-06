import { createSeed } from './seed'

/*
 * Banco simulado em memória, compartilhado pelos handlers do MSW.
 *
 * No navegador, o estado é gravado no sessionStorage da aba após cada
 * alteração, para que as mudanças sobrevivam à troca de perfil (que recarrega
 * a página). Nada é enviado a servidor algum. Nos testes não há persistência.
 */

const STORAGE_KEY = 'lufus.demo.dados'
const SCHEMA_VERSION = 1

let storage = null
let state = null
let clock = () => new Date()

/** Instante atual do servidor simulado (substituível nos testes). */
export function agora() {
  return clock().toISOString()
}

export function setClock(fn) {
  clock = fn
}

/** Ativa a persistência em um Storage (sessionStorage no navegador). */
export function enablePersistence(target) {
  storage = target
  state = null
}

function load() {
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE_KEY))
    if (saved?.versao === SCHEMA_VERSION) return saved.dados
  } catch {
    // Conteúdo inválido: recomeça a partir da carga inicial.
  }
  return null
}

export function getDb() {
  state ??= load() ?? createSeed(clock())
  return state
}

/** Grava o estado atual após uma operação de alteração. */
export function commit() {
  storage?.setItem(STORAGE_KEY, JSON.stringify({ versao: SCHEMA_VERSION, dados: state }))
}

/** Descarta alterações e recria a carga inicial. */
export function resetDb() {
  storage?.removeItem(STORAGE_KEY)
  state = createSeed(clock())
  return state
}
