import { byId, notFound, requireById } from '../domain/base'
import { departamentoView, equipeView, usuarioView } from '../domain/views'
import { contemTexto, get } from './utils'

/** Usuários, perfis, funções e estrutura organizacional (consulta). */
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
