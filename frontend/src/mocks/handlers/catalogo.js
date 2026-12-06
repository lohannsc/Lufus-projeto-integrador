import { get } from './utils'

/** Tabelas de referência e catálogo de classificação. */
export const catalogoHandlers = [
  get('/referencias', ({ db }) => ({
    perfis_acesso: db.perfisAcesso,
    funcoes_operacionais: db.funcoesOperacionais,
    status_ticket: db.statusTicket,
    status_demanda: db.statusDemanda,
    prioridades: db.prioridades,
  })),

  get('/catalogo', ({ db }) => ({
    categorias: db.categorias,
    subcategorias: db.subcategorias,
    tipos_servico: db.tiposServico,
    servicos: db.servicos,
  })),
]
