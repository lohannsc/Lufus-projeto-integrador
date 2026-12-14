import { consultarAuditoria } from '../domain/auditoria'
import { get } from './utils'

/*
 * Auditoria Geral (IS-13; PA-14): somente leitura e exclusiva do
 * Administrador. Não há rota de edição ou exclusão de eventos (PA-14.5), e a
 * consulta em si não gera evento (PA-14.2: sem registros de acesso).
 */
export const auditoriaHandlers = [
  get('/auditoria', (ctx) =>
    consultarAuditoria(ctx, {
      inicio: ctx.query.get('inicio'),
      fim: ctx.query.get('fim'),
      usuario: ctx.query.get('usuario'),
      tipo: ctx.query.get('tipo'),
      modulo: ctx.query.get('modulo'),
    }),
  ),
]
