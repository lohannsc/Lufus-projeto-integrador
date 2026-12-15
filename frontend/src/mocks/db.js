import { congelarEventos } from './domain/auditoria'
import { createSeed } from './seed'

/*
 * Banco simulado em memória, compartilhado pelos handlers do MSW.
 *
 * No navegador, o estado é gravado no sessionStorage da aba após cada
 * alteração, para que as mudanças sobrevivam à troca de perfil (que recarrega
 * a página). Nada é enviado a servidor algum. Nos testes não há persistência.
 */

const STORAGE_KEY = 'lufus.demo.dados'
// Versão 2: Catálogo de serviços e Grupos de serviços (PA-9).
// Versão 3: histórico de Responsáveis pelo Ticket (IS-2).
// Versão 4: status oficiais do Ticket, Demanda Cancelado e Checklist (Lote 1).
// Versão 5: revisão do Lote 1 (Demanda Vencida e fila Vencida da Central).
// Versão 6: finalização dos registros do Checklist e redistribuição (IS-6).
// Versão 7: Demanda vinculada à versão de SLA ativa na criação (IS-7).
// Versão 8: origem canônica de eventos auditáveis (PA-14.3; Ciclo 5, Bloco 4).
// Versão 9: equipe Vencimento, permissões dos perfis e origem dos status (Administração).
// Versão 10: vínculo do Paulo com Suporte Interno e carga de demanda compatível.
const SCHEMA_VERSION = 10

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
    // Os eventos são imutáveis também após recarregar a aba (PA-14.5).
    if (saved?.versao === SCHEMA_VERSION) return congelarEventos(saved.dados)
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
