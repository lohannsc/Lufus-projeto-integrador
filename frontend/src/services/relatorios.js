import { api } from './http'

/**
 * Serviços realizados contabilizados na produtividade no período [inicio, fim):
 * concluídos e confirmados no encaminhamento ou redistribuição, com o crédito
 * de quem os marcou e a classificação atual do Catálogo de serviços.
 */
export const listarServicosRealizados = ({ inicio, fim }) =>
  api.get('/relatorios/servicos-realizados', { inicio, fim })
