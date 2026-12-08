import { useQuery } from '@tanstack/react-query'
import * as relatorios from '../relatorios'
import { queryKeys } from './keys'

/** Produtividade de Serviços realizados no intervalo; desativada sem intervalo válido. */
export const useServicosRealizados = (intervalo) =>
  useQuery({
    queryKey: queryKeys.servicosRealizados(intervalo?.inicio, intervalo?.fim),
    queryFn: () => relatorios.listarServicosRealizados(intervalo),
    enabled: intervalo != null,
  })
