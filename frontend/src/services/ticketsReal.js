// IDs da navegação são separados dos IDs numéricos de demonstração.
// O id_ticket_real conserva a chave original do PostgreSQL.
export const ehTicketReal = (id) => typeof id === 'string' && /^real-\d+$/.test(id)

export function identificarTicketReal(ticket) {
  return {
    ...ticket,
    real: true,
    id_ticket_real: ticket.id_ticket,
    id_ticket: `real-${ticket.id_ticket}`,
    ...(ticket.ticket_anterior ? { ticket_anterior: identificarTicketReal(ticket.ticket_anterior) } : {}),
  }
}

export function filtrarTicketsReais(rows, filtros, usuarioId) {
  const busca = String(filtros.busca ?? '').toLocaleLowerCase('pt-BR')
  return rows.filter((t) => {
    const responsavel = t.id_usuario_responsavel_triagem
    const esperado = filtros.responsavel === 'eu' ? usuarioId : filtros.responsavel === 'nenhum' ? null : Number(filtros.responsavel)
    return (!filtros.status?.length || filtros.status.includes(t.status?.codigo)) &&
      (!filtros.responsavel || responsavel === esperado) &&
      (!busca || [t.codigo, t.assunto, t.nome_solicitante, t.email_solicitante].join(' ').toLocaleLowerCase('pt-BR').includes(busca))
  })
}
