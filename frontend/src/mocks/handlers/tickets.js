import { byId, requireById } from '../domain/base'
import {
  assumirTicket,
  cancelarTicket,
  criarDemanda,
  encerrarTicket,
  registrarAssentamentoTicket,
} from '../domain/tickets'
import { demandaView, ticketDetalhe, ticketView } from '../domain/views'
import { contemTexto, get, lista, post } from './utils'

const CREATED = { status: 201 }

/** Tickets (RN §3). Filtros: status (códigos), responsavel (id | eu | nenhum), busca. */
export const ticketsHandlers = [
  get('/tickets', ({ db, usuario, query }) => {
    const status = lista(query, 'status')
    const responsavel = query.get('responsavel')
    const idResponsavel =
      responsavel === 'eu'
        ? usuario.id_usuario
        : responsavel === 'nenhum'
          ? null
          : Number(responsavel)

    return db.tickets
      .filter(
        (t) =>
          !status.length || status.includes(byId(db, 'statusTicket', t.id_status_ticket).codigo),
      )
      .filter((t) => !responsavel || t.id_usuario_responsavel_triagem === idResponsavel)
      .filter((t) =>
        contemTexto(
          query.get('busca'),
          `TK-${t.numero_ticket}`,
          t.assunto,
          t.nome_solicitante,
          t.email_solicitante,
        ),
      )
      .sort((a, b) => b.data_abertura.localeCompare(a.data_abertura))
      .map((t) => ticketView(db, t))
  }),

  get('/tickets/:id', ({ db, params, agora }) =>
    ticketDetalhe(db, requireById(db, 'tickets', params.id, 'Ticket'), agora),
  ),

  post('/tickets/:id/assumir', (ctx) => ticketView(ctx.db, assumirTicket(ctx, ctx.params.id))),

  post(
    '/tickets/:id/demandas',
    (ctx) => demandaView(ctx.db, criarDemanda(ctx, ctx.params.id, ctx.body), ctx.agora),
    CREATED,
  ),

  post(
    '/tickets/:id/assentamentos',
    (ctx) => registrarAssentamentoTicket(ctx, ctx.params.id, ctx.body),
    CREATED,
  ),

  post('/tickets/:id/encerrar', (ctx) =>
    ticketView(ctx.db, encerrarTicket(ctx, ctx.params.id, ctx.body)),
  ),

  post('/tickets/:id/cancelar', (ctx) =>
    ticketView(ctx.db, cancelarTicket(ctx, ctx.params.id, ctx.body)),
  ),
]
