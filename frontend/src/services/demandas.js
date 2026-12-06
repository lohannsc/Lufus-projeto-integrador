import { api } from './http'

/**
 * Filtros: status (lista de códigos), equipe, departamento, ticket,
 * responsavel (id | 'eu' | 'nenhum'), busca.
 */
export const listarDemandas = (filtros) => api.get('/demandas', filtros)
export const obterDemanda = (id) => api.get(`/demandas/${id}`)

export const assumirDemanda = (id) => api.post(`/demandas/${id}/assumir`)
export const retirarDemanda = (id, observacao) =>
  api.post(`/demandas/${id}/retirar`, { observacao })
export const enviarParaValidacao = (id) => api.post(`/demandas/${id}/enviar-validacao`)
/** decisao: 'aprovar' | 'devolver' (parecer obrigatório na devolução). */
export const validarDemanda = (id, { decisao, parecer }) =>
  api.post(`/demandas/${id}/validacao`, { decisao, parecer })
export const registrarAssentamentoDemanda = (id, conteudo) =>
  api.post(`/demandas/${id}/assentamentos`, { conteudo })
export const registrarServicoExecutado = (id, dados) =>
  api.post(`/demandas/${id}/servicos-executados`, dados)
