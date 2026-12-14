import { atualizarLimite, atualizarSla, restaurarSlaPadrao } from '../domain/configuracoes'
import { historicoLimites } from '../domain/auditoria'
import { demandasAtivasDo } from '../domain/base'
import { usuarioResumo } from '../domain/views'
import { get, post, put } from './utils'

function slaView(db) {
  return {
    ...db.configuracaoSla,
    versoes: db.versoesSla
      .map((v) => ({
        id_versao_sla: v.id_versao_sla,
        numero_versao: v.numero_versao,
        descricao: v.descricao,
        autor: usuarioResumo(db, v.id_usuario_autor),
        data_inicio: v.data_inicio,
        data_fim: v.data_fim,
      }))
      .sort((a, b) => b.numero_versao - a.numero_versao),
  }
}

function limitesView(db) {
  return {
    equipes: db.equipes
      .filter((e) => e.limite_demandas_simultaneas != null)
      .map((e) => ({
        id_equipe: e.id_equipe,
        nome: e.nome,
        id_departamento: e.id_departamento,
        limite_demandas_simultaneas: e.limite_demandas_simultaneas,
        // Ocupação atual dos Atendentes Técnicos vinculados à Equipe.
        atendentes: db.equipeAtendentes
          .filter((v) => v.id_equipe === e.id_equipe && v.data_fim_vinculo == null)
          .map((v) => ({
            ...usuarioResumo(db, v.id_usuario),
            demandas_ativas: demandasAtivasDo(db, v.id_usuario).length,
          })),
      })),
    historico: historicoLimites(db)
      .map((h) => ({ ...h, autor: usuarioResumo(db, h.id_usuario) }))
      .sort((a, b) => b.data_hora.localeCompare(a.data_hora)),
  }
}

/** Configurações Gerenciais: SLA e Limite de Demandas (RN §6, §7 e §10.1). */
export const configuracoesHandlers = [
  get('/configuracoes/sla', ({ db }) => slaView(db)),

  put('/configuracoes/sla', (ctx) => {
    atualizarSla(ctx, ctx.body)
    return slaView(ctx.db)
  }),

  post('/configuracoes/sla/restaurar-padrao', (ctx) => {
    restaurarSlaPadrao(ctx)
    return slaView(ctx.db)
  }),

  get('/configuracoes/limites', ({ db }) => limitesView(db)),

  put('/configuracoes/limites/:idEquipe', (ctx) => {
    atualizarLimite(ctx, ctx.params.idEquipe, ctx.body)
    return limitesView(ctx.db)
  }),
]
