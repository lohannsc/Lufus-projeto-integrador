import { api } from './http'

/** Perfis, funções, status e prioridades. */
export const obterReferencias = () => api.get('/referencias')

/** Categorias, Subcategorias, Tipos de Serviço e Serviços. */
export const obterCatalogo = () => api.get('/catalogo')
