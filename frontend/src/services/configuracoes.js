import { api } from './http'

export const obterConfiguracaoSla = () => api.get('/configuracoes/sla')
export const atualizarConfiguracaoSla = (dados) => api.put('/configuracoes/sla', dados)
export const restaurarSlaPadrao = () => api.post('/configuracoes/sla/restaurar-padrao')

export const obterLimites = () => api.get('/configuracoes/limites')
export const atualizarLimite = (idEquipe, limite) =>
  api.put(`/configuracoes/limites/${idEquipe}`, { limite })
