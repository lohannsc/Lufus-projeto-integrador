import { useQuery } from '@tanstack/react-query'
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
