import { byId } from './base'

/*
 * Consulta do Catálogo de serviços (Documento Mestre §12.7).
 *
 * Disponível para novas inclusões no Checklist: serviço ativo, sem Grupo
 * (Pendente de classificação) ou com Grupo ativo. Serviços e Grupos inativos
 * continuam consultáveis, porque permanecem nos registros e relatórios antigos.
 */

export const normalizar = (texto) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim()

const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR')

export function disponivelParaInclusao(db, servico) {
  if (!servico.ativo) return false
  if (servico.id_grupo_servico == null) return true
  return byId(db, 'gruposServicos', servico.id_grupo_servico)?.ativo === true
}

export function servicoCatalogoView(db, servico) {
  const grupo =
    servico.id_grupo_servico == null ? null : byId(db, 'gruposServicos', servico.id_grupo_servico)
  return {
    id_servico_catalogo: servico.id_servico_catalogo,
    nome: servico.nome,
    ativo: servico.ativo,
    // Usada somente para ordenar os serviços no Checklist (Documento Mestre §9; M-29).
    id_prioridade: servico.id_prioridade ?? null,
    grupo: grupo && {
      id_grupo_servico: grupo.id_grupo_servico,
      nome: grupo.nome,
      ativo: grupo.ativo,
    },
    pendente_classificacao: grupo == null,
    disponivel: disponivelParaInclusao(db, servico),
  }
}

/** Catálogo completo: Grupos e serviços, incluindo os inativos. */
export function catalogoServicos(db) {
  return {
    grupos_servicos: [...db.gruposServicos].sort(porNome),
    servicos: db.servicosCatalogo.map((s) => servicoCatalogoView(db, s)).sort(porNome),
  }
}

/**
 * Sugestões para a busca do Checklist: somente serviços disponíveis cujo nome
 * contém o termo, sem diferenciar maiúsculas, minúsculas e acentos.
 */
export function buscarServicosCatalogo(db, termo = '') {
  const procurado = normalizar(termo)
  return db.servicosCatalogo
    .filter((s) => disponivelParaInclusao(db, s) && normalizar(s.nome).includes(procurado))
    .map((s) => servicoCatalogoView(db, s))
    .sort(porNome)
}
