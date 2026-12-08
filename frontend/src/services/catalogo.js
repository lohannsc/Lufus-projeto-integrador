import { api } from './http'

/** Perfis, funções, status e prioridades. */
export const obterReferencias = () => api.get('/referencias')

/** Categorias, Subcategorias, Tipos de Serviço e Serviços. */
export const obterCatalogo = () => api.get('/catalogo')

/** Catálogo de serviços do Checklist: Grupos e serviços, incluindo inativos. */
export const obterCatalogoServicos = () => api.get('/catalogo-servicos')

/** Serviços disponíveis para inclusão cujo nome contém o termo. */
export const buscarServicosCatalogo = (termo) => api.get('/catalogo-servicos/busca', { termo })
