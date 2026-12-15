/*
 * Regras de exibição da Triagem (RN §3.4, §3.6 e §12.3), sem componentes.
 *
 * RN §12.3: a Triagem é operacional para o Atendente de Triagem e de consulta
 * para as demais funções. As operações continuam sendo validadas pela API;
 * a interface apenas não oferece ações que a função não pode executar.
 */

export const podeOperarTriagem = (user) => user?.funcao === 'triagem'

/**
 * Criação de Demanda: Atendente de Triagem e Gerente (contingência operacional
 * da Triagem; Matriz de Permissões, 13/12/2026). Espelha a regra da API
 * (mocks/domain/tickets.js, criarDemanda); não libera outras operações.
 */
export const podeCriarDemanda = (user) => ['triagem', 'gerente'].includes(user?.funcao)

/**
 * Encerramento e cancelamento do Ticket (PA-1.5, PA-3.7 e PA-3.8): Central de
 * Atendimento e Gerente, sob as mesmas regras. Espelha a API
 * (mocks/domain/tickets.js).
 */
export const podeFinalizarTicket = (user) => ['triagem', 'gerente'].includes(user?.funcao)

/** Demanda criada e ainda não encaminhada à Equipe (PA-3.3). */
export const aguardaEncaminhamento = (demanda) => demanda.encaminhada === false

/** Status finais do Ticket (não reabrem; RN §3.6). */
export const ticketFinalizado = (ticket) =>
  ['encerrado', 'cancelado'].includes(ticket.status?.codigo)

/**
 * Finalização: Tickets em aberto com Demandas e todas elas Validadas.
 * `validadas` são as Demandas com o código interno `encerrada`; as canceladas
 * não contam como validadas.
 */
export function prontosParaEncerrar(tickets, validadas) {
  const porTicket = new Map()
  validadas.forEach(({ ticket }) =>
    porTicket.set(ticket.id_ticket, (porTicket.get(ticket.id_ticket) ?? 0) + 1),
  )
  return tickets.filter(
    (t) =>
      !ticketFinalizado(t) &&
      t.total_demandas > 0 &&
      porTicket.get(t.id_ticket) === t.total_demandas,
  )
}

/** Ticket ainda sem status (NULL): exibido como "Sem status" (Documento Mestre §7.3). */
export const SEM_STATUS = 'Sem status'
export const nomeStatusTicket = (ticket) => ticket.status?.nome ?? SEM_STATUS
/** Código usado nos filtros para o Ticket sem status. */
export const FILTRO_SEM_STATUS = 'sem-status'
export const codigoFiltroTicket = (ticket) => ticket.status?.codigo ?? FILTRO_SEM_STATUS

/**
 * Assumir Ticket (Documento Mestre §7.5): Atendente de Triagem, Ticket não
 * finalizado e ainda não sob a responsabilidade do próprio usuário. Vale também
 * para Tickets já atribuídos a outro atendente.
 */
export const podeAssumirTicket = (user, ticket) =>
  podeOperarTriagem(user) &&
  !ticketFinalizado(ticket) &&
  ticket.responsavel_triagem?.id_usuario !== user.id

/** Ticket sem Demandas: prioridade nula (Documento Mestre §9; RD §13). */
export const SEM_PRIORIDADE = 'Sem prioridade'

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
