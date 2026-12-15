import { modulosPermissoes } from '../data/permissoes'
import { buscarServicosCatalogo, catalogoServicos } from '../domain/catalogoServicos'
import { get } from './utils'

/** Tabelas de referência e catálogo de classificação. */
export const catalogoHandlers = [
  get('/referencias', ({ db }) => ({
    perfis_acesso: db.perfisAcesso,
    modulos_permissoes: modulosPermissoes,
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

  // Catálogo de serviços do Checklist, independente da classificação (DM §12.7).
  get('/catalogo-servicos', ({ db }) => catalogoServicos(db)),

  get('/catalogo-servicos/busca', ({ db, query }) =>
    buscarServicosCatalogo(db, query.get('termo') ?? ''),
  ),
]
