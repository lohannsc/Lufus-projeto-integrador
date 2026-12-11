import { describe, expect, it } from 'vitest'
import { identificarTicketReal, ehTicketReal, filtrarTicketsReais } from './ticketsReal'

describe('tickets reais no módulo existente', () => {
  const ticket = { id_ticket: 2, codigo: 'TK-2', assunto: 'Acesso', nome_solicitante: 'Cliente', email_solicitante: 'cliente@demo.local', status: {codigo: 'na-fila'}, id_usuario_responsavel_triagem: null }
  it('preserva a chave do banco e evita colisão com IDs MSW', () => {
    const real = identificarTicketReal({ ...ticket, ticket_anterior: {id_ticket: 1} })
    expect(real.id_ticket_real).toBe(2)
    expect(real.id_ticket).toBe('real-2')
    expect(real.ticket_anterior.id_ticket).toBe('real-1')
    expect(ehTicketReal(real.id_ticket)).toBe(true)
    expect(ehTicketReal(2)).toBe(false)
  })
  it('aplica filtros da fila real sem confundir usuário simulado e real', () => {
    const rows = [identificarTicketReal(ticket)]
    expect(filtrarTicketsReais(rows, {busca: 'ACESSO', status: ['na-fila']}, 10)).toHaveLength(1)
    expect(filtrarTicketsReais(rows, {responsavel: 'eu'}, 10)).toHaveLength(0)
    expect(filtrarTicketsReais(rows, {responsavel: 'nenhum'}, 10)).toHaveLength(1)
  })
})
