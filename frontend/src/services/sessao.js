import { api } from './http'

/** Usuário da sessão atual, com perfis, função e vínculos. */
export const obterSessao = () => api.get('/sessao')

/** Meu Perfil: somente nome completo e foto são editáveis (RN §12.2). */
export const atualizarMeuPerfil = (dados) => api.patch('/sessao/perfil', dados)
