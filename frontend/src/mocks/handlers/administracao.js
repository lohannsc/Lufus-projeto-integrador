import * as adm from '../domain/administracao'
import { departamentoView, equipeView } from '../domain/views'
import { post, put } from './utils'

/**
 * Operações da Administração (perfil Administrador): estrutura, perfis e
 * status. Regras em domain/administracao.js; as contas ficam em organizacao.js.
 * Não há rota de exclusão: só inativação lógica.
 */
const semView = (_db, item) => item

const cadastro = (caminho, { criar, editar, inativar, reativar }, view = semView) => [
  post(caminho, (ctx) => view(ctx.db, criar(ctx, ctx.body)), { status: 201 }),
  put(`${caminho}/:id`, (ctx) => view(ctx.db, editar(ctx, ctx.params.id, ctx.body))),
  post(`${caminho}/:id/inativar`, (ctx) => view(ctx.db, inativar(ctx, ctx.params.id))),
  post(`${caminho}/:id/reativar`, (ctx) => view(ctx.db, reativar(ctx, ctx.params.id))),
]

export const administracaoHandlers = [
  ...cadastro(
    '/departamentos',
    {
      criar: adm.criarDepartamento,
      editar: adm.editarDepartamento,
      inativar: adm.inativarDepartamento,
      reativar: adm.reativarDepartamento,
    },
    departamentoView,
  ),
  ...cadastro(
    '/equipes',
    {
      criar: adm.criarEquipe,
      editar: adm.editarEquipe,
      inativar: adm.inativarEquipe,
      reativar: adm.reativarEquipe,
    },
    equipeView,
  ),
  ...cadastro('/perfis-acesso', {
    criar: adm.criarPerfil,
    editar: adm.editarPerfil,
    inativar: adm.inativarPerfil,
    reativar: adm.reativarPerfil,
  }),
  put('/perfis-acesso/:id/permissoes', (ctx) => adm.salvarPermissoes(ctx, ctx.params.id, ctx.body)),
  ...cadastro('/status-demanda', {
    criar: adm.criarStatusDemanda,
    editar: adm.editarStatusDemanda,
    inativar: adm.inativarStatusDemanda,
    reativar: adm.reativarStatusDemanda,
  }),
]
