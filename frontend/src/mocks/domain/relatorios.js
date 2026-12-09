import { byId, equipesSupervisionadas, forbidden, funcaoDo, invalid, temPerfil } from './base'
import { codigoDemanda, usuarioResumo } from './views'

/*
 * Relatório de produtividade de Serviços realizados (Documento Mestre §12.7,
 * "Relatórios e produtividade"; RD §9.4, "Produtividade").
 *
 * Contam somente os serviços marcados como concluídos e preservados no registro
 * no momento do encaminhamento ou da redistribuição: item CONCLUIDO, não
 * excluído, de um registro individual já finalizado (PA-4). Ficam de fora os
 * serviços apenas adicionados, desmarcados na confirmação (ABANDONADO),
 * excluídos antes da confirmação e os de registros ainda abertos.
 *
 * - Crédito: quem marcou o serviço como concluído (id_usuario_marcacao), não
 *   necessariamente quem o incluiu.
 * - Classificação atual do Catálogo de serviços: reclassificações refletem
 *   retroativamente; um serviço unificado (unificacoesServicos) aparece com o
 *   nome e o Grupo do serviço principal. Serviços e Grupos inativos permanecem.
 * - Período (decisão da revisão da IS-8): data de conclusão do serviço
 *   (data_marcacao), no intervalo [inicio, fim). A confirmação do registro é
 *   obrigatória para contar, mas a data de confirmação não muda o período; a
 *   data de inclusão é preservada e não é referência. Um serviço concluído em
 *   novembro e confirmado em dezembro aparece em novembro depois de confirmado:
 *   totais de períodos anteriores podem aumentar com confirmações posteriores.
 * - Escopo: Gerente e Administrador, toda a organização; Supervisor, as Equipes
 *   do seu escopo (RN §9.2 e §11), pela Equipe em que o registro foi feito.
 *
 * Os Grupos de serviços são independentes da classificação das Demandas.
 */

function escopoDoUsuario(db, usuario) {
  if (
    temPerfil(db, usuario, 'gerente') ||
    ['gerente', 'administrador'].includes(funcaoDo(db, usuario))
  ) {
    return null
  }
  if (funcaoDo(db, usuario) === 'supervisor') {
    return new Set(equipesSupervisionadas(db, usuario.id_usuario))
  }
  throw forbidden('Relatórios disponíveis apenas para a Gestão.')
}

function instante(valor, campo) {
  const data = new Date(valor ?? '')
  if (Number.isNaN(data.getTime())) throw invalid(`Informe a data ${campo} do período.`)
  return data.getTime()
}

/**
 * Serviço principal, quando o serviço foi unificado a outro (dados fixos em
 * unificacoesServicos, até a implementação do Catálogo). Segue unificações
 * encadeadas e ignora ciclos, para que cada item resolva a um único serviço.
 */
export function servicoPrincipal(db, servico) {
  const principalDe = new Map(
    (db.unificacoesServicos ?? []).map((u) => [u.id_servico_unificado, u.id_servico_principal]),
  )
  const vistos = new Set([servico.id_servico_catalogo])
  let atual = servico
  while (principalDe.has(atual.id_servico_catalogo)) {
    const proximo = byId(db, 'servicosCatalogo', principalDe.get(atual.id_servico_catalogo))
    if (!proximo || vistos.has(proximo.id_servico_catalogo)) break
    vistos.add(proximo.id_servico_catalogo)
    atual = proximo
  }
  return atual
}

/** Equipe em que o responsável fez o registro: atribuição vigente na criação. */
function equipeDoRegistro(db, registro) {
  const atribuicao = db.atribuicoesDemanda
    .filter(
      (a) =>
        a.id_demanda === registro.id_demanda &&
        a.id_usuario === registro.id_usuario &&
        a.data_atribuicao <= registro.data_criacao,
    )
    .sort((a, b) => b.data_atribuicao.localeCompare(a.data_atribuicao))[0]
  return atribuicao?.id_equipe ?? byId(db, 'demandas', registro.id_demanda).id_equipe
}

export function servicosRealizadosConfirmados({ db, usuario }, { inicio, fim } = {}) {
  const escopo = escopoDoUsuario(db, usuario)
  const desde = instante(inicio, 'inicial')
  const ate = instante(fim, 'final')
  if (desde >= ate) throw invalid('A data inicial deve ser anterior à data final.')

  const linhas = []
  for (const registro of db.checklists) {
    if (registro.data_finalizacao == null) continue
    const idEquipe = equipeDoRegistro(db, registro)
    if (escopo && !escopo.has(idEquipe)) continue
    const demanda = byId(db, 'demandas', registro.id_demanda)
    const equipe = byId(db, 'equipes', idEquipe)

    for (const item of db.itensChecklist) {
      if (item.id_checklist !== registro.id_checklist) continue
      if (item.excluido || item.estado !== 'CONCLUIDO' || item.data_marcacao == null) continue
      const marcacao = new Date(item.data_marcacao).getTime()
      if (marcacao < desde || marcacao >= ate) continue

      const servico = servicoPrincipal(db, byId(db, 'servicosCatalogo', item.id_servico_catalogo))
      const grupo =
        servico.id_grupo_servico == null
          ? null
          : byId(db, 'gruposServicos', servico.id_grupo_servico)
      linhas.push({
        id_item_checklist: item.id_item_checklist,
        id_checklist: registro.id_checklist,
        data_marcacao: item.data_marcacao,
        data_confirmacao: registro.data_finalizacao,
        profissional: usuarioResumo(db, item.id_usuario_marcacao),
        incluido_por: usuarioResumo(db, item.id_usuario_inclusao),
        data_inclusao: item.data_inclusao,
        servico: {
          id_servico_catalogo: servico.id_servico_catalogo,
          nome: servico.nome,
          ativo: servico.ativo,
        },
        // Serviço registrado originalmente, quando unificado a outro.
        servico_registrado:
          servico.id_servico_catalogo === item.id_servico_catalogo
            ? null
            : byId(db, 'servicosCatalogo', item.id_servico_catalogo).nome,
        grupo: grupo && {
          id_grupo_servico: grupo.id_grupo_servico,
          nome: grupo.nome,
          ativo: grupo.ativo,
        },
        demanda: { id_demanda: demanda.id_demanda, codigo: codigoDemanda(demanda.numero_demanda) },
        equipe: { id_equipe: equipe.id_equipe, nome: equipe.nome },
      })
    }
  }
  return linhas.sort((a, b) => a.data_marcacao.localeCompare(b.data_marcacao))
}
