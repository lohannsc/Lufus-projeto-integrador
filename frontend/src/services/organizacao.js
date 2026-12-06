import { api } from './http'

export const listarUsuarios = (filtros) => api.get('/usuarios', filtros)
export const obterUsuario = (id) => api.get(`/usuarios/${id}`)
export const obterOperacao = () => api.get('/operacao')
export const listarDepartamentos = () => api.get('/departamentos')
export const obterDepartamento = (id) => api.get(`/departamentos/${id}`)
export const listarEquipes = (filtros) => api.get('/equipes', filtros)
export const obterEquipe = (id) => api.get(`/equipes/${id}`)
