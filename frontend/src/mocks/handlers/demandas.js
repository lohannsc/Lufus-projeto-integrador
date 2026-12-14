import { byId, requireById } from '../domain/base'
import {
  assumirDemanda,
  cancelarDemandaPelaCentral,
  encaminharDemandaVencida,
  enviarDemandaParaFila,
  reencaminharDemandaVencida,
  enviarParaValidacao,
  redistribuirDemanda,
  registrarAssentamentoDemanda,
  retirarDemanda,
  solicitarCancelamento,
  transferirDemanda,
  validarDemanda,
} from '../domain/demandas'
import {
  adicionarServicoRealizado,
  excluirServicoRealizado,
  marcarServicoRealizado,
  restaurarServicoRealizado,
} from '../domain/checklist'
import { encaminharDemandaParaEquipe } from '../domain/tickets'
import { demandaDetalhe, demandaView } from '../domain/views'
import { contemTexto, get, lista, post } from './utils'

const CREATED = { status: 201 }

/**
 * Demandas (RN §4, §5 e §7).
 * Filtros: status (códigos), equipe, departamento, ticket,
 * responsavel (id | eu | nenhum), busca.
 * Demandas aguardando encaminhamento (PA-3.3) não estão com a Equipe: só são
 * listadas na consulta por Ticket.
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
      .filter((d) => ticket != null || d.encaminhada !== false)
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

  // Encaminhamento explícito à Equipe (PA-3.4).
  post('/demandas/:id/encaminhar-equipe', (ctx) =>
    demandaView(ctx.db, encaminharDemandaParaEquipe(ctx, ctx.params.id), ctx.agora),
  ),

  post('/demandas/:id/assumir', (ctx) =>
    demandaView(ctx.db, assumirDemanda(ctx, ctx.params.id), ctx.agora),
  ),

  post('/demandas/:id/retirar', (ctx) =>
    demandaView(ctx.db, retirarDemanda(ctx, ctx.params.id, ctx.body), ctx.agora),
  ),

  // Redistribuição, envio para fila e transferência (PA-4). Rotas da API
  // simulada; o backend ainda não define estes endpoints.
  post('/demandas/:id/redistribuir', (ctx) =>
    demandaView(ctx.db, redistribuirDemanda(ctx, ctx.params.id, ctx.body), ctx.agora),
  ),
  post('/demandas/:id/enviar-fila', (ctx) =>
    demandaView(ctx.db, enviarDemandaParaFila(ctx, ctx.params.id, ctx.body), ctx.agora),
  ),
  post('/demandas/:id/transferir', (ctx) =>
    demandaView(ctx.db, transferirDemanda(ctx, ctx.params.id, ctx.body), ctx.agora),
  ),

  post('/demandas/:id/enviar-validacao', (ctx) =>
    demandaView(ctx.db, enviarParaValidacao(ctx, ctx.params.id), ctx.agora),
  ),

  post('/demandas/:id/cancelamento', (ctx) =>
    demandaView(ctx.db, solicitarCancelamento(ctx, ctx.params.id, ctx.body), ctx.agora),
  ),

  // Fila Vencida e cancelamento pela Central (revisão do Lote 1).
  post('/demandas/:id/reencaminhar', (ctx) =>
    demandaView(ctx.db, reencaminharDemandaVencida(ctx, ctx.params.id), ctx.agora),
  ),
  post('/demandas/:id/encaminhar', (ctx) =>
    demandaView(ctx.db, encaminharDemandaVencida(ctx, ctx.params.id, ctx.body), ctx.agora),
  ),
  post('/demandas/:id/cancelar', (ctx) =>
    demandaView(ctx.db, cancelarDemandaPelaCentral(ctx, ctx.params.id, ctx.body), ctx.agora),
  ),

  post('/demandas/:id/validacao', (ctx) =>
    demandaView(ctx.db, validarDemanda(ctx, ctx.params.id, ctx.body), ctx.agora),
  ),

  post(
    '/demandas/:id/assentamentos',
    (ctx) => registrarAssentamentoDemanda(ctx, ctx.params.id, ctx.body),
    CREATED,
  ),

  // Checklist — Serviços realizados (Documento Mestre §12.7). Contratos da API
  // simulada; o backend ainda não define estes endpoints.
  post(
    '/demandas/:id/checklist/servicos',
    (ctx) => adicionarServicoRealizado(ctx, ctx.params.id, ctx.body),
    CREATED,
  ),
  post('/checklist/itens/:id/marcacao', (ctx) =>
    marcarServicoRealizado(ctx, ctx.params.id, ctx.body),
  ),
  post('/checklist/itens/:id/exclusao', (ctx) => excluirServicoRealizado(ctx, ctx.params.id)),
  post('/checklist/itens/:id/restauracao', (ctx) => restaurarServicoRealizado(ctx, ctx.params.id)),
]
