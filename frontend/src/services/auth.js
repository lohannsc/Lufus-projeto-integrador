import { ApiError } from './http'

export const AUTH_URL = (import.meta.env.VITE_AUTH_URL || 'http://localhost:8000').replace(/\/$/, '')
export const POSTGREST_URL = (import.meta.env.VITE_POSTGREST_URL || 'http://localhost:3001').replace(/\/$/, '')

async function send(base, path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  let response
  try {
    response = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(10000) })
  } catch {
    throw new ApiError(0, 'REDE', `Não foi possível alcançar ${base}. Confira servidor e CORS.`)
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const detail = data?.detail
    const msg = Array.isArray(detail) ? detail.map((d) => `${d.loc?.at(-1)}: ${d.msg}`).join('; ') : detail
    throw new ApiError(response.status, data?.code ?? 'HTTP', msg || data?.message || `HTTP ${response.status}`)
  }
  return data
}
export const auth = {
  login: (login, senha) => send(AUTH_URL, '/auth/login', { method: 'POST', body: { login, senha } }),
  register: (body) => send(AUTH_URL, '/auth/register', { method: 'POST', body }),
  me: (token) => send(AUTH_URL, '/auth/me', { token }),
  logout: (token) => send(AUTH_URL, '/auth/logout', { method: 'POST', token }),
  changePassword: (token, body) => send(AUTH_URL, '/auth/alterar-senha', { method: 'POST', token, body }),
}
export const probePostgrest = (token) => {
  if (!token) throw new ApiError(401, 'SEM_TOKEN', 'Faça login real primeiro.')
  return send(POSTGREST_URL, '/ticket?select=id_ticket&limit=1', { token }).then((rows) => {
    if (!Array.isArray(rows)) throw new ApiError(502, 'RESPOSTA_INVALIDA', 'O PostgREST não retornou uma lista JSON válida.')
    return rows
  })
}
export const getOperationalFunction = (token, id) => send(POSTGREST_URL, `/funcao_operacional?select=nome&id_funcao_operacional=eq.${encodeURIComponent(id)}`, { token })

export const listDevAccounts = (token) => send(POSTGREST_URL, '/usuario?select=id_usuario,username,nome_completo,id_funcao_operacional&ativo=eq.true&order=nome_completo.asc', { token })

// Consultas de tickets reais (todas as origens), com JWT.
export const ticketsReais = {
  listar: (token) => send(AUTH_URL, '/tickets', { token }),
  status: (token) => send(AUTH_URL, '/tickets/status', { token }),
  detalhes: (token, id) => send(AUTH_URL, `/tickets/${encodeURIComponent(id)}`, { token }),
}
