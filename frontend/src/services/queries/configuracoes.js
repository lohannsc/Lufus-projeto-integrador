import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as configuracoes from '../configuracoes'
import { atualizarMeuPerfil } from '../sessao'
import { queryKeys } from './keys'

export const useConfiguracaoSla = () =>
  useQuery({ queryKey: queryKeys.sla, queryFn: configuracoes.obterConfiguracaoSla })

export const useLimites = () =>
  useQuery({ queryKey: queryKeys.limites, queryFn: configuracoes.obterLimites })

/** A resposta já traz a configuração atualizada: grava direto no cache. */
function useConfiguracaoMutation(queryKey, mutationFn, invalidar = []) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKey, data)
      return Promise.all(invalidar.map((key) => queryClient.invalidateQueries({ queryKey: key })))
    },
  })
}

export const useAtualizarSla = () =>
  useConfiguracaoMutation(queryKeys.sla, configuracoes.atualizarConfiguracaoSla)
export const useRestaurarSlaPadrao = () =>
  useConfiguracaoMutation(queryKeys.sla, configuracoes.restaurarSlaPadrao)
export const useAtualizarLimite = () =>
  useConfiguracaoMutation(
    queryKeys.limites,
    ({ idEquipe, limite }) => configuracoes.atualizarLimite(idEquipe, limite),
    [
      ['organizacao', 'equipes'],
      ['organizacao', 'equipe'],
    ],
  )

/** Meu Perfil: atualiza também o usuário da sessão (nome no cabeçalho). */
export function useAtualizarMeuPerfil() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: atualizarMeuPerfil,
    onSuccess: (usuario) => {
      queryClient.setQueryData(queryKeys.sessao(usuario.id_usuario), usuario)
      return queryClient.invalidateQueries({ queryKey: ['organizacao'] })
    },
  })
}
