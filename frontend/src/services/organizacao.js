import { api } from './http'

export const listarUsuarios = (filtros) => api.get('/usuarios', filtros)
export const obterUsuario = (id) => api.get(`/usuarios/${id}`)
export const obterOperacao = () => api.get('/operacao')
export const listarDepartamentos = () => api.get('/departamentos')
export const obterDepartamento = (id) => api.get(`/departamentos/${id}`)
export const listarEquipes = (filtros) => api.get('/equipes', filtros)
export const obterEquipe = (id) => api.get(`/equipes/${id}`)

// Administração de usuários (Administrador, IS-11) e Alocação (Gerente, IS-12).
export const criarUsuario = (dados) => api.post('/usuarios', dados)
export const editarUsuario = (id, dados) => api.put(`/usuarios/${id}`, dados)
export const inativarUsuario = (id) => api.post(`/usuarios/${id}/inativar`)
export const reativarUsuario = (id) => api.post(`/usuarios/${id}/reativar`)
export const alocarUsuario = (id, dados) => api.put(`/usuarios/${id}/alocacao`, dados)
