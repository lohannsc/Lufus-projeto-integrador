// Cliente dos módulos de negócio legados (MSW /api).
// JWT e PostgREST usam exclusivamente services/auth.js.
export const SESSION_HEADER = 'X-Lufus-Usuario'

const BASE_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '')

let sessionUserId = null

export function setSessionUser(id) {
  sessionUserId = id ?? null
}

/** Erro de API com status HTTP, código estável e mensagem exibível. */
export class ApiError extends Error {
  constructor(status, codigo, mensagem) {
    super(mensagem)
    this.name = 'ApiError'
    this.status = status
    this.codigo = codigo
  }
}

function buildUrl(path, params) {
  const origin = globalThis.location?.origin ?? 'http://localhost'
  const url = new URL(`${BASE_URL}${path}`, origin)
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value == null || value === '' || (Array.isArray(value) && !value.length)) continue
    url.searchParams.set(key, Array.isArray(value) ? value.join(',') : value)
  }
  return url
}

export async function request(path, { method = 'GET', params, body } = {}) {
  const url = buildUrl(path, params)
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (
    sessionUserId != null &&
    url.origin === (globalThis.location?.origin ?? 'http://localhost') &&
    url.pathname.startsWith('/api/')
  )
    headers[SESSION_HEADER] = String(sessionUserId)

  let response
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'FALHA_DE_REDE', 'Não foi possível se comunicar com o servidor.')
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.codigo ?? 'ERRO_DESCONHECIDO',
      data?.mensagem ?? 'Não foi possível concluir a operação.',
    )
  }
  return data
}

export const api = {
  get: (path, params) => request(path, { params }),
  post: (path, body = {}) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
}
