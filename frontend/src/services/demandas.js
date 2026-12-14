import { api } from './http'

/**
 * Filtros: status (lista de códigos), equipe, departamento, ticket,
 * responsavel (id | 'eu' | 'nenhum'), busca.
 */
export const listarDemandas = (filtros) => api.get('/demandas', filtros)
export const obterDemanda = (id) => api.get(`/demandas/${id}`)

export const assumirDemanda = (id) => api.post(`/demandas/${id}/assumir`)
/** Encaminha à Equipe a Demanda criada sem encaminhamento (PA-3.4). */
export const encaminharDemandaParaEquipe = (id) => api.post(`/demandas/${id}/encaminhar-equipe`)
export const retirarDemanda = (id, observacao) =>
  api.post(`/demandas/${id}/retirar`, { observacao })
// Redistribuição, envio para fila e transferência (PA-4; Documento Mestre §8.4).
/** Supervisor: para um atendente ou Supervisor da Equipe de destino. */
export const redistribuirDemanda = (id, { idEquipe, idUsuario, observacao }) =>
  api.post(`/demandas/${id}/redistribuir`, {
    id_equipe: idEquipe,
    id_usuario: idUsuario,
    observacao,
  })
/** Supervisor: para a fila de outra Equipe do escopo, sem atendente. */
export const enviarDemandaParaFila = (id, { idEquipe, observacao }) =>
  api.post(`/demandas/${id}/enviar-fila`, { id_equipe: idEquipe, observacao })
/** Atendente Técnico responsável: para a fila de outra Equipe técnica. */
export const transferirDemanda = (id, { idEquipe, observacao }) =>
  api.post(`/demandas/${id}/transferir`, { id_equipe: idEquipe, observacao })
export const enviarParaValidacao = (id) => api.post(`/demandas/${id}/enviar-validacao`)
/** Desistência do solicitante: justificativa e encaminhamento para validação. */
export const solicitarCancelamento = (id, justificativa) =>
  api.post(`/demandas/${id}/cancelamento`, { justificativa })
// Fila Vencida e cancelamento pela Central (revisão do Lote 1).
export const reencaminharDemanda = (id) => api.post(`/demandas/${id}/reencaminhar`)
export const encaminharDemanda = (id, idUsuario) =>
  api.post(`/demandas/${id}/encaminhar`, { id_usuario: idUsuario })
export const cancelarDemanda = (id, justificativa) =>
  api.post(`/demandas/${id}/cancelar`, { justificativa })
/** decisao: 'aprovar' | 'devolver' (parecer obrigatório na devolução). */
export const validarDemanda = (id, { decisao, parecer }) =>
  api.post(`/demandas/${id}/validacao`, { decisao, parecer })
export const registrarAssentamentoDemanda = (id, conteudo) =>
  api.post(`/demandas/${id}/assentamentos`, { conteudo })

// Checklist — Serviços realizados (Documento Mestre §12.7).
/** Inclui serviço do Catálogo ({ id_servico_catalogo }) ou cadastra um novo ({ novo_servico }). */
export const adicionarServicoRealizado = (id, dados) =>
  api.post(`/demandas/${id}/checklist/servicos`, dados)
export const marcarServicoRealizado = (idItem, marcado) =>
  api.post(`/checklist/itens/${idItem}/marcacao`, { marcado })
export const excluirServicoRealizado = (idItem) => api.post(`/checklist/itens/${idItem}/exclusao`)
export const restaurarServicoRealizado = (idItem) =>
  api.post(`/checklist/itens/${idItem}/restauracao`)
