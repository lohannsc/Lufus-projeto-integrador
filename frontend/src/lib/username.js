/*
 * Nome de usuário nomeSobrenomeNNN (RN §8.3; M-14). Gerador único: a API
 * simulada o usa ao criar a conta e o formulário o usa na prévia.
 */

/** Palavras do nome, só com letras e sem acentos. */
export const palavrasDoNome = (nome) =>
  nome
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^A-Za-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)

/**
 * Próximo identificador: primeiro nome + último sobrenome (camelCase, sem
 * acentos) e o próximo número da sequência global de três dígitos. A
 * sequência parte do maior número já emitido, inclusive de contas inativas,
 * por isso nunca é reutilizada. Nulo enquanto faltar nome ou sobrenome.
 */
export function proximoUsername(usuarios, nomeCompleto) {
  const partes = palavrasDoNome(nomeCompleto).map((p) => p.toLowerCase())
  if (partes.length < 2) return null
  const ultimo = partes.at(-1)
  const maior = usuarios.reduce(
    (max, u) => Math.max(max, Number(/(\d+)$/.exec(u.username ?? '')?.[1] ?? 0)),
    0,
  )
  return `${partes[0]}${ultimo.charAt(0).toUpperCase()}${ultimo.slice(1)}${String(maior + 1).padStart(3, '0')}`
}
