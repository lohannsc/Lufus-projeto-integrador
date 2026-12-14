import { api } from './http'

/**
 * Auditoria Geral (IS-13; PA-14): consulta somente leitura, exclusiva do
 * Administrador. Filtros: inicio e fim (AAAA-MM-DD), usuario (id ou
 * "sistema"), tipo de evento e modulo. Devolve os eventos e o catálogo dos
 * filtros (módulos, tipos e autores).
 */
export const consultarAuditoria = (filtros = {}) => api.get('/auditoria', filtros)
