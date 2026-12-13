import { byId, notFound, requireById } from '../domain/base'
import {
  alocarUsuario,
  criarUsuario,
  editarUsuario,
  inativarUsuario,
  reativarUsuario,
} from '../domain/usuarios'
import { codigoDemanda, departamentoView, equipeView, usuarioView } from '../domain/views'
import { contemTexto, get, post, put } from './utils'

/**
 * Usuários, perfis, funções e estrutura organizacional. Alterações de contas
 * (Administrador, IS-11) e alocação (Gerente, IS-12): regras em domain/usuarios.js.
 */
export const organizacaoHandlers = [
  get('/usuarios', ({ db, query }) => {
    const ativo = query.get('ativo')
    return db.usuarios
      .filter((u) => ativo == null || String(u.ativo) === ativo)
      .filter((u) => contemTexto(query.get('busca'), u.nome_completo, u.email, u.username))
      .map((u) => usuarioView(db, u))
  }),

  get('/usuarios/:id', ({ db, params }) =>
    usuarioView(db, requireById(db, 'usuarios', params.id, 'Usuário')),
  ),

  post('/usuarios', (ctx) => usuarioView(ctx.db, criarUsuario(ctx, ctx.body)), { status: 201 }),

  put('/usuarios/:id', (ctx) => usuarioView(ctx.db, editarUsuario(ctx, ctx.params.id, ctx.body))),

  post('/usuarios/:id/inativar', (ctx) => usuarioView(ctx.db, inativarUsuario(ctx, ctx.params.id))),

  post('/usuarios/:id/reativar', (ctx) => usuarioView(ctx.db, reativarUsuario(ctx, ctx.params.id))),

  put('/usuarios/:id/alocacao', (ctx) => {
    const { usuario, desatribuidas } = alocarUsuario(ctx, ctx.params.id, ctx.body)
    return {
      usuario: usuarioView(ctx.db, usuario),
      desatribuidas: desatribuidas.map((d) => codigoDemanda(d.numero_demanda)),
    }
  }),

  get('/operacao', ({ db }) => db.operacao),

  get('/departamentos', ({ db }) => db.departamentos.map((d) => departamentoView(db, d))),

  get('/departamentos/:id', ({ db, params }) => {
    const departamento = byId(db, 'departamentos', params.id)
    if (!departamento) throw notFound('Departamento')
    return departamentoView(db, departamento)
  }),

  get('/equipes', ({ db, query }) => {
    const departamento = query.get('departamento')
    return db.equipes
      .filter((e) => !departamento || e.id_departamento === Number(departamento))
      .map((e) => equipeView(db, e))
  }),

  get('/equipes/:id', ({ db, params }) =>
    equipeView(db, requireById(db, 'equipes', params.id, 'Equipe')),
  ),
]
