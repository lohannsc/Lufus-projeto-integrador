/*
 * Chaves do cache compartilhado (TanStack Query). Listas e detalhes de um
 * domínio compartilham o prefixo, para que uma alteração invalide tudo o que
 * exibe o mesmo registro (Espec. §9: dados coerentes entre páginas).
 */
export const queryKeys = {
  sessao: (userId) => ['sessao', userId],
  referencias: ['referencias'],
  catalogo: ['catalogo'],
  catalogoServicos: ['catalogo-servicos'],
  buscaServicosCatalogo: (termo = '') => ['catalogo-servicos', 'busca', termo.trim()],
  operacao: ['organizacao', 'operacao'],
  usuarios: (filtros = {}) => ['organizacao', 'usuarios', filtros],
  usuario: (id) => ['organizacao', 'usuario', Number(id)],
  departamentos: ['organizacao', 'departamentos'],
  departamento: (id) => ['organizacao', 'departamento', Number(id)],
  equipes: (filtros = {}) => ['organizacao', 'equipes', filtros],
  equipe: (id) => ['organizacao', 'equipe', Number(id)],
  tickets: (filtros = {}) => ['tickets', 'lista', filtros],
  ticket: (id) => ['tickets', 'detalhe', Number(id)],
  demandas: (filtros = {}) => ['demandas', 'lista', filtros],
  demanda: (id) => ['demandas', 'detalhe', Number(id)],
  sla: ['configuracoes', 'sla'],
  limites: ['configuracoes', 'limites'],
  auditoria: (filtros = {}) => ['auditoria', filtros],
  // Depende dos registros do Checklist: prefixo 'demandas' (invalidado com elas).
  servicosRealizados: (inicio, fim) => ['demandas', 'relatorio-servicos-realizados', inicio, fim],
}
