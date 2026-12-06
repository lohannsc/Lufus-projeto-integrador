import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as demandas from '../demandas'
import * as tickets from '../tickets'
import { queryKeys } from './keys'

/*
 * Tickets e Demandas. Toda alteração invalida Tickets, Demandas e a ocupação
 * das Equipes, pois um mesmo registro aparece em filas, detalhes, painéis e
 * limites (ex.: assumir uma Demanda altera a fila da Equipe, a fila pessoal,
 * o Ticket de origem e a ocupação do atendente).
 */

export const useTickets = (filtros = {}) =>
  useQuery({ queryKey: queryKeys.tickets(filtros), queryFn: () => tickets.listarTickets(filtros) })

export const useTicket = (id) =>
  useQuery({
    queryKey: queryKeys.ticket(id),
    queryFn: () => tickets.obterTicket(id),
    enabled: id != null,
  })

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
export const useEnviarParaValidacao = () => useAtendimentoMutation(demandas.enviarParaValidacao)
export const useValidarDemanda = () =>
  useAtendimentoMutation(({ id, decisao, parecer }) =>
    demandas.validarDemanda(id, { decisao, parecer }),
  )
export const useAssentamentoDemanda = () =>
  useAtendimentoMutation(({ id, conteudo }) => demandas.registrarAssentamentoDemanda(id, conteudo))
export const useServicoExecutado = () =>
  useAtendimentoMutation(({ id, ...dados }) => demandas.registrarServicoExecutado(id, dados))

// Tickets ----------------------------------------------------------------
export const useCriarDemanda = () =>
  useAtendimentoMutation(({ idTicket, ...dados }) => tickets.criarDemanda(idTicket, dados))
export const useAssentamentoTicket = () =>
  useAtendimentoMutation(({ id, conteudo }) => tickets.registrarAssentamentoTicket(id, conteudo))
export const useEncerrarTicket = () =>
  useAtendimentoMutation(({ id, ...dados }) => tickets.encerrarTicket(id, dados))
export const useCancelarTicket = () =>
  useAtendimentoMutation(({ id, justificativa }) => tickets.cancelarTicket(id, justificativa))
