import { api } from './http'

/** Operações de um cadastro da Administração (só inativação lógica, sem exclusão). */
const cadastro = (caminho) => ({
  criar: (dados) => api.post(caminho, dados),
  editar: ({ id, ...dados }) => api.put(`${caminho}/${id}`, dados),
  inativar: (id) => api.post(`${caminho}/${id}/inativar`),
  reativar: (id) => api.post(`${caminho}/${id}/reativar`),
})

export const cadastros = {
  departamentos: cadastro('/departamentos'),
  equipes: cadastro('/equipes'),
  perfis: cadastro('/perfis-acesso'),
  statusDemanda: cadastro('/status-demanda'),
}

export const salvarPermissoes = ({ id, permissoes }) =>
  api.put(`/perfis-acesso/${id}/permissoes`, { permissoes })
