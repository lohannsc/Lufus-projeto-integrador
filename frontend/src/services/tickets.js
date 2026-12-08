import { api } from './http'

/** Filtros: status (lista de códigos), responsavel (id | 'eu' | 'nenhum'), busca. */
export const listarTickets = (filtros) => api.get('/tickets', filtros)
export const obterTicket = (id) => api.get(`/tickets/${id}`)

/** Assumir Ticket: o usuário passa a ser o Responsável pelo Ticket. */
export const assumirTicket = (idTicket) => api.post(`/tickets/${idTicket}/assumir`)

export const criarDemanda = (idTicket, dados) => api.post(`/tickets/${idTicket}/demandas`, dados)
export const registrarAssentamentoTicket = (idTicket, conteudo) =>
  api.post(`/tickets/${idTicket}/assentamentos`, { conteudo })
export const encerrarTicket = (idTicket, dados) => api.post(`/tickets/${idTicket}/encerrar`, dados)
export const cancelarTicket = (idTicket, justificativa) =>
  api.post(`/tickets/${idTicket}/cancelar`, { justificativa })
