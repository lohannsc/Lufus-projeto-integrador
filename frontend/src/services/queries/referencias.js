import { useQuery } from '@tanstack/react-query'
import { obterCatalogo, obterReferencias } from '../catalogo'
import { queryKeys } from './keys'

// Tabelas de referência mudam pouco: ficam em cache durante a sessão.
const ESTAVEL = { staleTime: Infinity }

/** Perfis, funções, status e prioridades. */
export const useReferencias = () =>
  useQuery({ queryKey: queryKeys.referencias, queryFn: obterReferencias, ...ESTAVEL })

/** Categorias, Subcategorias, Tipos de Serviço e Serviços. */
export const useCatalogo = () =>
  useQuery({ queryKey: queryKeys.catalogo, queryFn: obterCatalogo, ...ESTAVEL })
