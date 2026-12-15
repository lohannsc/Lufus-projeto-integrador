import { administracaoHandlers } from './administracao'
import { auditoriaHandlers } from './auditoria'
import { catalogoHandlers } from './catalogo'
import { configuracoesHandlers } from './configuracoes'
import { demandasHandlers } from './demandas'
import { organizacaoHandlers } from './organizacao'
import { relatoriosHandlers } from './relatorios'
import { sessaoHandlers } from './sessao'
import { ticketsHandlers } from './tickets'

export const handlers = [
  ...sessaoHandlers,
  ...organizacaoHandlers,
  ...administracaoHandlers,
  ...catalogoHandlers,
  ...ticketsHandlers,
  ...demandasHandlers,
  ...configuracoesHandlers,
  ...relatoriosHandlers,
  ...auditoriaHandlers,
]
