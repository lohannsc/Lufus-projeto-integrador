import { byId, departamentosSupervisionados, equipesDoAtendente, perfisDo } from './base'
import { historicoFluxo } from './auditoria'
import { checklistsDaDemanda } from './checklist'
import { situacaoSla } from './fluxo'

/*
 * Representações devolvidas pela API simulada. Mantêm os campos do registro
 * (nomes do banco quando equivalentes) e acrescentam referências resolvidas
 * para a interface, sem expor dados sensíveis (senha, tokens).
 */

const ref = (item, key) => (item ? { [key]: item[key], nome: item.nome } : null)
const comCodigo = (item, key) =>
  item ? { [key]: item[key], codigo: item.codigo, nome: item.nome } : null

const porData = (campo) => (a, b) => a[campo].localeCompare(b[campo])

export function usuarioResumo(db, idUsuario) {
  const usuario = idUsuario == null ? null : byId(db, 'usuarios', idUsuario)
  return usuario ? { id_usuario: usuario.id_usuario, nome_completo: usuario.nome_completo } : null
}

export function usuarioView(db, usuario) {
  const equipe = (id) => {
    const e = byId(db, 'equipes', id)
    return { id_equipe: e.id_equipe, nome: e.nome, id_departamento: e.id_departamento }
  }
  const supervisaoEquipes = db.equipeSupervisores
    .filter((v) => v.id_usuario === usuario.id_usuario && v.data_fim_vinculo == null)
    .map((v) => equipe(v.id_equipe))

  return {
    id_usuario: usuario.id_usuario,
    nome_completo: usuario.nome_completo,
    username: usuario.username,
    email: usuario.email,
    avatar: usuario.avatar,
    ativo: usuario.ativo,
    alteracao_senha_obrigatoria: usuario.alteracao_senha_obrigatoria,
    data_criacao: usuario.data_criacao,
    perfis: perfisDo(db, usuario).map((p) => comCodigo(p, 'id_perfil_acesso')),
    funcao: comCodigo(
      usuario.id_funcao_operacional == null
        ? null
        : byId(db, 'funcoesOperacionais', usuario.id_funcao_operacional),
      'id_funcao_operacional',
    ),
    equipes: equipesDoAtendente(db, usuario.id_usuario).map(equipe),
    supervisao: {
      equipes: supervisaoEquipes,
      departamentos: departamentosSupervisionados(db, usuario.id_usuario).map((id) =>
        ref(byId(db, 'departamentos', id), 'id_departamento'),
      ),
    },
  }
}

const vigentes = (lista, campo, id) =>
  lista.filter((v) => v[campo] === id && v.data_fim_vinculo == null)

export function equipeView(db, equipe) {
  const ativas = db.demandas.filter(
    (d) =>
      d.id_equipe === equipe.id_equipe &&
      !byId(db, 'statusDemanda', d.id_status_demanda).finalizador,
  )
  return {
    ...equipe,
    departamento: ref(byId(db, 'departamentos', equipe.id_departamento), 'id_departamento'),
    supervisores: vigentes(db.equipeSupervisores, 'id_equipe', equipe.id_equipe).map((v) =>
      usuarioResumo(db, v.id_usuario),
    ),
    membros: vigentes(db.equipeAtendentes, 'id_equipe', equipe.id_equipe).map((v) =>
      usuarioResumo(db, v.id_usuario),
    ),
    demandas_ativas: ativas.length,
  }
}

export function departamentoView(db, departamento) {
  return {
    ...departamento,
    equipes: db.equipes
      .filter((e) => e.id_departamento === departamento.id_departamento)
      .map((e) => ref(e, 'id_equipe')),
    supervisores: vigentes(
      db.departamentoSupervisores,
      'id_departamento',
      departamento.id_departamento,
    ).map((v) => usuarioResumo(db, v.id_usuario)),
  }
}

export const codigoTicket = (numero) => `TK-${numero}`
export const codigoDemanda = (numero) => `DM-${numero}`

/**
 * Prioridade do Ticket (Documento Mestre §9; RD §6): derivada da maior
 * prioridade entre todas as Demandas do Ticket; nula quando não há Demandas.
 * Calculada a cada consulta, nunca armazenada nem editável: qualquer alteração
 * nas Demandas se reflete na próxima leitura.
 */
export function prioridadeDoTicket(db, demandas) {
  const maior = demandas
    .map((d) => byId(db, 'prioridades', d.id_prioridade))
    .reduce((max, p) => (max == null || p.nivel > max.nivel ? p : max), null)
  return maior && comCodigo(maior, 'id_prioridade')
}

export function ticketView(db, ticket) {
  const demandas = db.demandas.filter((d) => d.id_ticket === ticket.id_ticket)
  return {
    ...ticket,
    codigo: codigoTicket(ticket.numero_ticket),
    status: comCodigo(byId(db, 'statusTicket', ticket.id_status_ticket), 'id_status_ticket'),
    prioridade: prioridadeDoTicket(db, demandas),
    responsavel_triagem: usuarioResumo(db, ticket.id_usuario_responsavel_triagem),
    total_demandas: demandas.length,
    demandas_encerradas: demandas.filter(
      (d) => byId(db, 'statusDemanda', d.id_status_demanda).finalizador,
    ).length,
  }
}

const autorDe = (db) => (registro) => ({
  ...registro,
  autor: usuarioResumo(db, registro.id_usuario),
})

/** Histórico do Fluxo: visão contextual da origem canônica de eventos (PA-14.3, M-30). */
export function historicoDe(db, campo, id) {
  return historicoFluxo(db)
    .filter((h) => h[campo] === id)
    .map(autorDe(db))
    .sort(porData('data_hora'))
}

export function ticketDetalhe(db, ticket, agora) {
  return {
    ...ticketView(db, ticket),
    ticket_anterior: ticket.id_ticket_anterior
      ? ticketView(db, byId(db, 'tickets', ticket.id_ticket_anterior))
      : null,
    demandas: db.demandas
      .filter((d) => d.id_ticket === ticket.id_ticket)
      .map((d) => demandaView(db, d, agora)),
    mensagens: db.mensagens
      .filter((m) => m.id_ticket === ticket.id_ticket)
      .sort(porData('data_criacao')),
    assentamentos: db.assentamentos
      .filter((a) => a.id_ticket === ticket.id_ticket)
      .map(autorDe(db))
      .sort(porData('data_criacao')),
    historico: historicoDe(db, 'id_ticket', ticket.id_ticket),
    // Histórico de Responsáveis pelo Ticket (Documento Mestre §7.5).
    responsaveis: db.atribuicoesTicket
      .filter((a) => a.id_ticket === ticket.id_ticket)
      .map((a) => ({ ...a, usuario: usuarioResumo(db, a.id_usuario) }))
      .sort(porData('data_atribuicao')),
  }
}

export function demandaView(db, demanda, agora) {
  const ticket = byId(db, 'tickets', demanda.id_ticket)
  return {
    ...demanda,
    codigo: codigoDemanda(demanda.numero_demanda),
    ticket: {
      id_ticket: ticket.id_ticket,
      codigo: codigoTicket(ticket.numero_ticket),
      assunto: ticket.assunto,
      nome_solicitante: ticket.nome_solicitante,
    },
    status: comCodigo(byId(db, 'statusDemanda', demanda.id_status_demanda), 'id_status_demanda'),
    prioridade: comCodigo(byId(db, 'prioridades', demanda.id_prioridade), 'id_prioridade'),
    categoria: ref(byId(db, 'categorias', demanda.id_categoria), 'id_categoria'),
    subcategoria: ref(byId(db, 'subcategorias', demanda.id_subcategoria), 'id_subcategoria'),
    tipo_servico: ref(byId(db, 'tiposServico', demanda.id_tipo_servico), 'id_tipo_servico'),
    servico: ref(byId(db, 'servicos', demanda.id_servico), 'id_servico'),
    departamento: ref(byId(db, 'departamentos', demanda.id_departamento), 'id_departamento'),
    equipe: ref(byId(db, 'equipes', demanda.id_equipe), 'id_equipe'),
    responsavel: usuarioResumo(db, demanda.id_usuario_responsavel),
    responsavel_anterior: usuarioResumo(db, demanda.id_usuario_responsavel_anterior),
    sla: situacaoSla(db, demanda, agora),
  }
}

export function demandaDetalhe(db, demanda, agora) {
  const id = demanda.id_demanda
  return {
    ...demandaView(db, demanda, agora),
    assentamentos: db.assentamentos
      .filter((a) => a.id_demanda === id)
      .map(autorDe(db))
      .sort(porData('data_criacao')),
    // Checklist: um registro por responsável (Documento Mestre §12).
    checklists: checklistsDaDemanda(db, demanda),
    atribuicoes: db.atribuicoesDemanda
      .filter((a) => a.id_demanda === id)
      .map((a) => ({
        ...a,
        equipe: ref(byId(db, 'equipes', a.id_equipe), 'id_equipe'),
        usuario: usuarioResumo(db, a.id_usuario),
      }))
      .sort(porData('data_atribuicao')),
    historico: historicoDe(db, 'id_demanda', id),
  }
}
