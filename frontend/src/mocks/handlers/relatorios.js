import { servicosRealizadosConfirmados } from '../domain/relatorios'
import { get } from './utils'

/**
 * Relatório de produtividade de Serviços realizados (Documento Mestre §12.7).
 * Rota da API simulada; o backend ainda não define este endpoint.
 * Filtros: inicio e fim (ISO 8601; intervalo [inicio, fim)).
 */
export const relatoriosHandlers = [
  get('/relatorios/servicos-realizados', (ctx) =>
    servicosRealizadosConfirmados(ctx, {
      inicio: ctx.query.get('inicio'),
      fim: ctx.query.get('fim'),
    }),
  ),
]
