/*
 * Regras de exibição da Triagem (RN §3.4, §3.6 e §12.3), sem componentes.
 *
 * RN §12.3: a Triagem é operacional para o Atendente de Triagem e de consulta
 * para as demais funções. As operações continuam sendo validadas pela API;
 * a interface apenas não oferece ações que a função não pode executar.
 */

export const podeOperarTriagem = (user) => user?.funcao === 'triagem'

/** Status finais do Ticket (não reabrem; RN §3.6). */
export const ticketFinalizado = (ticket) =>
  ['encerrado', 'cancelado'].includes(ticket.status.codigo)

/** "2 demandas · 1 validada" / "0 criadas" (como no protótipo). */
export function resumoDemandas(ticket) {
  const total = ticket.total_demandas
  if (!total) return '0 criadas'
  const validadas = ticket.demandas_encerradas
  return `${total} ${total === 1 ? 'demanda' : 'demandas'} · ${validadas} ${
    validadas === 1 ? 'validada' : 'validadas'
  }`
}

const FORMATO_DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** "04/12/2026, 10:15" (horário de Brasília). */
export const dataHora = (data) => FORMATO_DATA_HORA.format(new Date(data))
