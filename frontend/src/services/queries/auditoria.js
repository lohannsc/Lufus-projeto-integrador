import { keepPreviousData, useQuery } from '@tanstack/react-query'
import * as auditoria from '../auditoria'
import { queryKeys } from './keys'

/**
 * Eventos da Auditoria Geral. Sempre recarregada ao abrir a tela: qualquer
 * alteração do sistema pode ter gravado novos eventos (somente acréscimo).
 */
export const useAuditoria = (filtros = {}, { enabled = true } = {}) =>
  useQuery({
    queryKey: queryKeys.auditoria(filtros),
    queryFn: () => auditoria.consultarAuditoria(filtros),
    staleTime: 0,
    // Mantém a lista e os filtros enquanto a nova consulta carrega.
    placeholderData: keepPreviousData,
    enabled,
  })
