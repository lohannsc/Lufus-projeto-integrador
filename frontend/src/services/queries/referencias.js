import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  buscarServicosCatalogo,
  obterCatalogo,
  obterCatalogoServicos,
  obterReferencias,
} from '../catalogo'
import { queryKeys } from './keys'

// Tabelas de referência mudam pouco: ficam em cache durante a sessão.
const ESTAVEL = { staleTime: Infinity }

/** Perfis, funções, status e prioridades. */
export const useReferencias = (options = {}) =>
  useQuery({ queryKey: queryKeys.referencias, queryFn: obterReferencias, ...ESTAVEL, ...options })

/** Categorias, Subcategorias, Tipos de Serviço e Serviços. */
export const useCatalogo = () =>
  useQuery({ queryKey: queryKeys.catalogo, queryFn: obterCatalogo, ...ESTAVEL })

/*
 * Catálogo de serviços do Checklist (Documento Mestre §12.7). Não usa cache
 * permanente: novos serviços podem ser cadastrados durante a sessão. As chaves
 * compartilham o prefixo ['catalogo-servicos'] para serem invalidadas juntas.
 */
export const useCatalogoServicos = () =>
  useQuery({ queryKey: queryKeys.catalogoServicos, queryFn: obterCatalogoServicos })

/** Sugestões dinâmicas da busca "Buscar serviço...": somente serviços disponíveis. */
export const useBuscaServicosCatalogo = (termo) =>
  useQuery({
    queryKey: queryKeys.buscaServicosCatalogo(termo),
    queryFn: () => buscarServicosCatalogo(termo.trim()),
    placeholderData: keepPreviousData,
  })
