import { api, ApiError } from './http'
import { ehTicketReal } from './ticketsReal'

function idSimulado(id) {
  if (ehTicketReal(id)) throw new ApiError(409, 'TICKET_REAL', 'Esta ação ainda não está integrada ao PostgreSQL.')
  return id
}

/** Filtros: status (lista de códigos), responsavel (id | 'eu' | 'nenhum'), busca. */
export const listarTickets = (filtros) => api.get('/tickets', filtros)
export const obterTicket = (id) => api.get(`/tickets/${id}`)

/** Assumir Ticket: o usuário passa a ser o Responsável pelo Ticket. */
export const assumirTicket = (idTicket) => api.post(`/tickets/${idSimulado(idTicket)}/assumir`)

export const criarDemanda = (idTicket, dados) => api.post(`/tickets/${idSimulado(idTicket)}/demandas`, dados)
export const registrarAssentamentoTicket = (idTicket, conteudo) =>
  api.post(`/tickets/${idSimulado(idTicket)}/assentamentos`, { conteudo })
export const encerrarTicket = (idTicket, dados) => api.post(`/tickets/${idSimulado(idTicket)}/encerrar`, dados)
export const cancelarTicket = (idTicket, justificativa) =>
  api.post(`/tickets/${idSimulado(idTicket)}/cancelar`, { justificativa })
