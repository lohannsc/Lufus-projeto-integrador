import { byId, requireById } from '../domain/base'
import {
  assumirDemanda,
  enviarParaValidacao,
  registrarAssentamentoDemanda,
  registrarServicoExecutado,
  retirarDemanda,
  validarDemanda,
} from '../domain/demandas'
import { demandaDetalhe, demandaView } from '../domain/views'
import { contemTexto, get, lista, post } from './utils'

const CREATED = { status: 201 }

/**
 * Demandas (RN §4, §5 e §7).
 * Filtros: status (códigos), equipe, departamento, ticket,
 * responsavel (id | eu | nenhum), busca.
 */
export const demandasHandlers = [
  get('/demandas', ({ db, usuario, query, agora }) => {
    const status = lista(query, 'status')
    const numero = (nome) => (query.get(nome) ? Number(query.get(nome)) : null)
    const [equipe, departamento, ticket] = ['equipe', 'departamento', 'ticket'].map(numero)
    const responsavel = query.get('responsavel')
    const idResponsavel =
      responsavel === 'eu'
        ? usuario.id_usuario
        : responsavel === 'nenhum'
          ? null
          : Number(responsavel)

    return db.demandas
      .filter(
        (d) =>
          !status.length || status.includes(byId(db, 'statusDemanda', d.id_status_demanda).codigo),
      )
      .filter((d) => equipe == null || d.id_equipe === equipe)
      .filter((d) => departamento == null || d.id_departamento === departamento)
      .filter((d) => ticket == null || d.id_ticket === ticket)
      .filter((d) => !responsavel || d.id_usuario_responsavel === idResponsavel)
      .map((d) => demandaView(db, d, agora))
      .filter((d) =>
        contemTexto(
          query.get('busca'),
          d.codigo,
          d.ticket.codigo,
          d.titulo,
          d.responsavel?.nome_completo,
        ),
      )
      .sort((a, b) => a.sla_vencimento.localeCompare(b.sla_vencimento))
  }),

  get('/demandas/:id', ({ db, params, agora }) =>
    demandaDetalhe(db, requireById(db, 'demandas', params.id, 'Demanda'), agora),
  ),

  post('/demandas/:id/assumir', (ctx) =>
    demandaView(ctx.db, assumirDemanda(ctx, ctx.params.id), ctx.agora),
  ),

  post('/demandas/:id/retirar', (ctx) =>
    demandaView(ctx.db, retirarDemanda(ctx, ctx.params.id, ctx.body), ctx.agora),
  ),

  post('/demandas/:id/enviar-validacao', (ctx) =>
    demandaView(ctx.db, enviarParaValidacao(ctx, ctx.params.id), ctx.agora),
  ),

  post('/demandas/:id/validacao', (ctx) =>
    demandaView(ctx.db, validarDemanda(ctx, ctx.params.id, ctx.body), ctx.agora),
  ),

  post(
    '/demandas/:id/assentamentos',
    (ctx) => registrarAssentamentoDemanda(ctx, ctx.params.id, ctx.body),
    CREATED,
  ),

  post(
    '/demandas/:id/servicos-executados',
    (ctx) => registrarServicoExecutado(ctx, ctx.params.id, ctx.body),
    CREATED,
  ),
]
