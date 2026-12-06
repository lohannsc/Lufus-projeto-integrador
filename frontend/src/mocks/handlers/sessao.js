import { atualizarMeuPerfil } from '../domain/configuracoes'
import { usuarioView } from '../domain/views'
import { get, patch } from './utils'

/** Sessão simulada e Meu Perfil (RN §12.2). */
export const sessaoHandlers = [
  get('/sessao', ({ db, usuario }) => usuarioView(db, usuario)),

  patch('/sessao/perfil', (ctx) => usuarioView(ctx.db, atualizarMeuPerfil(ctx, ctx.body))),
]
