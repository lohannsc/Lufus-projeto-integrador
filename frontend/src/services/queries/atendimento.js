import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as demandas from '../demandas'
import * as tickets from '../tickets'
import { queryKeys } from './keys'
import { useSession } from '@/app/session/session-context'
import { ticketsReais } from '../auth'
import { identificarTicketReal, ehTicketReal, filtrarTicketsReais } from '../ticketsReal'
import { useReferencias } from './referencias'

/*
 * Tickets e Demandas. Toda alteração invalida Tickets, Demandas e a ocupação
 * das Equipes, pois um mesmo registro aparece em filas, detalhes, painéis e
 * limites (ex.: assumir uma Demanda altera a fila da Equipe, a fila pessoal,
 * o Ticket de origem e a ocupação do atendente).
 */

export function useTickets(filtros = {}, { simulado = false } = {}) {
  const { user, token } = useSession()
  const real = Boolean(user?.real && !simulado)
  // Uma única consulta real compartilhada entre a fila e os contadores.
  return useQuery({
    queryKey: real ? ['tickets', 'reais', 'lista', user.realId] : queryKeys.tickets(filtros),
    queryFn: () => real ? ticketsReais.listar(token) : tickets.listarTickets(filtros),
    select: real ? (rows) => filtrarTicketsReais(rows.map(identificarTicketReal), filtros, user.realId) : undefined,
    refetchInterval: real ? 5000 : false,
  })
}

export function useStatusTickets() {
  const { user, token } = useSession()
  const real = Boolean(user?.real)
  const simulados = useReferencias({ enabled: !real })
  const reais = useQuery({
    queryKey: ['tickets', 'reais', 'status', user?.realId],
    queryFn: () => ticketsReais.status(token), enabled: real,
  })
  return real ? reais : { ...simulados, data: simulados.data?.status_ticket }
}

export function useTicket(id) {
  const { user, token } = useSession()
  const real = ehTicketReal(id)
  return useQuery({
    queryKey: queryKeys.ticket(id),
    queryFn: () => real ? ticketsReais.detalhes(token, id.slice(5)).then(identificarTicketReal) : tickets.obterTicket(id),
    enabled: id != null && (!real || Boolean(user?.real && token)),
    refetchInterval: real ? 5000 : false,
  })
}

export const useDemandas = (filtros = {}) =>
  useQuery({
    queryKey: queryKeys.demandas(filtros),
    queryFn: () => demandas.listarDemandas(filtros),
  })

export const useDemanda = (id) =>
  useQuery({
    queryKey: queryKeys.demanda(id),
    queryFn: () => demandas.obterDemanda(id),
    enabled: id != null,
  })

function useAtendimentoMutation(mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all(
        [['tickets'], ['demandas'], ['organizacao', 'equipes'], queryKeys.limites].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}

// Demandas ---------------------------------------------------------------
export const useAssumirDemanda = () => useAtendimentoMutation(demandas.assumirDemanda)
export const useRetirarDemanda = () =>
  useAtendimentoMutation(({ id, observacao }) => demandas.retirarDemanda(id, observacao))
export const useRedistribuirDemanda = () =>
  useAtendimentoMutation(({ id, ...dados }) => demandas.redistribuirDemanda(id, dados))
export const useEnviarDemandaParaFila = () =>
  useAtendimentoMutation(({ id, ...dados }) => demandas.enviarDemandaParaFila(id, dados))
export const useTransferirDemanda = () =>
  useAtendimentoMutation(({ id, ...dados }) => demandas.transferirDemanda(id, dados))
export const useEnviarParaValidacao = () => useAtendimentoMutation(demandas.enviarParaValidacao)
export const useSolicitarCancelamento = () =>
  useAtendimentoMutation(({ id, justificativa }) =>
    demandas.solicitarCancelamento(id, justificativa),
  )
export const useReencaminharDemanda = () => useAtendimentoMutation(demandas.reencaminharDemanda)
export const useEncaminharDemanda = () =>
  useAtendimentoMutation(({ id, idUsuario }) => demandas.encaminharDemanda(id, idUsuario))
export const useCancelarDemanda = () =>
  useAtendimentoMutation(({ id, justificativa }) => demandas.cancelarDemanda(id, justificativa))
export const useValidarDemanda = () =>
  useAtendimentoMutation(({ id, decisao, parecer }) =>
    demandas.validarDemanda(id, { decisao, parecer }),
  )
export const useAssentamentoDemanda = () =>
  useAtendimentoMutation(({ id, conteudo }) => demandas.registrarAssentamentoDemanda(id, conteudo))
// Checklist — Serviços realizados. Atualiza a Demanda e o Catálogo (novo serviço).
function useChecklistMutation(mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all(
        [['demandas'], queryKeys.catalogoServicos].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}
export const useAdicionarServicoRealizado = () =>
  useChecklistMutation(({ id, ...dados }) => demandas.adicionarServicoRealizado(id, dados))
export const useMarcarServicoRealizado = () =>
  useChecklistMutation(({ idItem, marcado }) => demandas.marcarServicoRealizado(idItem, marcado))
export const useExcluirServicoRealizado = () =>
  useChecklistMutation(demandas.excluirServicoRealizado)
export const useRestaurarServicoRealizado = () =>
  useChecklistMutation(demandas.restaurarServicoRealizado)

// Tickets ----------------------------------------------------------------
export const useAssumirTicket = () => useAtendimentoMutation(tickets.assumirTicket)
export const useCriarDemanda = () =>
  useAtendimentoMutation(({ idTicket, ...dados }) => tickets.criarDemanda(idTicket, dados))
export const useAssentamentoTicket = () =>
  useAtendimentoMutation(({ id, conteudo }) => tickets.registrarAssentamentoTicket(id, conteudo))
export const useEncerrarTicket = () =>
  useAtendimentoMutation(({ id, ...dados }) => tickets.encerrarTicket(id, dados))
export const useCancelarTicket = () =>
  useAtendimentoMutation(({ id, justificativa }) => tickets.cancelarTicket(id, justificativa))
