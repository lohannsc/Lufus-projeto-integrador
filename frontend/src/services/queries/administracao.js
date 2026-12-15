import { useMutation, useQueryClient } from '@tanstack/react-query'
import { cadastros, salvarPermissoes } from '../administracao'
import { queryKeys } from './keys'

/*
 * Alterações da Administração. Nomes e situações aparecem em toda a interface
 * (filtros, filas, limites): as consultas que os exibem são recarregadas.
 */
const AFETADAS = [
  ['organizacao'],
  ['auditoria'],
  ['tickets'],
  ['demandas'],
  queryKeys.referencias,
  queryKeys.limites,
]

function useAdministracaoMutation(mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all(AFETADAS.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  })
}

/**
 * Cria (sem `id`) ou edita um registro.
 * `cadastro`: 'departamentos' | 'equipes' | 'perfis' | 'statusDemanda'.
 */
export const useSalvarCadastro = (cadastro) =>
  useAdministracaoMutation((dados) =>
    dados.id == null ? cadastros[cadastro].criar(dados) : cadastros[cadastro].editar(dados),
  )

/** Inativa ou reativa: mutate({ id, ativo }) com a nova situação. */
export const useMudarSituacao = (cadastro) =>
  useAdministracaoMutation(({ id, ativo }) =>
    ativo ? cadastros[cadastro].reativar(id) : cadastros[cadastro].inativar(id),
  )

export const useSalvarPermissoes = () => useAdministracaoMutation(salvarPermissoes)
