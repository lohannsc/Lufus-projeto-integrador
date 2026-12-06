import { describe, expect, it } from 'vitest'
import { enablePersistence, getDb, resetDb } from '@/mocks/db'
import { U } from '@/test/fixtures'
import * as configuracoes from './configuracoes'
import * as demandas from './demandas'
import { ApiError, request, setSessionUser } from './http'
import * as organizacao from './organizacao'
import * as sessao from './sessao'
import * as tickets from './tickets'

/*
 * Testes da camada de serviços: as chamadas passam pelo cliente HTTP real e
 * são respondidas pelos handlers do MSW (msw/node), como no navegador.
 */

const como = (idUsuario) => setSessionUser(idUsuario)
const idDemanda = (numero) => getDb().demandas.find((d) => d.numero_demanda === numero).id_demanda
const ATIVAS = ['em-atendimento', 'aguardando-validacao', 'em-revisao']
const idTicket = (numero) => getDb().tickets.find((t) => t.numero_ticket === numero).id_ticket

async function falha(promise) {
  try {
    await promise
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError)
    return { status: error.status, codigo: error.codigo, mensagem: error.message }
  }
  throw new Error('A operação deveria ter falhado.')
}

describe('cliente HTTP', () => {
  it('converte falhas em ApiError e não deixa requisições escaparem para a rede', async () => {
    como(U.camila)
    expect(await falha(request('/rota-inexistente'))).toMatchObject({
      status: 0,
      codigo: 'FALHA_DE_REDE',
    })
  })
})

describe('sessão e usuários', () => {
  it('exige sessão: sem usuário, a API responde 401', async () => {
    expect(await falha(sessao.obterSessao())).toMatchObject({
      status: 401,
      codigo: 'NAO_AUTENTICADO',
    })
  })

  it('recusa sessão de usuário inativo', async () => {
    como(U.thiago)
    expect((await falha(sessao.obterSessao())).status).toBe(401)
  })

  it('devolve perfil, função e vínculos, sem dados sensíveis', async () => {
    como(U.camila)
    const usuario = await sessao.obterSessao()
    expect(usuario).toMatchObject({
      nome_completo: 'Camila Duarte',
      perfis: [{ codigo: 'tecnico' }],
      funcao: { codigo: 'tecnico', nome: 'Atendente Técnico' },
      equipes: [{ nome: 'Infraestrutura & Redes' }],
    })
    expect(usuario).not.toHaveProperty('senha_hash')

    como(U.beatriz)
    expect((await sessao.obterSessao()).funcao).toBeNull()

    como(U.carlos)
    const supervisor = await sessao.obterSessao()
    expect(supervisor.supervisao.departamentos).toEqual([
      { id_departamento: 2, nome: 'Tecnologia da Informação' },
    ])
  })

  it('Meu Perfil altera somente nome e foto', async () => {
    como(U.camila)
    const atualizado = await sessao.atualizarMeuPerfil({
      nome_completo: '  Camila Duarte Souza ',
      id_funcao_operacional: 1,
    })
    expect(atualizado.nome_completo).toBe('Camila Duarte Souza')
    expect(atualizado.funcao.codigo).toBe('tecnico')
    expect((await falha(sessao.atualizarMeuPerfil({ nome_completo: ' ' }))).status).toBe(422)
  })

  it('consulta a estrutura organizacional', async () => {
    como(U.helena)
    const equipes = await organizacao.listarEquipes({ departamento: 2 })
    expect(equipes.map((e) => e.nome)).toEqual([
      'Infraestrutura & Redes',
      'Suporte Estações de Trabalho',
      'Suporte Interno',
    ])
    expect(equipes[0]).toMatchObject({
      supervisores: [{ nome_completo: 'Bruno Santos' }],
      membros: [{ nome_completo: 'Camila Duarte' }],
      departamento: { nome: 'Tecnologia da Informação' },
    })
    const ativos = await organizacao.listarUsuarios({ ativo: true })
    expect(ativos.some((u) => u.nome_completo === 'Thiago Mendes')).toBe(false)
    expect((await falha(organizacao.obterEquipe(999))).status).toBe(404)
  })
})

describe('consulta de Tickets e Demandas', () => {
  it('filtra Tickets por status e busca', async () => {
    como(U.lucas)
    const resultado = await tickets.listarTickets({ busca: 'vpn' })
    expect(resultado.map((t) => t.codigo)).toEqual(['TK-2483'])
    expect(resultado[0]).toMatchObject({
      status: { codigo: 'em-acompanhamento' },
      responsavel_triagem: { nome_completo: 'Lucas Ferreira' },
      total_demandas: 2,
    })

    const finalizados = await tickets.listarTickets({ status: ['encerrado', 'cancelado'] })
    expect(finalizados.map((t) => t.codigo).sort()).toEqual(['TK-2459', 'TK-2461'])
    expect((await tickets.listarTickets({ responsavel: 'nenhum' })).map((t) => t.codigo)).toEqual([
      'TK-2495',
    ])
  })

  it('detalha o Ticket com Demandas, e-mail original, assentamentos e histórico', async () => {
    como(U.lucas)
    const ticket = await tickets.obterTicket(idTicket(2483))
    expect(ticket.demandas.map((d) => d.codigo)).toEqual(['DM-7811', 'DM-7804'])
    expect(ticket.mensagens[0]).toMatchObject({
      direcao: 'ENTRADA',
      remetente: 'marcos.silva@empresa.com.br',
    })
    expect(ticket.assentamentos[0].autor.nome_completo).toBe('Lucas Ferreira')
    expect(ticket.historico[0].evento).toBe('TICKET_RECEBIDO')
  })

  it('monta a fila pessoal e a fila da Equipe', async () => {
    como(U.camila)
    const minhas = await demandas.listarDemandas({ responsavel: 'eu', status: ATIVAS })
    expect(minhas.map((d) => d.codigo).sort()).toEqual(['DM-7799', 'DM-7811', 'DM-7814', 'DM-7815'])

    const disponiveis = await demandas.listarDemandas({
      equipe: 3,
      status: ['pendente', 'pendente-em-atendimento'],
    })
    // Ordenadas pelo vencimento do SLA (prazo mais próximo primeiro).
    expect(disponiveis.map((d) => [d.codigo, d.status.nome])).toEqual([
      ['DM-7818', 'Pendente'],
      ['DM-7802', 'Pendente em atendimento'],
    ])
  })

  it('apresenta SLA, classificação e referências resolvidas', async () => {
    como(U.camila)
    const demanda = await demandas.obterDemanda(idDemanda(7811))
    expect(demanda).toMatchObject({
      codigo: 'DM-7811',
      ticket: { codigo: 'TK-2483' },
      prioridade: { codigo: 'alta' },
      subcategoria: { nome: 'VPN Corporativa' },
      tipo_servico: { nome: 'Incidente' },
      equipe: { nome: 'Infraestrutura & Redes' },
      responsavel: { nome_completo: 'Camila Duarte' },
      sla: { prazo_horas: 4, situacao: expect.any(String) },
    })
    expect(demanda.servicos_executados[0].descricao).toBe(
      'Reinstalação do cliente VPN corporativo v4.8',
    )
    expect(demanda.atribuicoes.map((a) => a.usuario?.nome_completo ?? null)).toEqual([
      null,
      'Camila Duarte',
    ])
  })
})

describe('assunção de Demandas (RN §4.1, §5.4 e §7)', () => {
  it('assume Demanda disponível, registra atribuição e histórico', async () => {
    como(U.camila)
    const demanda = await demandas.assumirDemanda(idDemanda(7818))
    expect(demanda).toMatchObject({
      status: { codigo: 'em-atendimento' },
      responsavel: { nome_completo: 'Camila Duarte' },
    })
    const detalhe = await demandas.obterDemanda(idDemanda(7818))
    expect(detalhe.historico.at(-1)).toMatchObject({
      evento: 'DEMANDA_ASSUMIDA',
      status_anterior: 'pendente',
      status_novo: 'em-atendimento',
    })
    expect(detalhe.atribuicoes.filter((a) => a.data_fim == null)).toHaveLength(1)
  })

  it('bloqueia o Atendente Técnico no limite da Equipe', async () => {
    como(U.camila)
    await demandas.assumirDemanda(idDemanda(7818)) // 5 de 5
    expect(await falha(demandas.assumirDemanda(idDemanda(7802)))).toMatchObject({
      status: 409,
      codigo: 'LIMITE_ATINGIDO',
    })
  })

  it('não aplica o limite ao Supervisor', async () => {
    como(U.bruno)
    const demanda = await demandas.assumirDemanda(idDemanda(7802))
    expect(demanda.responsavel.nome_completo).toBe('Bruno Santos')
  })

  it('recusa Demanda já assumida e usuários fora da Equipe ou sem função', async () => {
    como(U.camila)
    expect((await falha(demandas.assumirDemanda(idDemanda(7811)))).status).toBe(409)
    como(U.marina)
    expect((await falha(demandas.assumirDemanda(idDemanda(7818)))).status).toBe(403)
    como(U.beatriz)
    expect((await falha(demandas.assumirDemanda(idDemanda(7818)))).status).toBe(403)
    como(U.rafael)
    expect((await falha(demandas.assumirDemanda(idDemanda(7818)))).status).toBe(403)
  })
})

describe('retirada pelo Supervisor (RN §5.2)', () => {
  it('devolve a Demanda à fila como Pendente em atendimento, sem reiniciar o SLA', async () => {
    como(U.camila)
    const antes = await demandas.obterDemanda(idDemanda(7811))

    como(U.bruno)
    const retirada = await demandas.retirarDemanda(idDemanda(7811))
    expect(retirada).toMatchObject({
      status: { codigo: 'pendente-em-atendimento' },
      responsavel: null,
      equipe: { nome: 'Infraestrutura & Redes' },
      sla_vencimento: antes.sla_vencimento,
    })

    const depois = await demandas.obterDemanda(idDemanda(7811))
    expect(depois.assentamentos).toEqual(antes.assentamentos)
    expect(depois.servicos_executados).toEqual(antes.servicos_executados)
    expect(depois.historico.at(-1).descricao).toContain('Camila Duarte')
  })

  it('aceita o Supervisor do Departamento e recusa quem está fora do escopo', async () => {
    como(U.rafael)
    expect((await falha(demandas.retirarDemanda(idDemanda(7811)))).status).toBe(403)
    como(U.camila)
    expect((await falha(demandas.retirarDemanda(idDemanda(7811)))).status).toBe(403)
    como(U.carlos)
    expect((await demandas.retirarDemanda(idDemanda(7811))).responsavel).toBeNull()
  })
})

describe('conclusão e validação (RN §4.3)', () => {
  it('percorre envio, devolução com parecer, revisão e aprovação', async () => {
    const id = idDemanda(7814)
    como(U.camila)
    await demandas.enviarParaValidacao(id)

    como(U.lucas)
    expect((await falha(demandas.validarDemanda(id, { decisao: 'devolver' }))).status).toBe(422)
    const devolvida = await demandas.validarDemanda(id, {
      decisao: 'devolver',
      parecer: 'Confirmar o teste com o solicitante.',
    })
    expect(devolvida.status.codigo).toBe('em-revisao')
    expect(devolvida.responsavel.nome_completo).toBe('Camila Duarte')

    como(U.camila)
    await demandas.registrarAssentamentoDemanda(id, 'Teste confirmado com o solicitante.')
    await demandas.enviarParaValidacao(id)

    como(U.fernanda)
    const aprovada = await demandas.validarDemanda(id, { decisao: 'aprovar' })
    expect(aprovada.status.codigo).toBe('encerrada')
    expect(aprovada.data_encerramento).toBeTruthy()

    const historico = (await demandas.obterDemanda(id)).historico.map((h) => h.status_novo)
    expect(historico.slice(-4)).toEqual([
      'aguardando-validacao',
      'em-revisao',
      'aguardando-validacao',
      'encerrada',
    ])
  })

  it('só o responsável conclui e só a Central valida', async () => {
    como(U.marina)
    expect((await falha(demandas.enviarParaValidacao(idDemanda(7811)))).status).toBe(403)
    como(U.bruno)
    expect(
      (await falha(demandas.validarDemanda(idDemanda(7799), { decisao: 'aprovar' }))).status,
    ).toBe(403)
    como(U.lucas)
    expect(
      (await falha(demandas.validarDemanda(idDemanda(7811), { decisao: 'aprovar' }))).codigo,
    ).toBe('STATUS_INVALIDO')
  })

  it('registra assentamentos e serviços apenas pelo responsável', async () => {
    como(U.marina)
    expect(
      (await falha(demandas.registrarAssentamentoDemanda(idDemanda(7811), 'Teste'))).status,
    ).toBe(403)

    como(U.camila)
    expect((await falha(demandas.registrarAssentamentoDemanda(idDemanda(7811), ' '))).status).toBe(
      422,
    )
    const assentamento = await demandas.registrarAssentamentoDemanda(idDemanda(7811), 'Ping ok.')
    const servico = await demandas.registrarServicoExecutado(idDemanda(7811), {
      descricao: 'Teste de conexão concluído',
      id_servico: 1,
    })
    const detalhe = await demandas.obterDemanda(idDemanda(7811))
    expect(detalhe.assentamentos.at(-1)).toMatchObject({
      id_assentamento: assentamento.id_assentamento,
      interno: true,
      autor: { nome_completo: 'Camila Duarte' },
    })
    expect(detalhe.servicos_executados.at(-1).servico.nome).toBe('Reinstalação de cliente VPN')
    expect(servico.id_usuario).toBe(U.camila)
  })
})

describe('Tickets: Demandas, encerramento e cancelamento (RN §3)', () => {
  it('cria Demanda com destino pela Subcategoria e SLA em horas úteis', async () => {
    como(U.lucas)
    const demanda = await tickets.criarDemanda(idTicket(2494), {
      titulo: 'Conceder perfil fiscal à equipe contábil',
      id_subcategoria: 9,
      id_tipo_servico: 18,
      id_servico: 9,
      id_prioridade: 3,
    })
    expect(demanda).toMatchObject({
      codigo: 'DM-7819',
      status: { codigo: 'pendente' },
      departamento: { nome: 'Sistemas Corporativos' },
      equipe: { nome: 'ERP & Fiscal' },
      responsavel: null,
      sla_prazo_horas: 8,
      // Sexta 10:30 + 8h úteis = 7h30 na sexta + 30 min na segunda (08:30 em Brasília).
      sla_vencimento: '2026-12-07T11:30:00.000Z',
    })
    const ticket = await tickets.obterTicket(idTicket(2494))
    expect(ticket.demandas).toHaveLength(1)
    expect(ticket.historico.at(-1).evento).toBe('DEMANDA_CRIADA')
  })

  it('valida a classificação e a função de quem cria', async () => {
    const dados = { titulo: 'Teste', id_subcategoria: 9, id_tipo_servico: 1, id_prioridade: 1 }
    como(U.lucas)
    expect((await falha(tickets.criarDemanda(idTicket(2494), dados))).status).toBe(422)
    como(U.camila)
    expect(
      (await falha(tickets.criarDemanda(idTicket(2494), { ...dados, id_tipo_servico: 18 }))).status,
    ).toBe(403)
  })

  it('encerra somente com todas as Demandas validadas e registra a comunicação final', async () => {
    como(U.lucas)
    expect((await falha(tickets.encerrarTicket(idTicket(2483), {}))).codigo).toBe(
      'ENCERRAMENTO_BLOQUEADO',
    )
    const encerrado = await tickets.encerrarTicket(idTicket(2472), {
      mensagem_final: 'Teclado substituído. Atendimento encerrado.',
    })
    expect(encerrado.status.codigo).toBe('encerrado')

    const detalhe = await tickets.obterTicket(idTicket(2472))
    expect(detalhe.mensagens.at(-1)).toMatchObject({
      direcao: 'SAIDA',
      destinatario: 'carla.nunes@empresa.com.br',
    })
    // Tickets encerrados não são reabertos nem recebem novas operações.
    expect((await falha(tickets.registrarAssentamentoTicket(idTicket(2472), 'x'))).codigo).toBe(
      'TICKET_FINALIZADO',
    )
  })

  it('exige motivo para encerrar Ticket sem Demandas', async () => {
    como(U.lucas)
    expect((await falha(tickets.encerrarTicket(idTicket(2494), {}))).status).toBe(422)
    const encerrado = await tickets.encerrarTicket(idTicket(2494), {
      justificativa: 'Solicitação resolvida durante a análise.',
    })
    expect(encerrado.status.codigo).toBe('encerrado')
  })

  it('cancela somente sem Demandas encaminhadas e com justificativa', async () => {
    como(U.lucas)
    expect((await falha(tickets.cancelarTicket(idTicket(2483), 'Engano'))).codigo).toBe(
      'CANCELAMENTO_BLOQUEADO',
    )
    expect((await falha(tickets.cancelarTicket(idTicket(2495), ''))).status).toBe(422)
    const cancelado = await tickets.cancelarTicket(idTicket(2495), 'Demanda não identificável.')
    expect(cancelado.status.codigo).toBe('cancelado')
    expect((await falha(tickets.cancelarTicket(idTicket(2495), 'Outra vez'))).status).toBe(409)
  })
})

describe('Configurações Gerenciais (RN §6, §7 e §10.1)', () => {
  it('altera o limite por Equipe com histórico e bloqueia quem fica acima dele', async () => {
    como(U.camila)
    expect((await falha(configuracoes.atualizarLimite(3, 3))).status).toBe(403)

    como(U.helena)
    expect((await falha(configuracoes.atualizarLimite(3, 0))).status).toBe(422)
    expect((await falha(configuracoes.atualizarLimite(1, 3))).status).toBe(422)
    const limites = await configuracoes.atualizarLimite(3, 3)
    expect(limites.historico[0]).toMatchObject({
      id_equipe: 3,
      valor_anterior: 5,
      valor_novo: 3,
      autor: { nome_completo: 'Helena Oliveira' },
    })

    // Camila tem 4 Demandas ativas: mantém todas, mas não recebe novas.
    como(U.camila)
    expect((await demandas.listarDemandas({ responsavel: 'eu', status: ATIVAS })).length).toBe(4)
    expect((await falha(demandas.assumirDemanda(idDemanda(7818)))).codigo).toBe('LIMITE_ATINGIDO')
  })

  it('versiona o SLA com autor, aplica a novas Demandas e restaura o padrão', async () => {
    como(U.helena)
    const sla = await configuracoes.atualizarConfiguracaoSla({
      prazos: [{ id_tipo_servico: 5, id_prioridade: 3, prazo_resolucao_horas: 3 }],
    })
    expect(sla.numero_versao).toBe(3)
    expect(sla.versoes[0]).toMatchObject({
      numero_versao: 3,
      autor: { nome_completo: 'Helena Oliveira' },
      data_fim: null,
    })
    expect(sla.versoes[1].data_fim).not.toBeNull()

    como(U.lucas)
    const nova = await tickets.criarDemanda(idTicket(2494), {
      titulo: 'Trocar cabo de rede',
      id_subcategoria: 3,
      id_tipo_servico: 5,
      id_prioridade: 3,
    })
    expect(nova.sla_prazo_horas).toBe(3)
    // Demandas já classificadas mantêm o SLA atribuído.
    expect((await demandas.obterDemanda(idDemanda(7818))).sla_prazo_horas).toBe(4)

    como(U.helena)
    const restaurado = await configuracoes.restaurarSlaPadrao()
    expect(restaurado.numero_versao).toBe(4)
    expect(
      restaurado.prazos.find((p) => p.id_tipo_servico === 5 && p.id_prioridade === 3)
        .prazo_resolucao_horas,
    ).toBe(6)
    expect(
      (await falha(configuracoes.atualizarConfiguracaoSla({ calendario: { hora_fim: '07:00' } })))
        .status,
    ).toBe(422)
  })
})

describe('persistência da demonstração', () => {
  it('mantém as alterações ao recarregar e descarta ao restaurar', async () => {
    const memoria = new Map()
    enablePersistence({
      getItem: (k) => memoria.get(k) ?? null,
      setItem: (k, v) => memoria.set(k, v),
      removeItem: (k) => memoria.delete(k),
    })
    como(U.camila)
    await demandas.assumirDemanda(idDemanda(7818))

    // Simula o recarregamento da página: o estado vem do armazenamento.
    enablePersistence({
      getItem: (k) => memoria.get(k) ?? null,
      setItem: (k, v) => memoria.set(k, v),
      removeItem: (k) => memoria.delete(k),
    })
    expect((await demandas.obterDemanda(idDemanda(7818))).status.codigo).toBe('em-atendimento')

    resetDb()
    expect((await demandas.obterDemanda(idDemanda(7818))).status.codigo).toBe('pendente')
    expect(memoria.size).toBe(0)
  })
})
