import { describe, expect, it } from 'vitest'
import { getDb } from '@/mocks/db'
import {
  CHAVES_METADADOS,
  congelarEventos,
  eventosChecklist,
  historicoFluxo,
  MODULOS,
  registrarEvento,
  TIPOS_EVENTO,
} from '@/mocks/domain/auditoria'
import { auditoriaHandlers } from '@/mocks/handlers/auditoria'
import { U } from '@/test/fixtures'
import * as auditoria from './auditoria'
import * as configuracoes from './configuracoes'
import * as demandas from './demandas'
import { ApiError, setSessionUser } from './http'
import * as organizacao from './organizacao'
import * as tickets from './tickets'

/*
 * Auditoria Geral e Histórico do Fluxo — Bloco 4 do Ciclo 5 (IS-13; PA-14.1
 * a PA-14.5; M-30), pela API simulada (cliente HTTP real + handlers do MSW).
 */

const como = (idUsuario) => setSessionUser(idUsuario)
const db = () => getDb()
const idTicket = (numero) => db().tickets.find((t) => t.numero_ticket === numero).id_ticket
const idDemanda = (numero) => db().demandas.find((d) => d.numero_demanda === numero).id_demanda

async function falha(promise) {
  try {
    await promise
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError)
    return { status: error.status, codigo: error.codigo, mensagem: error.message }
  }
  throw new Error('A operação deveria ter falhado.')
}

/** Consulta como Administrador e volta à sessão anterior. */
async function consultar(filtros = {}, idSessao = null) {
  como(U.renata)
  const resultado = await auditoria.consultarAuditoria(filtros)
  if (idSessao != null) como(idSessao)
  return resultado
}

const novosEventos = (antes) => db().eventos.slice(antes)

/** Item ativo do registro aberto de Camila na DM-7811 (Em atendimento). */
function itemDaCamila() {
  const registro = db().checklists.find(
    (c) =>
      c.id_demanda === idDemanda(7811) && c.id_usuario === U.camila && c.data_finalizacao == null,
  )
  return db().itensChecklist.find((i) => i.id_checklist === registro.id_checklist && !i.excluido)
}

describe('Origem canônica única (PA-14.3, PA-14.5, M-30)', () => {
  it('cada alteração grava um único evento, que alimenta a Auditoria e o Histórico do Fluxo', async () => {
    const antes = db().eventos.length
    const fluxoAntes = historicoFluxo(db()).length
    como(U.lucas)
    await tickets.criarDemanda(idTicket(2494), {
      titulo: 'Conceder perfil fiscal à equipe contábil',
      id_subcategoria: 9,
      id_tipo_servico: 18,
      id_servico: 9,
      id_prioridade: 3,
    })
    const novos = novosEventos(antes)
    expect(novos.length).toBeGreaterThan(0)
    // O Histórico do Fluxo cresce exatamente com os mesmos eventos (sem cópia).
    const fluxoNovo = historicoFluxo(db()).slice(fluxoAntes)
    expect(fluxoNovo.map((h) => h.id_historico_fluxo)).toEqual(novos.map((e) => e.id_evento))
    // Não existe outra coleção de histórico gravada em paralelo.
    expect(db().historicoFluxo).toBeUndefined()
    expect(db().eventosChecklist).toBeUndefined()
    expect(db().historicoLimites).toBeUndefined()

    // A visão contextual do Ticket e a Auditoria mostram o mesmo registro e a mesma descrição.
    const ticket = await tickets.obterTicket(idTicket(2494))
    const { eventos } = await consultar({}, U.lucas)
    for (const h of ticket.historico) {
      const evento = eventos.find((e) => e.id_evento === h.id_historico_fluxo)
      expect(evento).toMatchObject({ descricao: h.descricao, data_hora: h.data_hora })
    }
    const demandaCriada = ticket.demandas.at(-1)
    const daDemanda = (await demandas.obterDemanda(demandaCriada.id_demanda)).historico
    expect(daDemanda.length).toBeGreaterThan(0)
    for (const h of daDemanda) {
      const evento = eventos.find((e) => e.id_evento === h.id_historico_fluxo)
      expect(evento.descricao).toBe(h.descricao)
      expect(evento.metadados.registrosRelacionados).toContain(`Ticket TK-2494`)
    }
  })

  it('eventos são imutáveis e a coleção é somente de acréscimo', async () => {
    const [primeiro] = db().eventos
    expect(Object.isFrozen(primeiro)).toBe(true)
    expect(Object.isFrozen(primeiro.metadados)).toBe(true)
    expect(() => {
      primeiro.descricao = 'Alterado'
    }).toThrow(TypeError)
    expect(() => {
      primeiro.metadados.justificativa = 'Inventada'
    }).toThrow(TypeError)

    const fotografia = JSON.stringify(db().eventos)
    como(U.helena)
    await configuracoes.atualizarLimite(3, 3)
    como(U.camila)
    const item = itemDaCamila()
    await demandas.marcarServicoRealizado(item.id_item_checklist, item.estado !== 'CONCLUIDO')
    // Os eventos anteriores continuam idênticos; só há acréscimos ao final.
    expect(JSON.stringify(db().eventos).startsWith(fotografia.slice(0, -1))).toBe(true)
    expect(db().eventos.length).toBeGreaterThan(JSON.parse(fotografia).length)

    // A API da Auditoria só consulta: nenhuma rota de edição ou exclusão.
    expect(auditoriaHandlers.map((h) => h.info.method)).toEqual(['GET'])

    // Ao recarregar o estado salvo na aba, os eventos voltam congelados.
    const recarregado = congelarEventos(JSON.parse(JSON.stringify({ eventos: db().eventos })))
    expect(Object.isFrozen(recarregado.eventos.at(-1).metadados)).toBe(true)
  })

  it('Serviços Realizados e Limite de Demandas são projeções dos mesmos eventos', async () => {
    como(U.camila)
    const item = itemDaCamila()
    const antes = db().eventos.length
    await demandas.marcarServicoRealizado(item.id_item_checklist, item.estado !== 'CONCLUIDO')
    const [evento] = novosEventos(antes)
    expect(novosEventos(antes)).toHaveLength(1)
    expect(evento.modulo).toBe('servicos-realizados')
    expect(eventosChecklist(db()).at(-1)).toMatchObject({
      id_evento_checklist: evento.id_evento,
      id_item_checklist: item.id_item_checklist,
    })

    como(U.helena)
    const limites = await configuracoes.atualizarLimite(3, 3)
    const ultimo = db().eventos.at(-1)
    expect(limites.historico[0]).toMatchObject({
      id_historico_limite: ultimo.id_evento,
      valor_anterior: 5,
      valor_novo: 3,
    })
  })
})

describe('Cobertura dos módulos (PA-14.1)', () => {
  it('operações dos módulos geram eventos classificados no módulo correto', async () => {
    const antes = db().eventos.length
    como(U.renata)
    const conta = await organizacao.criarUsuario({
      nome_completo: 'Otávio Prado',
      email: 'otavio.prado@empresa.com.br',
      ids_perfil_acesso: [4],
    })
    await organizacao.editarUsuario(conta.id_usuario, {
      nome_completo: 'Otávio Prado',
      email: 'otavio.p@empresa.com.br',
      ids_perfil_acesso: [4, 5],
    })
    como(U.helena)
    await organizacao.alocarUsuario(conta.id_usuario, { funcao: 'tecnico', id_equipe: 4 })
    await configuracoes.atualizarLimite(3, 3)
    await configuracoes.atualizarConfiguracaoSla({
      prazos: [{ id_tipo_servico: 5, id_prioridade: 3, prazo_resolucao_horas: 3 }],
    })
    await configuracoes.restaurarSlaPadrao()
    como(U.renata)
    await organizacao.inativarUsuario(conta.id_usuario)
    await organizacao.reativarUsuario(conta.id_usuario)
    como(U.lucas)
    await tickets.cancelarTicket(idTicket(2495), 'Demanda não identificável.')
    await tickets.criarDemanda(idTicket(2494), {
      titulo: 'Trocar cabo de rede',
      id_subcategoria: 3,
      id_tipo_servico: 5,
      id_prioridade: 3,
    })
    como(U.camila)
    await demandas.adicionarServicoRealizado(idDemanda(7811), {
      novo_servico: 'Calibração de leitor biométrico',
    })

    const porModulo = {}
    for (const e of novosEventos(antes)) (porModulo[e.modulo] ??= []).push(e.tipo)
    expect(porModulo).toMatchObject({
      usuarios: ['USUARIO_CADASTRADO', 'USUARIO_EDITADO', 'USUARIO_INATIVADO', 'USUARIO_REATIVADO'],
      'perfis-acesso': ['PERFIS_ALTERADOS', 'PERFIS_ALTERADOS'],
      alocacao: ['ALOCACAO_ALTERADA'],
      'catalogo-parametros': ['LIMITE_DEMANDAS_ALTERADO', 'SERVICO_CATALOGO_CADASTRADO'],
      'configuracoes-sla': ['SLA_ATUALIZADO', 'SLA_RESTAURADO'],
      'servicos-realizados': ['SERVICO_INCLUIDO'],
    })
    expect(porModulo.tickets).toEqual(expect.arrayContaining(['TICKET_CANCELADO']))
    expect(porModulo.demandas).toEqual(expect.arrayContaining(['DEMANDA_CRIADA']))
    // Estrutura Organizacional: sem operação de alteração nesta versão — nenhum evento.
    expect(porModulo['estrutura-organizacional']).toBeUndefined()
    // Cada evento gravado pertence a um dos 9 módulos fechados.
    const codigos = MODULOS.map((m) => m.codigo)
    expect(MODULOS).toHaveLength(9)
    expect(db().eventos.every((e) => codigos.includes(e.modulo))).toBe(true)
  })

  it('operação sem alteração efetiva não gera evento', async () => {
    como(U.renata)
    const antes = db().eventos.length
    await organizacao.editarUsuario(U.beatriz, {
      nome_completo: 'Beatriz Costa',
      email: 'beatriz.costa@empresa.com.br',
    })
    // Operações recusadas também não gravam nada.
    como(U.helena)
    await falha(organizacao.alocarUsuario(U.renata, { funcao: 'tecnico', id_equipe: 4 }))
    expect(db().eventos).toHaveLength(antes)
  })
})

describe('Metadados dinâmicos (PA-14.4)', () => {
  const metadadosDe = (evento) => Object.keys(evento.metadados)

  it('cada evento traz apenas os metadados aplicáveis, sem campos vazios', async () => {
    como(U.renata)
    const antes = db().eventos.length
    await organizacao.editarUsuario(U.beatriz, {
      nome_completo: 'Beatriz Costa',
      email: 'beatriz.c@empresa.com.br',
    })
    const [edicao] = novosEventos(antes)
    expect(metadadosDe(edicao)).toEqual(['valoresAnteriores', 'valoresNovos', 'origemOperacao'])
    expect(edicao.metadados.valoresAnteriores).toEqual({ 'E-mail': 'beatriz.costa@empresa.com.br' })
    expect(edicao.metadados.valoresNovos).toEqual({ 'E-mail': 'beatriz.c@empresa.com.br' })

    como(U.lucas)
    await tickets.cancelarTicket(idTicket(2495), 'Demanda não identificável.')
    const cancelamento = db().eventos.findLast((e) => e.tipo === 'TICKET_CANCELADO')
    expect(cancelamento.metadados).toMatchObject({
      justificativa: 'Demanda não identificável.',
      valoresNovos: { Status: 'Cancelado' },
    })

    como(U.helena)
    await configuracoes.atualizarConfiguracaoSla({
      prazos: [{ id_tipo_servico: 5, id_prioridade: 3, prazo_resolucao_horas: 3 }],
    })
    const sla = db().eventos.at(-1)
    // Só o parâmetro alterado aparece nos valores anteriores e novos.
    expect(Object.keys(sla.metadados.valoresNovos)).toHaveLength(1)
    expect(Object.values(sla.metadados.valoresNovos)).toEqual(['3 h'])
    expect(sla.metadados.justificativa).toBeUndefined()

    // Nenhum evento da coleção tem metadado desconhecido ou vazio.
    for (const evento of db().eventos) {
      for (const [chave, valor] of Object.entries(evento.metadados)) {
        expect(CHAVES_METADADOS).toContain(chave)
        expect(valor === '' || valor == null || valor.length === 0).toBe(false)
        if (typeof valor === 'object' && !Array.isArray(valor)) {
          expect(Object.keys(valor).length).toBeGreaterThan(0)
        }
      }
    }
  })

  it('operação automática não tem autor e informa a origem', async () => {
    const { eventos } = await consultar({ usuario: 'sistema', tipo: 'STATUS_TICKET_ATUALIZADO' })
    expect(eventos.length).toBeGreaterThan(0)
    for (const e of eventos) {
      expect(e.usuario).toBeNull()
      expect(e.metadados.origemOperacao).toBe('Consolidação automática do status do Ticket (PA-1)')
    }
  })

  it('efeitos decorrentes: inativação lista os vínculos encerrados', async () => {
    como(U.renata)
    await organizacao.inativarUsuario(U.paulo)
    const evento = db().eventos.at(-1)
    expect(evento.tipo).toBe('USUARIO_INATIVADO')
    expect(evento.metadados.efeitosDecorrentes.length).toBeGreaterThan(0)
    expect(evento.metadados.efeitosDecorrentes[0]).toMatch(/^Vínculo encerrado: /)
  })
})

describe('Sem registros fictícios de acesso (PA-14.2)', () => {
  it('consultas e navegação não geram eventos; tipos de sessão são apenas previstos', async () => {
    const antes = db().eventos.length
    como(U.lucas)
    await tickets.listarTickets()
    await tickets.obterTicket(idTicket(2494))
    como(U.helena)
    await configuracoes.obterLimites()
    await consultar()
    await consultar({ modulo: 'tickets' })
    expect(db().eventos).toHaveLength(antes)

    const sessao = ['LOGIN_REALIZADO', 'LOGIN_MALSUCEDIDO', 'LOGOUT', 'ACESSO_AUDITORIA']
    for (const tipo of sessao) {
      expect(TIPOS_EVENTO[tipo].previsto).toBe(true)
      expect(() =>
        registrarEvento(db(), { tipo, agora: '2026-12-04T13:30:00.000Z', descricao: 'x' }),
      ).toThrow('Tipo de evento não gravável')
    }
    expect(db().eventos.some((e) => sessao.includes(e.tipo))).toBe(false)
    const { tipos } = await consultar()
    expect(tipos.filter((t) => sessao.includes(t.codigo)).every((t) => t.previsto)).toBe(true)
  })
})

describe('Consulta e acesso exclusivo do Administrador (IS-13)', () => {
  it('Gerente, Supervisor, Técnico, Triagem e Não alocado recebem 403', async () => {
    for (const id of [U.helena, U.bruno, U.camila, U.lucas, U.beatriz]) {
      como(id)
      expect((await falha(auditoria.consultarAuditoria())).status).toBe(403)
    }
    como(U.renata)
    expect((await auditoria.consultarAuditoria()).total).toBe(db().eventos.length)
  })

  it('filtra por período, usuário, tipo de evento e módulo', async () => {
    const todos = (await consultar()).eventos
    expect(todos.map((e) => e.data_hora)).toEqual(
      [...todos.map((e) => e.data_hora)].sort().reverse(),
    )

    const porModulo = await consultar({ modulo: 'catalogo-parametros' })
    expect(porModulo.eventos.length).toBeGreaterThan(0)
    expect(porModulo.eventos.every((e) => e.modulo.codigo === 'catalogo-parametros')).toBe(true)

    const porUsuario = await consultar({ usuario: U.camila })
    expect(porUsuario.eventos.length).toBeGreaterThan(0)
    expect(porUsuario.eventos.every((e) => e.usuario?.id_usuario === U.camila)).toBe(true)

    const porTipo = await consultar({ tipo: 'DEMANDA_ASSUMIDA' })
    expect(porTipo.eventos.length).toBeGreaterThan(0)
    expect(porTipo.eventos.every((e) => e.tipo.codigo === 'DEMANDA_ASSUMIDA')).toBe(true)

    // Período em datas locais: [início do dia inicial, fim do dia final].
    const dia = (iso) => {
      const d = new Date(iso)
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }
    const alvo = dia(todos[0].data_hora)
    const noDia = await consultar({ inicio: alvo, fim: alvo })
    expect(noDia.total).toBe(todos.filter((e) => dia(e.data_hora) === alvo).length)
    expect(noDia.total).toBeGreaterThan(0)
    expect((await consultar({ inicio: '2099-01-01' })).total).toBe(0)

    como(U.renata)
    for (const filtros of [{ modulo: 'inexistente' }, { inicio: '04/12/2026' }]) {
      expect((await falha(auditoria.consultarAuditoria(filtros))).status).toBe(422)
    }
    expect(
      (await falha(auditoria.consultarAuditoria({ inicio: '2026-12-05', fim: '2026-12-01' })))
        .status,
    ).toBe(422)
  })
})
