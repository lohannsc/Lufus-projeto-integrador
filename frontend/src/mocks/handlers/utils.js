import { delay, http, HttpResponse } from 'msw'
import { SESSION_HEADER } from '@/services/http'
import { agora, commit, getDb } from '../db'
import { byId, DomainError } from '../domain/base'
import { processarVencimentos } from '../domain/demandas'

/*
 * Infraestrutura comum dos handlers: rota sob /api (qualquer origem), latência
 * simulada, identificação do usuário da sessão simulada, conversão de
 * DomainError em resposta HTTP e gravação do estado após alterações.
 */

const LATENCIA_MS = import.meta.env.MODE === 'test' ? 0 : 150

const path = (rota) => `*/api${rota}`

export const erro = (status, codigo, mensagem) =>
  HttpResponse.json({ codigo, mensagem }, { status })

/** Usuário ativo identificado pelo cabeçalho da sessão simulada. */
function usuarioDaSessao(db, request) {
  const id = Number(request.headers.get(SESSION_HEADER))
  const usuario = Number.isInteger(id) ? byId(db, 'usuarios', id) : null
  return usuario?.ativo ? usuario : null
}

async function corpo(request) {
  if (!request.headers.get('content-type')?.includes('application/json')) return {}
  try {
    return await request.json()
  } catch {
    return {}
  }
}

/**
 * Cria um handler autenticado.
 * O resolver recebe `{ db, usuario, agora, params, query, body }` e devolve o
 * corpo JSON da resposta (ou uma Response pronta).
 */
function rota(metodo, caminho, resolver, { alteracao = false, status = 200 } = {}) {
  return http[metodo](path(caminho), async ({ request, params }) => {
    await delay(LATENCIA_MS)
    const db = getDb()
    const usuario = usuarioDaSessao(db, request)
    if (!usuario) return erro(401, 'NAO_AUTENTICADO', 'Sessão inválida ou expirada.')

    try {
      // Monitoramento automático do SLA (fila Vencida), como um processo agendado.
      const vencidas = processarVencimentos(db, agora())
      const resultado = await resolver({
        db,
        usuario,
        agora: agora(),
        params,
        query: new URL(request.url).searchParams,
        body: alteracao ? await corpo(request) : undefined,
      })
      if (alteracao || vencidas) commit()
      return resultado instanceof Response ? resultado : HttpResponse.json(resultado, { status })
    } catch (e) {
      if (e instanceof DomainError) return erro(e.status, e.codigo, e.message)
      throw e
    }
  })
}

export const get = (caminho, resolver) => rota('get', caminho, resolver)
export const post = (caminho, resolver, opcoes) =>
  rota('post', caminho, resolver, { alteracao: true, ...opcoes })
export const put = (caminho, resolver) => rota('put', caminho, resolver, { alteracao: true })
export const patch = (caminho, resolver) => rota('patch', caminho, resolver, { alteracao: true })

/** Filtro de texto simples, sem acentuação nem caixa. */
export function contemTexto(busca, ...campos) {
  if (!busca) return true
  const normalizar = (texto) =>
    String(texto ?? '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
  const termo = normalizar(busca)
  return campos.some((campo) => normalizar(campo).includes(termo))
}

/** Lista de valores separados por vírgula em um parâmetro de consulta. */
export const lista = (query, nome) => query.get(nome)?.split(',').filter(Boolean) ?? []
