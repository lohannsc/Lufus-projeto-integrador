import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as organizacao from '../organizacao'
import { queryKeys } from './keys'

export const useOperacao = () =>
  useQuery({ queryKey: queryKeys.operacao, queryFn: organizacao.obterOperacao })

export const useUsuarios = (filtros = {}) =>
  useQuery({
    queryKey: queryKeys.usuarios(filtros),
    queryFn: () => organizacao.listarUsuarios(filtros),
  })

export const useUsuario = (id) =>
  useQuery({
    queryKey: queryKeys.usuario(id),
    queryFn: () => organizacao.obterUsuario(id),
    enabled: id != null,
  })

export const useDepartamentos = () =>
  useQuery({ queryKey: queryKeys.departamentos, queryFn: organizacao.listarDepartamentos })

export const useDepartamento = (id) =>
  useQuery({
    queryKey: queryKeys.departamento(id),
    queryFn: () => organizacao.obterDepartamento(id),
    enabled: id != null,
  })

export const useEquipes = (filtros = {}) =>
  useQuery({
    queryKey: queryKeys.equipes(filtros),
    queryFn: () => organizacao.listarEquipes(filtros),
  })

export const useEquipe = (id) =>
  useQuery({
    queryKey: queryKeys.equipe(id),
    queryFn: () => organizacao.obterEquipe(id),
    enabled: id != null,
  })

/**
 * Alterações de contas e de alocação: invalidam a organização (usuários,
 * equipes e departamentos exibem os mesmos vínculos) e, na alocação, também
 * Tickets e Demandas (a mudança de função pode desatribuir Demandas).
 */
function useOrganizacaoMutation(mutationFn, { atendimento = false } = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all(
        [
          ['organizacao'],
          ['auditoria'],
          ...(atendimento ? [['tickets'], ['demandas'], queryKeys.limites] : []),
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  })
}

export const useCriarUsuario = () => useOrganizacaoMutation(organizacao.criarUsuario)
export const useEditarUsuario = () =>
  useOrganizacaoMutation(({ id, ...dados }) => organizacao.editarUsuario(id, dados))
export const useInativarUsuario = () => useOrganizacaoMutation(organizacao.inativarUsuario)
export const useReativarUsuario = () => useOrganizacaoMutation(organizacao.reativarUsuario)
export const useAlocarUsuario = () =>
  useOrganizacaoMutation(({ id, ...dados }) => organizacao.alocarUsuario(id, dados), {
    atendimento: true,
  })
