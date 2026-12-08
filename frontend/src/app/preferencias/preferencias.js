import { useCallback, useSyncExternalStore } from 'react'
import { areasVisiveis } from '@/app/navigation'
import { PATHS } from '@/app/paths'

/*
 * Preferências pessoais da página Configurações.
 *
 * Persistência: localStorage do navegador, uma entrada por usuário
 * ("lufus.preferencias.<id>"). Não há endpoint de preferências na API e a
 * tarefa não altera backend nem banco; por isso as preferências valem para o
 * navegador em que foram definidas e não acompanham o usuário em outro
 * dispositivo. Somente valores de interface são guardados — nada sensível.
 * Valores desconhecidos ou corrompidos voltam ao padrão.
 */

const PREFIXO = 'lufus.preferencias.'

export const TAMANHOS_TEXTO = [
  { value: 'padrao', label: 'Padrão' },
  { value: 'grande', label: 'Grande' },
  { value: 'muito-grande', label: 'Muito grande' },
]

export const PREFERENCIAS_PADRAO = Object.freeze({
  tamanhoTexto: 'padrao',
  reduzirMovimento: false,
  paginaInicial: 'visao-geral',
})

function normalizar(bruto) {
  const p = bruto && typeof bruto === 'object' ? bruto : {}
  return Object.freeze({
    tamanhoTexto: TAMANHOS_TEXTO.some((t) => t.value === p.tamanhoTexto)
      ? p.tamanhoTexto
      : PREFERENCIAS_PADRAO.tamanhoTexto,
    reduzirMovimento: p.reduzirMovimento === true,
    paginaInicial:
      typeof p.paginaInicial === 'string' ? p.paginaInicial : PREFERENCIAS_PADRAO.paginaInicial,
  })
}

function lerBruto(idUsuario) {
  try {
    return localStorage.getItem(PREFIXO + idUsuario)
  } catch {
    return null
  }
}

// Instantâneo estável por usuário, exigido por useSyncExternalStore.
const cache = new Map()

export function lerPreferencias(idUsuario) {
  if (idUsuario == null) return PREFERENCIAS_PADRAO
  const bruto = lerBruto(idUsuario)
  const anterior = cache.get(idUsuario)
  if (anterior && anterior.bruto === bruto) return anterior.valor
  let valor = PREFERENCIAS_PADRAO
  try {
    valor = bruto == null ? PREFERENCIAS_PADRAO : normalizar(JSON.parse(bruto))
  } catch {
    // Conteúdo inválido: usa o padrão.
  }
  cache.set(idUsuario, { bruto, valor })
  return valor
}

const ouvintes = new Set()
const avisar = () => ouvintes.forEach((ouvinte) => ouvinte())

function inscrever(ouvinte) {
  ouvintes.add(ouvinte)
  // Mantém outras abas do mesmo navegador sincronizadas.
  window.addEventListener('storage', ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
    window.removeEventListener('storage', ouvinte)
  }
}

/** Grava as alterações do usuário. Devolve false se o navegador recusar a gravação. */
export function salvarPreferencias(idUsuario, alteracoes) {
  const valor = normalizar({ ...lerPreferencias(idUsuario), ...alteracoes })
  try {
    localStorage.setItem(PREFIXO + idUsuario, JSON.stringify(valor))
  } catch {
    return false
  }
  avisar()
  return true
}

/** [preferências, salvar] do usuário informado (padrão quando não há usuário). */
export function usePreferencias(idUsuario) {
  const preferencias = useSyncExternalStore(
    inscrever,
    () => lerPreferencias(idUsuario),
    () => PREFERENCIAS_PADRAO,
  )
  const salvar = useCallback((alteracoes) => salvarPreferencias(idUsuario, alteracoes), [idUsuario])
  return [preferencias, salvar]
}

/** Aplica tamanho do texto e redução de movimento no elemento <html>. */
export function aplicarNoDocumento(preferencias, raiz = document.documentElement) {
  if (preferencias.tamanhoTexto === 'padrao') delete raiz.dataset.tamanhoTexto
  else raiz.dataset.tamanhoTexto = preferencias.tamanhoTexto
  if (preferencias.reduzirMovimento) raiz.dataset.reduzirMovimento = ''
  else delete raiz.dataset.reduzirMovimento
}

/**
 * Destino da página inicial preferida: uma das áreas do menu que o usuário
 * pode acessar; se a área deixou de ser acessível, a Visão Geral.
 */
export function destinoPaginaInicial(user, paginaInicial) {
  return areasVisiveis(user).find((item) => item.area === paginaInicial)?.to ?? PATHS.visaoGeral
}

/*
 * A página inicial vale uma vez por entrada na plataforma: na primeira tela
 * interna aberta na raiz após o login. O marcador fica no sessionStorage da
 * aba (como a sessão simulada) e é removido ao sair.
 */
const MARCADOR_ENTRADA = 'lufus.paginaInicial.aplicada'

export function consumirEntrada(idUsuario) {
  try {
    if (sessionStorage.getItem(MARCADOR_ENTRADA) === String(idUsuario)) return false
    sessionStorage.setItem(MARCADOR_ENTRADA, String(idUsuario))
  } catch {
    return false
  }
  return true
}

export function encerrarEntrada() {
  try {
    sessionStorage.removeItem(MARCADOR_ENTRADA)
  } catch {
    // Sem sessionStorage: nada a limpar.
  }
}
