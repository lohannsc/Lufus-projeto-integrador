import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { auth } from '@/services/auth'
import { setSessionUser } from '@/services/http'
import { getDb } from '@/mocks/db'
import { usuarioView } from '@/mocks/domain/views'
import { toSessionUser, VISOES } from '@/app/access'
import { SessionContext } from './session-context'
import { vinculosDaSessao } from './vinculos'
import DemoSessionProvider from './DemoSessionProvider'

const KEY = 'lufus.jwt.session.v1'
const demoMode =
  import.meta.env.MODE === 'test' ||
  (import.meta.env.DEV &&
    import.meta.env.VITE_API_MOCK !== 'false' &&
    sessionStorage.getItem('lufus.dev.demo') === 'true')
const businessMocks = import.meta.env.VITE_API_MOCK !== 'false'
const empty = { status: 'signed-out', token: null, login: '' }
function read() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || localStorage.getItem(KEY))
    if (saved?.token && saved.expiresAt > Date.now()) return { ...saved, status: 'active' }
    if (saved?.login) return { ...empty, status: 'expired', login: saved.login }
  } catch {
    /* sessão inválida */
  }
  return empty
}
function code(nome) {
  return (
    Object.keys(VISOES).find((key) => VISOES[key].label.toLowerCase() === nome?.toLowerCase()) ??
    null
  )
}
async function loadUser(token) {
  const real = await auth.me(token)
  // O perfil autenticado é a única fonte de identidade e cargo real.
  if (!Object.hasOwn(real, 'funcao') || !real.supervisao || !Array.isArray(real.equipes)) {
    throw new Error('Atualize a FastAPI: /auth/me precisa retornar função e vínculos operacionais.')
  }
  const funcao =
    real.funcao && code(real.funcao.nome)
      ? { ...real.funcao, codigo: code(real.funcao.nome) }
      : null
  const perfil = { nome: real.perfil, codigo: code(real.perfil) ?? 'desconhecido' }
  const db = businessMocks ? getDb() : null
  // IDs simulados e reais podem divergir; o username e os cargos devem coincidir.
  const mock = db?.usuarios.find(
    (u) => u.ativo && u.username.toLowerCase() === real.username.toLowerCase(),
  )
  const vinculos = mock ? usuarioView(db, mock) : null
  const mockAvailable = Boolean(
    mock &&
    vinculos.funcao?.codigo === funcao?.codigo &&
    vinculos.perfis.some((p) => p.codigo === perfil.codigo),
  )
  return {
    ...toSessionUser({
      ...real,
      perfis: [perfil],
      funcao,
      ...vinculosDaSessao(real, mockAvailable ? vinculos : null, db),
    }),
    id: mockAvailable ? mock.id_usuario : real.id_usuario,
    realId: real.id_usuario,
    role: real.role,
    username: real.username,
    mockAvailable,
    real: true,
  }
}

function RealSessionProvider({ children }) {
  const client = useQueryClient()
  const [session, setSession] = useState(read)
  const ref = useRef(session)
  const update = useCallback((next) => {
    ref.current = next
    setSessionUser(null)
    sessionStorage.removeItem(KEY)
    localStorage.removeItem(KEY)
    if (next.status === 'active')
      (next.remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(next))
    else if (next.status === 'expired') sessionStorage.setItem(KEY, JSON.stringify(next))
    setSession(next)
  }, [])
  const signIn = useCallback(
    async (login, senha, remember = false) => {
      const result = await auth.login(login, senha)
      if (!result.access_token || !Number.isFinite(result.expires_in))
        throw new Error('Resposta de login inválida.')
      const old = ref.current.token
      if (old) await auth.logout(old).catch(() => {})
      await client.cancelQueries()
      client.clear()
      update({
        status: 'active',
        token: result.access_token,
        expiresAt: Date.now() + result.expires_in * 1000,
        login: result.usuario?.username ?? login,
        remember,
      })
    },
    [client, update],
  )
  const signOut = useCallback(async () => {
    const token = ref.current.token
    update(empty)
    await client.cancelQueries()
    client.clear()
    if (token)
      await auth.logout(token).catch((e) => {
        if (e.status !== 401) throw e
      })
  }, [client, update])
  const expire = useCallback(
    async (revoke = false) => {
      const current = ref.current
      update({ ...empty, status: 'expired', login: current.login })
      await client.cancelQueries()
      client.clear()
      if (revoke && current.token)
        await auth.logout(current.token).catch((e) => {
          if (e.status !== 401) throw e
        })
    },
    [client, update],
  )
  const active = session.status === 'active'
  const query = useQuery({
    queryKey: ['auth', 'me', session.token],
    queryFn: async ({ signal }) => {
      const user = await loadUser(session.token)
      if (!signal.aborted && ref.current.token === session.token)
        setSessionUser(user.mockAvailable ? user.id : null)
      return user
    },
    enabled: active,
    staleTime: 30000,
    refetchOnWindowFocus: true,
    retry: false,
  })
  useEffect(() => {
    if (!active) return
    const timer = setTimeout(
      () => {
        void expire()
      },
      Math.max(0, session.expiresAt - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [active, session.expiresAt, expire])
  useEffect(() => {
    if (active && query.error?.status === 401) void expire()
  }, [active, query.error, expire])
  return (
    <SessionContext.Provider
      value={{
        status: session.status,
        user: active ? (query.data ?? null) : null,
        loading: active && query.isPending,
        error: active ? query.error : null,
        retry: query.refetch,
        token: active ? session.token : null,
        lastLogin: session.login,
        signIn,
        signOut,
        expire,
        real: true,
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export default function SessionProvider({ children }) {
  return demoMode ? (
    <DemoSessionProvider>{children}</DemoSessionProvider>
  ) : (
    <RealSessionProvider>{children}</RealSessionProvider>
  )
}
