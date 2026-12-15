import { describe, expect, it } from 'vitest'
import { addBusinessHours } from '@/lib/sla'
import { enablePersistence, getDb, resetDb, setClock } from '@/mocks/db'
import { byId } from '@/mocks/domain/base'
import { desatribuirPorMudancaDeFuncao, processarVencimentos } from '@/mocks/domain/demandas'
import { colocarNaFila } from '@/mocks/domain/statusTicket'
import { receberTicket } from '@/mocks/domain/tickets'
import { AGORA, U } from '@/test/fixtures'
import * as catalogo from './catalogo'
import * as configuracoes from './configuracoes'
import * as demandas from './demandas'
import { ApiError, request, setSessionUser } from './http'
import * as organizacao from './organizacao'
import * as relatorios from './relatorios'
import * as sessao from './sessao'
import * as tickets from './tickets'
import { eventosChecklist, historicoFluxo } from '@/mocks/domain/auditoria'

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
      status: { codigo: 'em-andamento' },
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
    expect(demanda.checklists[0].itens.map((i) => [i.servico.nome, i.marcado])).toEqual([
      ['Reconfiguração de cliente VPN', true],
      ['Reinicialização de switch de acesso', false],
    ])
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
    // O registro de Camila é preservado e finalizado: somente leitura, sem
    // copiar itens; o serviço não realizado passa a ABANDONADO (PA-4, Q7).
    const itens = (d) => d.checklists[0].itens.map((i) => [i.servico.nome, i.marcado, i.estado])
    expect(antes.checklists[0].atual).toBe(true)
    expect(depois.checklists[0]).toMatchObject({
      atual: false,
      data_finalizacao: expect.any(String),
    })
    expect(itens(depois)).toEqual(
      itens(antes).map(([nome, marcado, estado]) => [
        nome,
        marcado,
        estado === 'PENDENTE' ? 'ABANDONADO' : estado,
      ]),
    )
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

  it('registra assentamentos apenas pelo responsável', async () => {
    como(U.marina)
    expect(
      (await falha(demandas.registrarAssentamentoDemanda(idDemanda(7811), 'Teste'))).status,
    ).toBe(403)

    como(U.camila)
    expect((await falha(demandas.registrarAssentamentoDemanda(idDemanda(7811), ' '))).status).toBe(
      422,
    )
    const assentamento = await demandas.registrarAssentamentoDemanda(idDemanda(7811), 'Ping ok.')
    const detalhe = await demandas.obterDemanda(idDemanda(7811))
    expect(detalhe.assentamentos.at(-1)).toMatchObject({
      id_assentamento: assentamento.id_assentamento,
      interno: true,
      autor: { nome_completo: 'Camila Duarte' },
    })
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
      codigo: 'DM-7821',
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
    // Encaminhar a primeira Demanda distribui o Ticket (Na fila → Distribuído).
    expect(ticket.status.codigo).toBe('distribuido')
    expect(ticket.historico.slice(-2).map((h) => h.evento)).toEqual([
      'DEMANDA_CRIADA',
      'STATUS_TICKET_ATUALIZADO',
    ])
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

  it('não encerra automaticamente: a Triagem encerra com todas as Demandas finalizadas', async () => {
    como(U.lucas)
    expect((await falha(tickets.encerrarTicket(idTicket(2483), {}))).codigo).toBe(
      'ENCERRAMENTO_BLOQUEADO',
    )
    // DM-7790 validada: o Ticket fica Em validação (PA-1.3) até a ação explícita (PA-3.7).
    const antes = await tickets.obterTicket(idTicket(2472))
    expect(antes.status.codigo).toBe('em-validacao')
    expect(antes.data_encerramento).toBeNull()

    const encerrado = await tickets.encerrarTicket(idTicket(2472), {
      mensagem_final: 'Teclado substituído. Atendimento encerrado.',
    })
    expect(encerrado.status.codigo).toBe('encerrado')
    const detalhe = await tickets.obterTicket(idTicket(2472))
    expect(detalhe.historico.at(-1).evento).toBe('TICKET_ENCERRADO')
    expect(detalhe.mensagens.at(-1)).toMatchObject({ direcao: 'SAIDA' })
    // Tickets encerrados não são reabertos nem recebem novas operações.
    expect((await falha(tickets.registrarAssentamentoTicket(idTicket(2472), 'x'))).codigo).toBe(
      'TICKET_FINALIZADO',
    )
  })

  it('exige motivo para encerrar Ticket sem Demandas e registra a comunicação final', async () => {
    como(U.lucas)
    expect((await falha(tickets.encerrarTicket(idTicket(2494), {}))).status).toBe(422)
    const encerrado = await tickets.encerrarTicket(idTicket(2494), {
      justificativa: 'Solicitação resolvida durante a análise.',
      mensagem_final: 'Orientação enviada. Atendimento encerrado.',
    })
    expect(encerrado.status.codigo).toBe('encerrado')
    const detalhe = await tickets.obterTicket(idTicket(2494))
    expect(detalhe.mensagens.at(-1)).toMatchObject({ direcao: 'SAIDA' })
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

describe('Assumir Ticket e histórico de responsáveis (Documento Mestre §7.5)', () => {
  const nomesResponsaveis = (detalhe) =>
    detalhe.responsaveis.map((r) => [r.usuario.nome_completo, r.data_fim == null])

  it('assume Ticket Na fila sem responsável e inicia a triagem (PA-3.2)', async () => {
    como(U.fernanda)
    const antes = await tickets.obterTicket(idTicket(2495))
    expect(antes.responsavel_triagem).toBeNull()
    expect(antes.responsaveis).toEqual([])
    expect(antes.status.codigo).toBe('na-fila')

    const assumido = await tickets.assumirTicket(idTicket(2495))
    expect(assumido.responsavel_triagem.nome_completo).toBe('Fernanda Alves')
    expect(assumido.status.codigo).toBe('em-triagem')

    const depois = await tickets.obterTicket(idTicket(2495))
    expect(nomesResponsaveis(depois)).toEqual([['Fernanda Alves', true]])
    expect(depois.historico.slice(-2)).toMatchObject([
      {
        evento: 'TICKET_ASSUMIDO',
        descricao: 'Ticket assumido por Fernanda Alves',
        status_anterior: null,
        status_novo: null,
      },
      {
        evento: 'STATUS_TICKET_ATUALIZADO',
        status_anterior: 'na-fila',
        status_novo: 'em-triagem',
        autor: { nome_completo: 'Fernanda Alves' },
      },
    ])
  })

  it('assume Ticket já atribuído, preservando o responsável anterior no histórico', async () => {
    como(U.fernanda)
    const antes = await tickets.obterTicket(idTicket(2494))
    expect(nomesResponsaveis(antes)).toEqual([['Lucas Ferreira', true]])

    await tickets.assumirTicket(idTicket(2494))
    const depois = await tickets.obterTicket(idTicket(2494))
    // PA-3.2: já Em triagem, a troca de responsável não gera nova transição.
    expect(antes.status.codigo).toBe('em-triagem')
    expect(depois.status.codigo).toBe('em-triagem')
    expect(depois.historico).toHaveLength(antes.historico.length + 1)
    expect(depois.historico.at(-1).evento).toBe('TICKET_ASSUMIDO')
    expect(nomesResponsaveis(depois)).toEqual([
      ['Lucas Ferreira', false],
      ['Fernanda Alves', true],
    ])
    expect(depois.responsaveis[0].data_fim).toBe(depois.responsaveis[1].data_atribuicao)
    expect(depois.historico.at(-1).descricao).toBe(
      'Ticket assumido por Fernanda Alves (responsável anterior: Lucas Ferreira)',
    )

    // Continua na fila compartilhada e muda de fila pessoal.
    const codigos = (lista) => lista.map((t) => t.codigo)
    expect(codigos(await tickets.listarTickets())).toContain('TK-2494')
    expect(codigos(await tickets.listarTickets({ responsavel: 'eu' }))).toContain('TK-2494')
    como(U.lucas)
    expect(codigos(await tickets.listarTickets({ responsavel: 'eu' }))).not.toContain('TK-2494')

    // O responsável anterior pode assumir de volta; o histórico só cresce.
    await tickets.assumirTicket(idTicket(2494))
    expect(nomesResponsaveis(await tickets.obterTicket(idTicket(2494)))).toEqual([
      ['Lucas Ferreira', false],
      ['Fernanda Alves', false],
      ['Lucas Ferreira', true],
    ])
  })

  it('recusa quem não é da Triagem, o próprio responsável e Tickets finalizados', async () => {
    como(U.camila)
    expect(await falha(tickets.assumirTicket(idTicket(2495)))).toMatchObject({ status: 403 })
    como(U.lucas)
    expect(await falha(tickets.assumirTicket(idTicket(2494)))).toMatchObject({
      status: 409,
      codigo: 'JA_RESPONSAVEL',
    })
    como(U.fernanda)
    expect(await falha(tickets.assumirTicket(idTicket(2461)))).toMatchObject({
      status: 409,
      codigo: 'TICKET_FINALIZADO',
    })
  })
})

describe('Prioridade derivada do Ticket (Documento Mestre §9)', () => {
  const prioridadeDe = async (numero) => (await tickets.obterTicket(idTicket(numero))).prioridade
  const naLista = async (numero) =>
    (await tickets.listarTickets()).find((t) => t.numero_ticket === numero).prioridade
  const idDm = (numero) => getDb().demandas.find((d) => d.numero_demanda === numero)
  const novaDemanda = (idPrioridade) =>
    tickets.criarDemanda(idTicket(2494), {
      titulo: `Demanda de prioridade ${idPrioridade}`,
      id_subcategoria: 9,
      id_tipo_servico: 18,
      id_prioridade: idPrioridade,
    })

  it('Ticket com uma Demanda assume a prioridade dela', async () => {
    como(U.lucas)
    expect(await prioridadeDe(2461)).toMatchObject({ codigo: 'baixa', nome: 'Baixa' })
    expect((await naLista(2461)).nome).toBe('Baixa')
  })

  it('Ticket com várias Demandas assume a maior prioridade', async () => {
    como(U.lucas)
    // DM-7811 Alta e DM-7804 Baixa.
    expect((await prioridadeDe(2483)).nome).toBe('Alta')
    expect((await naLista(2483)).nome).toBe('Alta')
  })

  it('Ticket sem Demandas tem prioridade nula', async () => {
    como(U.lucas)
    expect(await prioridadeDe(2494)).toBeNull()
    expect(await naLista(2494)).toBeNull()
  })

  it('recalcula ao vincular Demandas, inclusive de mesma prioridade', async () => {
    como(U.lucas)
    await novaDemanda(2)
    await novaDemanda(2)
    expect((await prioridadeDe(2494)).nome).toBe('Média')

    const critica = await novaDemanda(4)
    expect((await prioridadeDe(2494)).nome).toBe('Crítica')
    expect((await naLista(2494)).nome).toBe('Crítica')
    // A prioridade individual de cada Demanda não muda.
    const detalhe = await tickets.obterTicket(idTicket(2494))
    expect(detalhe.demandas.map((d) => d.prioridade.nome).sort()).toEqual([
      'Crítica',
      'Média',
      'Média',
    ])
    expect(critica.prioridade.nome).toBe('Crítica')
  })

  it('recalcula quando a prioridade de uma Demanda é alterada', async () => {
    // Não há operação de alteração de prioridade na API: simula a mudança no registro.
    como(U.lucas)
    idDm(7811).id_prioridade = 1 // Alta → Baixa
    expect((await prioridadeDe(2483)).nome).toBe('Baixa')
    idDm(7804).id_prioridade = 4 // Baixa → Crítica
    expect((await prioridadeDe(2483)).nome).toBe('Crítica')
  })
})

describe('Catálogo de serviços do Checklist (Documento Mestre §12.7)', () => {
  const nomes = (lista) => lista.map((s) => s.nome)

  it('disponibiliza Grupos e serviços, incluindo inativos e pendentes de classificação', async () => {
    como(U.camila)
    const { grupos_servicos: grupos, servicos } = await catalogo.obterCatalogoServicos()
    expect(grupos).toHaveLength(5)
    expect(servicos).toHaveLength(14)
    expect(servicos.find((s) => s.nome === 'Troca de toner')).toMatchObject({
      ativo: true,
      grupo: { nome: 'Impressão', ativo: false },
      disponivel: false,
    })
    expect(servicos.find((s) => s.nome === 'Ajuste de configuração de proxy')).toMatchObject({
      grupo: null,
      pendente_classificacao: true,
      disponivel: true,
    })
  })

  it('a busca traz somente serviços disponíveis para novas inclusões', async () => {
    como(U.camila)
    const todos = nomes(await catalogo.buscarServicosCatalogo(''))
    expect(todos).toHaveLength(12)
    expect(todos).not.toContain('Limpeza de cache do navegador') // serviço inativo
    expect(todos).not.toContain('Troca de toner') // Grupo inativo
    expect(todos).toContain('Ajuste de configuração de proxy') // Pendente de classificação
  })

  it('a busca ignora maiúsculas, minúsculas e acentos', async () => {
    como(U.camila)
    expect(nomes(await catalogo.buscarServicosCatalogo('ATUALIZACAO'))).toEqual([
      'Atualização de certificado do Wi-Fi',
      'Atualização de drivers',
    ])
    expect(await catalogo.buscarServicosCatalogo('inexistente')).toEqual([])
  })

  it('é independente da classificação das Demandas', async () => {
    como(U.camila)
    const classificacao = await catalogo.obterCatalogo()
    const { servicos } = await catalogo.obterCatalogoServicos()
    expect(classificacao).not.toHaveProperty('grupos_servicos')
    for (const servico of servicos) {
      expect(servico).not.toHaveProperty('id_tipo_servico')
      expect(servico).not.toHaveProperty('id_servico')
    }
  })
})

describe('Checklist — Serviços realizados (Documento Mestre §12)', () => {
  const registrosDe = async (numero) => (await demandas.obterDemanda(idDemanda(numero))).checklists
  const nomes = (registro) => registro.itens.map((i) => i.servico.nome)

  it('cria o registro do responsável na primeira inclusão e ordena pela prioridade do serviço', async () => {
    como(U.camila)
    expect(await registrosDe(7814)).toEqual([])
    // Média (Substituição de cabo) e Crítica (Reprocessamento de NF-e).
    await demandas.adicionarServicoRealizado(idDemanda(7814), { id_servico_catalogo: 2 })
    await demandas.adicionarServicoRealizado(idDemanda(7814), { id_servico_catalogo: 12 })
    const [registro] = await registrosDe(7814)
    expect(registro).toMatchObject({
      atual: true,
      origem: 'ATENDENTE',
      usuario: { nome_completo: 'Camila Duarte' },
      data_finalizacao: null,
    })
    expect(nomes(registro)).toEqual(['Reprocessamento de NF-e', 'Substituição de cabo de rede'])
    expect(
      registro.itens.every((i) => i.tipo === 'SERVICO_REALIZADO' && i.estado === 'PENDENTE'),
    ).toBe(true)
    // Sem prioridade (Pendente de classificação) fica por último.
    await demandas.adicionarServicoRealizado(idDemanda(7814), { id_servico_catalogo: 14 })
    expect(nomes((await registrosDe(7814))[0]).at(-1)).toBe('Ajuste de configuração de proxy')
  })

  it('recusa duplicado ativo, serviço indisponível e quem não é o responsável', async () => {
    como(U.camila)
    expect(
      (await falha(demandas.adicionarServicoRealizado(idDemanda(7811), { id_servico_catalogo: 3 })))
        .codigo,
    ).toBe('SERVICO_DUPLICADO')
    expect(
      (await falha(demandas.adicionarServicoRealizado(idDemanda(7811), { id_servico_catalogo: 8 })))
        .codigo,
    ).toBe('SERVICO_INDISPONIVEL')
    como(U.marina)
    expect(
      (await falha(demandas.adicionarServicoRealizado(idDemanda(7811), { id_servico_catalogo: 2 })))
        .status,
    ).toBe(403)
    // Gestão visualiza, mas não altera.
    como(U.helena)
    const item = (await registrosDe(7811))[0].itens[0]
    expect(
      (await falha(demandas.marcarServicoRealizado(item.id_item_checklist, false))).status,
    ).toBe(403)
    expect((await falha(demandas.excluirServicoRealizado(item.id_item_checklist))).status).toBe(403)
  })

  it('marca e desmarca com autoria e eventos de auditoria', async () => {
    como(U.camila)
    const item = (await registrosDe(7811))[0].itens.find((i) => !i.marcado)
    await demandas.marcarServicoRealizado(item.id_item_checklist, true)
    let atual = (await registrosDe(7811))[0].itens.find(
      (i) => i.id_item_checklist === item.id_item_checklist,
    )
    expect(atual).toMatchObject({
      marcado: true,
      estado: 'CONCLUIDO',
      id_usuario_marcacao: U.camila,
    })
    await demandas.marcarServicoRealizado(item.id_item_checklist, false)
    atual = (await registrosDe(7811))[0].itens.find(
      (i) => i.id_item_checklist === item.id_item_checklist,
    )
    expect(atual.estado).toBe('PENDENTE')
    const eventos = eventosChecklist(getDb())
      .filter((e) => e.id_item_checklist === item.id_item_checklist)
      .map((e) => e.evento)
    expect(eventos).toEqual(['INCLUSAO', 'MARCACAO', 'DESMARCACAO'])
  })

  it('exclui logicamente, restaura e permite incluir de novo como nova ação', async () => {
    como(U.camila)
    const [marcado] = (await registrosDe(7811))[0].itens
    await demandas.excluirServicoRealizado(marcado.id_item_checklist)
    expect(nomes((await registrosDe(7811))[0])).not.toContain(marcado.servico.nome)
    // Nunca é excluído fisicamente.
    expect(
      getDb().itensChecklist.find((i) => i.id_item_checklist === marcado.id_item_checklist),
    ).toMatchObject({ excluido: true, id_usuario_exclusao: U.camila })

    await demandas.restaurarServicoRealizado(marcado.id_item_checklist)
    expect(nomes((await registrosDe(7811))[0])).toContain(marcado.servico.nome)

    await demandas.excluirServicoRealizado(marcado.id_item_checklist)
    const nova = await demandas.adicionarServicoRealizado(idDemanda(7811), {
      id_servico_catalogo: marcado.id_servico_catalogo,
    })
    expect(nova.id_item_checklist).not.toBe(marcado.id_item_checklist)
    // Com outro igual ativo, a restauração é recusada.
    expect(
      (await falha(demandas.restaurarServicoRealizado(marcado.id_item_checklist))).codigo,
    ).toBe('SERVICO_DUPLICADO')
    const eventos = eventosChecklist(getDb())
      .filter((e) => e.id_item_checklist === marcado.id_item_checklist)
      .map((e) => e.evento)
    expect(eventos).toEqual(['INCLUSAO', 'MARCACAO', 'EXCLUSAO', 'RESTAURACAO', 'EXCLUSAO'])
  })

  it('registro com todos os itens excluídos deixa de aparecer', async () => {
    como(U.camila)
    for (const item of (await registrosDe(7811))[0].itens) {
      await demandas.excluirServicoRealizado(item.id_item_checklist)
    }
    expect(await registrosDe(7811)).toEqual([])
  })

  it('cadastra serviço não encontrado como Pendente de classificação', async () => {
    como(U.camila)
    await demandas.adicionarServicoRealizado(idDemanda(7811), { novo_servico: '  Teste de ping  ' })
    const catalogoAtual = await catalogo.obterCatalogoServicos()
    expect(catalogoAtual.servicos.find((s) => s.nome === 'Teste de ping')).toMatchObject({
      grupo: null,
      pendente_classificacao: true,
      disponivel: true,
      id_prioridade: null,
    })
    expect((await catalogo.buscarServicosCatalogo('ping')).map((s) => s.nome)).toEqual([
      'Teste de ping',
    ])
    // Nome já existente reaproveita o serviço do Catálogo.
    await demandas.adicionarServicoRealizado(idDemanda(7814), {
      novo_servico: 'reconfiguração de cliente vpn',
    })
    como(U.camila)
    expect(nomes((await registrosDe(7814))[0])).toEqual(['Reconfiguração de cliente VPN'])
    expect(
      (await catalogo.obterCatalogoServicos()).servicos.filter((s) =>
        s.nome.toLowerCase().includes('vpn'),
      ),
    ).toHaveLength(1)
  })

  it('preserva registros anteriores sem copiar itens; o novo responsável tem registro próprio', async () => {
    // DM-7802: Camila registrou antes da retirada pelo Supervisor.
    // Assumida pelo Supervisor da Equipe, que segue as mesmas regras (§12.7).
    como(U.bruno)
    const [anterior] = await registrosDe(7802)
    expect(anterior).toMatchObject({ atual: false, usuario: { nome_completo: 'Camila Duarte' } })
    await demandas.assumirDemanda(idDemanda(7802))
    expect(await registrosDe(7802)).toHaveLength(1)

    await demandas.adicionarServicoRealizado(idDemanda(7802), { id_servico_catalogo: 7 })
    const registros = await registrosDe(7802)
    expect(registros.map((r) => [r.usuario.nome_completo, r.atual])).toEqual([
      ['Bruno Santos', true],
      ['Camila Duarte', false],
    ])
    expect(nomes(registros[0])).toEqual(['Atualização de drivers'])
    // O registro anterior não é alterado pelo novo responsável.
    expect(
      (await falha(demandas.marcarServicoRealizado(registros[1].itens[0].id_item_checklist, true)))
        .status,
    ).toBe(403)
  })

  it('o mesmo atendente ao reassumir cria um novo registro; o anterior continua finalizado (Q8)', async () => {
    como(U.bruno)
    await demandas.retirarDemanda(idDemanda(7811))
    como(U.camila)
    await demandas.assumirDemanda(idDemanda(7811))
    expect((await registrosDe(7811)).map((r) => r.atual)).toEqual([false])
    await demandas.adicionarServicoRealizado(idDemanda(7811), { id_servico_catalogo: 2 })
    const [novo, anterior] = await registrosDe(7811)
    expect(novo).toMatchObject({ atual: true, data_finalizacao: null })
    expect(nomes(novo)).toEqual([expect.any(String)])
    expect(anterior).toMatchObject({ atual: false, usuario: { nome_completo: 'Camila Duarte' } })
    expect(anterior.data_finalizacao).not.toBeNull()
    expect(
      (await falha(demandas.marcarServicoRealizado(anterior.itens[0].id_item_checklist, true)))
        .status,
    ).toBe(403)
  })

  it('não altera o registro depois do encaminhamento e não encerra a Demanda', async () => {
    como(U.camila)
    const [registro] = await registrosDe(7811)
    for (const item of registro.itens) {
      await demandas.marcarServicoRealizado(item.id_item_checklist, true)
    }
    expect((await demandas.obterDemanda(idDemanda(7811))).status.codigo).toBe('em-atendimento')
    await demandas.enviarParaValidacao(idDemanda(7811))
    expect(
      (await falha(demandas.excluirServicoRealizado(registro.itens[0].id_item_checklist))).codigo,
    ).toBe('STATUS_INVALIDO')
  })
})

describe('Status automático do Ticket (PA-1 e PA-3, 14/12/2026)', () => {
  const statusDo = async (numero) => (await tickets.obterTicket(idTicket(numero))).status?.codigo
  const ultimoStatus = async (numero) => {
    const historico = (await tickets.obterTicket(idTicket(numero))).historico
    return historico.filter((h) => h.evento === 'STATUS_TICKET_ATUALIZADO').at(-1)
  }

  it('nasce Na fila ao ser recebido por e-mail, com uma única transição (PA-3.1)', async () => {
    const db = getDb()
    const novo = receberTicket(
      db,
      {
        numero_ticket: 9001,
        nome_solicitante: 'Teste',
        email_solicitante: 'teste@empresa.com.br',
        assunto: 'Teste de status',
        descricao_inicial: 'Mensagem',
      },
      '2026-12-04T13:00:00.000Z',
    )
    como(U.lucas)
    const naFila = await tickets.obterTicket(novo.id_ticket)
    expect(naFila.status).toMatchObject({ codigo: 'na-fila', nome: 'Na fila' })
    expect(naFila.historico.map((h) => [h.evento, h.status_anterior, h.status_novo])).toEqual([
      ['TICKET_RECEBIDO', null, null],
      ['STATUS_TICKET_ATUALIZADO', null, 'na-fila'],
    ])

    // Inclusão na fila é idempotente: nenhuma transição repetida.
    colocarNaFila(db, novo, '2026-12-04T13:01:00.000Z')
    expect((await tickets.obterTicket(novo.id_ticket)).historico).toHaveLength(2)
  })

  it('Distribuído ao encaminhar e Em andamento quando uma Demanda entra em atendimento', async () => {
    como(U.lucas)
    expect(await statusDo(2493)).toBe('distribuido')
    como(U.camila)
    await demandas.assumirDemanda(idDemanda(7818))
    expect(await statusDo(2493)).toBe('em-andamento')
  })

  it('Em validação, volta para Distribuído na devolução (PA-1.3) e não encerra sozinho', async () => {
    const id = idDemanda(7814)
    como(U.lucas)
    expect(await statusDo(2489)).toBe('em-andamento')
    como(U.camila)
    await demandas.enviarParaValidacao(id)
    como(U.lucas)
    expect(await statusDo(2489)).toBe('em-validacao')

    await demandas.validarDemanda(id, { decisao: 'devolver', parecer: 'Revisar o teste.' })
    // Em revisão sem Demanda em atendimento: Distribuído (PA-1.3 substitui a §7.4.3).
    expect(await statusDo(2489)).toBe('distribuido')
    expect(await ultimoStatus(2489)).toMatchObject({
      status_anterior: 'em-validacao',
      status_novo: 'distribuido',
    })

    como(U.camila)
    await demandas.enviarParaValidacao(id)
    como(U.lucas)
    await demandas.validarDemanda(id, { decisao: 'aprovar' })
    // Todas validadas: Em validação até o encerramento explícito (PA-1.3 e PA-3.7).
    expect(await statusDo(2489)).toBe('em-validacao')
    await tickets.encerrarTicket(idTicket(2489), {})
    const encerrado = await tickets.obterTicket(idTicket(2489))
    expect(encerrado.status.codigo).toBe('encerrado')
    expect(encerrado.data_encerramento).toBeTruthy()
    // Encerrado não é reaberto.
    expect((await falha(tickets.registrarAssentamentoTicket(idTicket(2489), 'x'))).codigo).toBe(
      'TICKET_FINALIZADO',
    )
  })

  it('Em andamento enquanto houver Demanda em atendimento, mesmo com outras em validação', async () => {
    como(U.lucas)
    expect(await statusDo(2483)).toBe('em-andamento')
    await demandas.validarDemanda(idDemanda(7804), { decisao: 'aprovar' })
    expect(await statusDo(2483)).toBe('em-andamento')
  })

  it('reavalia pela matriz completa quando a Demanda sai de Em atendimento (PA-3.6)', async () => {
    como(U.lucas)
    // DM-7802 voltou a Para retomada: Distribuído (PA-1.2).
    expect(await statusDo(2481)).toBe('distribuido')
    // TK-2483: aprovar DM-7804 com DM-7811 em atendimento mantém Em andamento, sem nova transição.
    const transicoes = async () =>
      (await tickets.obterTicket(idTicket(2483))).historico.filter(
        (h) => h.evento === 'STATUS_TICKET_ATUALIZADO',
      ).length
    const antes = await transicoes()
    await demandas.validarDemanda(idDemanda(7804), { decisao: 'aprovar' })
    expect(await statusDo(2483)).toBe('em-andamento')
    expect(await transicoes()).toBe(antes)
    // DM-7811 sai de Em atendimento: Validada + Em validação → Em validação (PA-1.3).
    como(U.camila)
    await demandas.enviarParaValidacao(idDemanda(7811))
    como(U.lucas)
    expect(await statusDo(2483)).toBe('em-validacao')
    expect(await transicoes()).toBe(antes + 1)
    expect(await ultimoStatus(2483)).toMatchObject({
      status_anterior: 'em-andamento',
      status_novo: 'em-validacao',
    })
  })
})

describe('Cancelamento de Demanda (Documento Mestre §7.6 e §8.2)', () => {
  it('o responsável encaminha com justificativa; só ele e só em atendimento', async () => {
    como(U.marina)
    expect((await falha(demandas.solicitarCancelamento(idDemanda(7814), 'Desistiu'))).status).toBe(
      403,
    )
    como(U.camila)
    expect((await falha(demandas.solicitarCancelamento(idDemanda(7814), ' '))).status).toBe(422)
    como(U.lucas)
    expect((await falha(demandas.solicitarCancelamento(idDemanda(7818), 'Desistiu'))).status).toBe(
      403,
    )
  })

  it('aguarda validação e só passa a Cancelado com a aprovação da Central', async () => {
    const id = idDemanda(7814)
    como(U.camila)
    const encaminhada = await demandas.solicitarCancelamento(
      id,
      'Solicitante desistiu da solicitação.',
    )
    expect(encaminhada.status.codigo).toBe('aguardando-validacao')
    expect(encaminhada.cancelamento_solicitado).toMatchObject({
      justificativa: 'Solicitante desistiu da solicitação.',
      id_usuario: U.camila,
    })
    // Encaminhada, a Demanda não volta a ser operada pelo atendente.
    expect((await falha(demandas.solicitarCancelamento(id, 'De novo'))).codigo).toBe(
      'STATUS_INVALIDO',
    )

    como(U.lucas)
    expect((await tickets.obterTicket(idTicket(2489))).status.codigo).toBe('em-validacao')
    const cancelada = await demandas.validarDemanda(id, { decisao: 'aprovar' })
    expect(cancelada.status).toMatchObject({ codigo: 'cancelado', nome: 'Cancelado' })
    expect(cancelada.data_encerramento).toBeTruthy()
    const historico = (await demandas.obterDemanda(id)).historico
    expect(historico.slice(-2).map((h) => h.evento)).toEqual([
      'CANCELAMENTO_ENCAMINHADO',
      'CANCELAMENTO_APROVADO',
    ])

    // Todas as Demandas canceladas: o Ticket não é cancelado automaticamente (PA-1.5);
    // fica Em validação, apto ao encerramento explícito (PA-3.7).
    const ticket = await tickets.obterTicket(idTicket(2489))
    expect(ticket.status.codigo).toBe('em-validacao')
    expect(ticket.data_encerramento).toBeNull()
    const encerrado = await tickets.encerrarTicket(idTicket(2489), {})
    expect(encerrado.status.codigo).toBe('encerrado')
    expect((await falha(tickets.registrarAssentamentoTicket(idTicket(2489), 'x'))).codigo).toBe(
      'TICKET_FINALIZADO',
    )
  })

  it('devolvido pela Central, o pedido deixa de valer e a Demanda volta para Em revisão', async () => {
    const id = idDemanda(7814)
    como(U.camila)
    await demandas.solicitarCancelamento(id, 'Solicitante desistiu.')
    como(U.lucas)
    expect((await falha(demandas.validarDemanda(id, { decisao: 'devolver' }))).status).toBe(422)
    const devolvida = await demandas.validarDemanda(id, {
      decisao: 'devolver',
      parecer: 'O solicitante confirmou que ainda precisa do atendimento.',
    })
    expect(devolvida.status.codigo).toBe('em-revisao')
    expect(devolvida.cancelamento_solicitado).toBeNull()
    // Em revisão sem Demanda em atendimento: Distribuído (PA-1.3).
    expect((await tickets.obterTicket(idTicket(2489))).status.codigo).toBe('distribuido')
    // A justificativa permanece no histórico.
    const historico = (await demandas.obterDemanda(id)).historico
    expect(historico.some((h) => h.descricao.includes('Solicitante desistiu.'))).toBe(true)
  })

  it('o Ticket só é cancelado pela Central antes da distribuição', async () => {
    como(U.lucas)
    expect((await falha(tickets.cancelarTicket(idTicket(2493), 'Desistência'))).status).toBe(409)
  })
})

describe('Fila Vencida da Central (revisão do Lote 1)', () => {
  it('SLA expirado leva a Demanda à fila Vencida, preservando o responsável anterior', async () => {
    como(U.lucas)
    const vencida = await demandas.obterDemanda(idDemanda(7797))
    expect(vencida).toMatchObject({
      status: { codigo: 'vencida', nome: 'Vencida' },
      responsavel: null,
      responsavel_anterior: { nome_completo: 'Rafael Lima' },
      data_encerramento: null,
      sla: { situacao: 'vencido' },
    })
    expect(vencida.data_entrada_vencida).toBeTruthy()
    expect(vencida.historico.at(-1)).toMatchObject({
      evento: 'DEMANDA_VENCIDA',
      status_anterior: 'em-atendimento',
      status_novo: 'vencida',
    })
    expect(vencida.historico.at(-1).descricao).toContain('Rafael Lima')
    // Atribuição de Rafael preservada e encerrada; histórico anterior mantido.
    expect(
      vencida.atribuicoes.map((a) => [a.usuario?.nome_completo ?? null, a.data_fim != null]),
    ).toEqual([
      [null, true],
      ['Rafael Lima', true],
      [null, false],
    ])
    expect((await demandas.listarDemandas({ status: ['vencida'] })).map((d) => d.codigo)).toEqual([
      'DM-7797',
      'DM-7820',
    ])
    // Não cancela nem encerra: só com Demanda Vencida o Ticket fica Em validação (PA-1.4).
    expect((await tickets.obterTicket(idTicket(2476))).status.codigo).toBe('em-validacao')
    como(U.rafael)
    const minhas = await demandas.listarDemandas({ responsavel: 'eu' })
    expect(minhas.map((d) => d.codigo)).not.toContain('DM-7797')
  })

  it('entra uma única vez; Aguardando validação não entra', async () => {
    const db = getDb()
    processarVencimentos(db, '2027-02-01T13:00:00.000Z')
    const codigoDe = (numero) =>
      byId(
        db,
        'statusDemanda',
        db.demandas.find((d) => d.numero_demanda === numero).id_status_demanda,
      ).codigo
    expect(codigoDe(7799)).toBe('aguardando-validacao')
    expect(codigoDe(7804)).toBe('aguardando-validacao')
    expect(codigoDe(7811)).toBe('vencida')
    expect(codigoDe(7818)).toBe('vencida')

    como(U.lucas)
    await demandas.reencaminharDemanda(idDemanda(7797))
    expect(processarVencimentos(db, '2027-03-01T13:00:00.000Z')).toBe(0)
    expect(codigoDe(7797)).toBe('pendente-em-atendimento')
  })

  it('reencaminha à fila da Equipe responsável; só a Central e só Demanda vencida', async () => {
    como(U.rafael)
    expect((await falha(demandas.reencaminharDemanda(idDemanda(7797)))).status).toBe(403)
    como(U.lucas)
    expect((await falha(demandas.reencaminharDemanda(idDemanda(7818)))).codigo).toBe(
      'STATUS_INVALIDO',
    )
    const reencaminhada = await demandas.reencaminharDemanda(idDemanda(7797))
    expect(reencaminhada).toMatchObject({
      status: { codigo: 'pendente-em-atendimento' },
      responsavel: null,
      equipe: { nome: 'ERP & Fiscal' },
    })
    const fila = await demandas.listarDemandas({
      equipe: 6,
      status: ['pendente', 'pendente-em-atendimento'],
    })
    expect(fila.map((d) => d.codigo)).toContain('DM-7797')
    expect((await demandas.obterDemanda(idDemanda(7797))).historico.at(-1).evento).toBe(
      'DEMANDA_REENCAMINHADA',
    )
  })

  it('encaminha a atendente específico com as regras de atribuição existentes', async () => {
    como(U.lucas)
    // Fora da Equipe ou sem função: recusado.
    expect((await falha(demandas.encaminharDemanda(idDemanda(7820), U.camila))).status).toBe(403)
    expect((await falha(demandas.encaminharDemanda(idDemanda(7820), U.beatriz))).status).toBe(403)
    // Limite simultâneo do Atendente Técnico.
    getDb().equipes.find((e) => e.id_equipe === 5).limite_demandas_simultaneas = 0
    expect((await falha(demandas.encaminharDemanda(idDemanda(7820), U.paulo))).codigo).toBe(
      'LIMITE_ATINGIDO',
    )
    getDb().equipes.find((e) => e.id_equipe === 5).limite_demandas_simultaneas = 5
    const encaminhada = await demandas.encaminharDemanda(idDemanda(7820), U.paulo)
    expect(encaminhada).toMatchObject({
      status: { codigo: 'em-atendimento' },
      responsavel: { nome_completo: 'Paulo Henrique' },
    })
    const historico = (await demandas.obterDemanda(idDemanda(7820))).historico
    expect(historico.at(-1)).toMatchObject({ evento: 'DEMANDA_ENCAMINHADA' })
  })

  it('o Supervisor da Equipe também pode receber a Demanda, sem limite', async () => {
    getDb().equipes.find((e) => e.id_equipe === 6).limite_demandas_simultaneas = 0
    como(U.lucas)
    const encaminhada = await demandas.encaminharDemanda(idDemanda(7797), U.rafael)
    expect(encaminhada.responsavel.nome_completo).toBe('Rafael Lima')
  })
})

describe('Cancelamento de Demanda pela Central (revisão do Lote 1)', () => {
  it('exige justificativa, é exclusivo da Central e não vale para Demanda finalizada', async () => {
    como(U.camila)
    expect((await falha(demandas.cancelarDemanda(idDemanda(7797), 'x'))).status).toBe(403)
    como(U.lucas)
    expect((await falha(demandas.cancelarDemanda(idDemanda(7797), ' '))).status).toBe(422)
    expect((await falha(demandas.cancelarDemanda(idDemanda(7790), 'x'))).codigo).toBe(
      'STATUS_INVALIDO',
    )
  })

  it('cancela a Demanda vencida, preserva o histórico e, sendo a única, não cancela o Ticket', async () => {
    como(U.lucas)
    const cancelada = await demandas.cancelarDemanda(
      idDemanda(7797),
      'Solicitante não precisa mais.',
    )
    expect(cancelada.status.codigo).toBe('cancelado')
    expect(cancelada.data_encerramento).toBeTruthy()
    const historico = (await demandas.obterDemanda(idDemanda(7797))).historico
    expect(historico.map((h) => h.evento).slice(-2)).toEqual([
      'DEMANDA_VENCIDA',
      'CANCELAMENTO_CENTRAL',
    ])
    // Sem cancelamento automático do Ticket (PA-1.5): Em validação, apto ao encerramento.
    const ticket = await tickets.obterTicket(idTicket(2476))
    expect(ticket.status.codigo).toBe('em-validacao')
    expect(ticket.data_encerramento).toBeNull()
  })

  it('com outra Demanda encerrada, o Ticket fica Em validação e a Triagem encerra', async () => {
    como(U.lucas)
    await demandas.validarDemanda(idDemanda(7804), { decisao: 'aprovar' })
    await demandas.cancelarDemanda(idDemanda(7811), 'Atendido por outro canal.')
    const ticket = await tickets.obterTicket(idTicket(2483))
    expect(ticket.status.codigo).toBe('em-validacao')
    expect(ticket.demandas_encerradas).toBe(2)
    const encerrado = await tickets.encerrarTicket(idTicket(2483), {})
    expect(encerrado.status.codigo).toBe('encerrado')
  })

  it('preserva o fluxo do atendente: a solicitação continua passando pela validação', async () => {
    como(U.camila)
    const encaminhada = await demandas.solicitarCancelamento(idDemanda(7814), 'Desistência.')
    expect(encaminhada.status.codigo).toBe('aguardando-validacao')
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

describe('Redistribuição, envio para fila e transferência (PA-4; Documento Mestre §8.4)', () => {
  const db = () => getDb()
  const idEquipe = (nome) => db().equipes.find((e) => e.nome === nome).id_equipe
  const INFRA = 'Infraestrutura & Redes'
  const ativasDe = (idUsuario) =>
    db().demandas.filter(
      (d) =>
        d.id_usuario_responsavel === idUsuario &&
        !byId(db(), 'statusDemanda', d.id_status_demanda).finalizador,
    ).length
  const registroAberto = (numero, idUsuario) =>
    db().checklists.find(
      (c) =>
        c.id_demanda === idDemanda(numero) &&
        c.id_usuario === idUsuario &&
        c.data_finalizacao == null,
    )
  const encerramentos = (idChecklist) =>
    eventosChecklist(db()).filter(
      (e) => e.id_checklist === idChecklist && e.evento === 'ENCERRAMENTO',
    )

  it('Supervisor de Equipe redistribui entre as equipes do próprio escopo, preservando SLA, histórico e assentamentos', async () => {
    // Rafael supervisiona ERP & Fiscal e Acessos e Permissões (mesmo Departamento).
    // ERP & Fiscal não tem técnico nos dados de demonstração: o Gerente aloca Beatriz.
    como(U.helena)
    await organizacao.alocarUsuario(U.beatriz, {
      funcao: 'tecnico',
      id_equipe: idEquipe('ERP & Fiscal'),
    })
    // DM-7797 está na fila Vencida: a Central a reencaminha e Beatriz a assume.
    como(U.lucas)
    await demandas.reencaminharDemanda(idDemanda(7797))
    como(U.beatriz)
    await demandas.assumirDemanda(idDemanda(7797))
    await demandas.adicionarServicoRealizado(idDemanda(7797), { id_servico_catalogo: 10 })
    await demandas.registrarAssentamentoDemanda(idDemanda(7797), 'Análise iniciada.')
    const antes = await demandas.obterDemanda(idDemanda(7797))
    const registroBeatriz = registroAberto(7797, U.beatriz)
    expect(ativasDe(U.beatriz)).toBe(1)

    como(U.rafael)
    const resultado = await demandas.redistribuirDemanda(idDemanda(7797), {
      idEquipe: idEquipe('Acessos e Permissões'),
      idUsuario: U.rafael,
    })
    expect(resultado).toMatchObject({
      status: { codigo: 'em-atendimento' },
      responsavel: { nome_completo: 'Rafael Lima' },
      equipe: { nome: 'Acessos e Permissões' },
      departamento: { id_departamento: antes.departamento.id_departamento },
      sla_vencimento: antes.sla_vencimento,
    })
    expect(ativasDe(U.beatriz)).toBe(0)

    const depois = await demandas.obterDemanda(idDemanda(7797))
    expect(depois.assentamentos).toEqual(antes.assentamentos)
    expect(depois.historico.slice(0, antes.historico.length)).toEqual(antes.historico)
    expect(depois.historico.at(-1)).toMatchObject({
      evento: 'DEMANDA_REDISTRIBUIDA',
      descricao: 'Redistribuída de Beatriz Costa para Rafael Lima (Equipe Acessos e Permissões)',
    })
    // Responsável anterior na atribuição encerrada; o novo na vigente.
    expect(depois.atribuicoes.slice(-2).map((a) => [a.usuario?.nome_completo, a.data_fim])).toEqual(
      [
        ['Beatriz Costa', expect.any(String)],
        ['Rafael Lima', null],
      ],
    )
    // Registro de Beatriz finalizado: PENDENTE → ABANDONADO e evento Encerramento.
    expect(registroBeatriz.data_finalizacao).not.toBeNull()
    expect(depois.checklists[0].itens.map((i) => i.estado)).toEqual(['ABANDONADO'])
    expect(encerramentos(registroBeatriz.id_checklist)).toMatchObject([{ id_usuario: U.rafael }])
  })

  it('Supervisor de Departamento redistribui entre as equipes do departamento; Em revisão permanece Em revisão', async () => {
    como(U.carlos)
    const revisao = await demandas.redistribuirDemanda(idDemanda(7815), {
      idEquipe: idEquipe('Suporte Interno'),
      idUsuario: U.marina,
    })
    expect(revisao).toMatchObject({
      status: { codigo: 'em-revisao' },
      responsavel: { nome_completo: 'Marina Costa' },
      equipe: { nome: 'Suporte Interno' },
    })
    // Pendente passa a Em atendimento com o novo responsável.
    const pendente = await demandas.redistribuirDemanda(idDemanda(7818), {
      idEquipe: idEquipe(INFRA),
      idUsuario: U.camila,
    })
    expect(pendente).toMatchObject({
      status: { codigo: 'em-atendimento' },
      equipe: { nome: INFRA },
    })
  })

  it('respeita escopo, departamento, limite do Técnico e destino elegível', async () => {
    // Bruno supervisiona somente Infraestrutura & Redes.
    como(U.bruno)
    expect(
      await falha(
        demandas.redistribuirDemanda(idDemanda(7811), {
          idEquipe: idEquipe('Suporte Interno'),
          idUsuario: U.marina,
        }),
      ),
    ).toMatchObject({ status: 403 })
    expect(
      (
        await falha(
          demandas.redistribuirDemanda(idDemanda(7816), {
            idEquipe: idEquipe('Suporte Interno'),
            idUsuario: U.marina,
          }),
        )
      ).status,
    ).toBe(403)
    // Técnico no limite da Equipe (5): Camila fica com 5 e recusa a sexta.
    await demandas.redistribuirDemanda(idDemanda(7818), {
      idEquipe: idEquipe(INFRA),
      idUsuario: U.camila,
    })
    expect(
      await falha(
        demandas.redistribuirDemanda(idDemanda(7802), {
          idEquipe: idEquipe(INFRA),
          idUsuario: U.camila,
        }),
      ),
    ).toMatchObject({ status: 409, codigo: 'LIMITE_ATINGIDO' })
    // Supervisor como destino, sem limite.
    expect(
      await demandas.redistribuirDemanda(idDemanda(7802), {
        idEquipe: idEquipe(INFRA),
        idUsuario: U.bruno,
      }),
    ).toMatchObject({ responsavel: { nome_completo: 'Bruno Santos' } })
    // Mesmo responsável e Demanda aguardando validação.
    expect(
      (
        await falha(
          demandas.redistribuirDemanda(idDemanda(7802), {
            idEquipe: idEquipe(INFRA),
            idUsuario: U.bruno,
          }),
        )
      ).codigo,
    ).toBe('MESMO_RESPONSAVEL')
    expect(
      (
        await falha(
          demandas.redistribuirDemanda(idDemanda(7799), {
            idEquipe: idEquipe(INFRA),
            idUsuario: U.bruno,
          }),
        )
      ).codigo,
    ).toBe('STATUS_INVALIDO')

    // Supervisor de Departamento não redistribui para outro Departamento.
    como(U.carlos)
    expect(
      (
        await falha(
          demandas.redistribuirDemanda(idDemanda(7811), {
            idEquipe: idEquipe('ERP & Fiscal'),
            idUsuario: U.rafael,
          }),
        )
      ).status,
    ).toBe(403)
    // Atendente sem vínculo com a Equipe de destino.
    expect(
      (
        await falha(
          demandas.redistribuirDemanda(idDemanda(7811), {
            idEquipe: idEquipe('Suporte Estações de Trabalho'),
            idUsuario: U.paulo,
          }),
        )
      ).status,
    ).toBe(403)
    // Atendente Técnico não redistribui.
    como(U.camila)
    expect(
      (
        await falha(
          demandas.redistribuirDemanda(idDemanda(7811), {
            idEquipe: idEquipe(INFRA),
            idUsuario: U.bruno,
          }),
        )
      ).status,
    ).toBe(403)
  })

  it('envia para a fila de outra equipe do escopo, sem responsável e sem validar capacidade', async () => {
    const registro = registroAberto(7811, U.camila)
    como(U.carlos)
    const resultado = await demandas.enviarDemandaParaFila(idDemanda(7811), {
      idEquipe: idEquipe('Suporte Estações de Trabalho'),
    })
    expect(resultado).toMatchObject({
      status: { codigo: 'pendente-em-atendimento' },
      responsavel: null,
      equipe: { nome: 'Suporte Estações de Trabalho' },
    })
    expect(registro.data_finalizacao).not.toBeNull()
    expect(encerramentos(registro.id_checklist)).toHaveLength(1)
    const detalhe = await demandas.obterDemanda(idDemanda(7811))
    expect(detalhe.historico.at(-1)).toMatchObject({ evento: 'DEMANDA_ENVIADA_FILA' })
    expect(detalhe.atribuicoes.at(-1)).toMatchObject({
      usuario: null,
      equipe: { nome: 'Suporte Estações de Trabalho' },
    })

    // Nunca atendida: permanece com o status que tinha; nenhum status é atribuído.
    const historicoAntes = (await demandas.obterDemanda(idDemanda(7818))).historico.length
    const nova = await demandas.enviarDemandaParaFila(idDemanda(7818), {
      idEquipe: idEquipe('Suporte Interno'),
    })
    expect(nova).toMatchObject({
      status: { codigo: 'pendente' },
      responsavel: null,
      equipe: { nome: 'Suporte Interno' },
    })
    const historicoNova = (await demandas.obterDemanda(idDemanda(7818))).historico
    expect(historicoNova).toHaveLength(historicoAntes + 1)
    expect(historicoNova.at(-1)).toMatchObject({
      evento: 'DEMANDA_ENVIADA_FILA',
      status_anterior: null,
      status_novo: null,
    })

    // Para a própria Equipe, a operação é a retirada; fora do escopo, recusada.
    expect(
      (await falha(demandas.enviarDemandaParaFila(idDemanda(7814), { idEquipe: idEquipe(INFRA) })))
        .codigo,
    ).toBe('MESMA_EQUIPE')
    como(U.bruno)
    expect(
      (
        await falha(
          demandas.enviarDemandaParaFila(idDemanda(7814), {
            idEquipe: idEquipe('Suporte Interno'),
          }),
        )
      ).status,
    ).toBe(403)
  })

  it('Técnico responsável transfere para equipe técnica de outro departamento', async () => {
    como(U.camila)
    const antes = await demandas.obterDemanda(idDemanda(7814))
    const resultado = await demandas.transferirDemanda(idDemanda(7814), {
      idEquipe: idEquipe('ERP & Fiscal'),
    })
    expect(resultado).toMatchObject({
      status: { codigo: 'pendente-em-atendimento' },
      responsavel: null,
      equipe: { nome: 'ERP & Fiscal' },
      departamento: { nome: byId(db(), 'departamentos', 3).nome },
      sla_vencimento: antes.sla_vencimento,
    })
    expect(ativasDe(U.camila)).toBe(3)
    expect((await demandas.obterDemanda(idDemanda(7814))).historico.at(-1)).toMatchObject({
      evento: 'DEMANDA_TRANSFERIDA',
    })
    // Rafael, Supervisor da Equipe de destino, pode assumir.
    como(U.rafael)
    await demandas.assumirDemanda(idDemanda(7814))
  })

  it('transferência: bloqueia Central, a própria equipe, quem não é o responsável e o Supervisor', async () => {
    como(U.camila)
    expect(
      (await falha(demandas.transferirDemanda(idDemanda(7811), { idEquipe: idEquipe('Triagem') })))
        .status,
    ).toBe(403)
    expect(
      (await falha(demandas.transferirDemanda(idDemanda(7811), { idEquipe: idEquipe(INFRA) })))
        .codigo,
    ).toBe('MESMA_EQUIPE')
    expect(
      (
        await falha(
          demandas.transferirDemanda(idDemanda(7799), { idEquipe: idEquipe('Suporte Interno') }),
        )
      ).codigo,
    ).toBe('STATUS_INVALIDO')
    como(U.marina)
    expect(
      (
        await falha(
          demandas.transferirDemanda(idDemanda(7811), { idEquipe: idEquipe('Suporte Interno') }),
        )
      ).status,
    ).toBe(403)
    // Supervisor responsável usa as operações do próprio perfil (Q4).
    como(U.bruno)
    await demandas.assumirDemanda(idDemanda(7818))
    expect(
      (
        await falha(
          demandas.transferirDemanda(idDemanda(7818), { idEquipe: idEquipe('Suporte Interno') }),
        )
      ).status,
    ).toBe(403)
  })

  it('ciclo de revisão: o mesmo responsável cria um novo registro após a devolução (R3 e Q8)', async () => {
    como(U.camila)
    await demandas.enviarParaValidacao(idDemanda(7811))
    const finalizado = db().checklists.find((c) => c.id_demanda === idDemanda(7811))
    expect(finalizado.data_finalizacao).not.toBeNull()
    expect(encerramentos(finalizado.id_checklist)).toMatchObject([{ id_usuario: U.camila }])

    como(U.fernanda)
    await demandas.validarDemanda(idDemanda(7811), { decisao: 'devolver', parecer: 'Refazer.' })
    como(U.camila)
    expect((await demandas.obterDemanda(idDemanda(7811))).status.codigo).toBe('em-revisao')
    await demandas.adicionarServicoRealizado(idDemanda(7811), { id_servico_catalogo: 2 })
    const registros = (await demandas.obterDemanda(idDemanda(7811))).checklists
    expect(registros.map((r) => [r.usuario.nome_completo, r.atual])).toEqual([
      ['Camila Duarte', true],
      ['Camila Duarte', false],
    ])
  })

  it('vencimento e cancelamento pela Central finalizam o registro aberto', async () => {
    como(U.camila)
    await demandas.adicionarServicoRealizado(idDemanda(7814), { id_servico_catalogo: 2 })
    const cancelado = registroAberto(7814, U.camila)
    como(U.lucas)
    await demandas.cancelarDemanda(idDemanda(7814), 'Solicitante desistiu.')
    expect(cancelado.data_finalizacao).not.toBeNull()
    expect(encerramentos(cancelado.id_checklist)).toMatchObject([{ id_usuario: U.lucas }])

    // Vencimento automático: finaliza sem modal, sem autor.
    const registro = registroAberto(7811, U.camila)
    processarVencimentos(db(), '2027-02-01T13:00:00.000Z')
    expect(registro.data_finalizacao).toBe('2027-02-01T13:00:00.000Z')
    expect(encerramentos(registro.id_checklist)).toMatchObject([{ id_usuario: null }])
  })
})

describe('Mudança de função com Demandas ativas (RN §5.5; PA-4, R5, S2 e S3)', () => {
  const db = () => getDb()
  const ctx = () => ({
    db: db(),
    usuario: byId(db(), 'usuarios', U.helena),
    agora: AGORA.toISOString(),
  })
  const statusDe = async (numero) => (await demandas.obterDemanda(idDemanda(numero))).status.codigo

  it('Técnico que perde a capacidade de atender: todas as Demandas ficam sem responsável', async () => {
    como(U.camila)
    const antes = await demandas.obterDemanda(idDemanda(7811))
    const registro = db().checklists.find(
      (c) => c.id_demanda === idDemanda(7811) && c.data_finalizacao == null,
    )

    const desatribuidas = desatribuirPorMudancaDeFuncao(ctx(), U.camila, {
      funcao_anterior: 'tecnico',
      funcao_nova: 'triagem',
    })
    expect(desatribuidas.map((d) => d.numero_demanda).sort()).toEqual([7799, 7811, 7814, 7815])
    expect(
      db().demandas.filter(
        (d) =>
          d.id_usuario_responsavel === U.camila &&
          !byId(db(), 'statusDemanda', d.id_status_demanda).finalizador,
      ),
    ).toEqual([])

    // Aguardando validação permanece na validação, sem responsável.
    expect(await statusDe(7799)).toBe('aguardando-validacao')
    // As demais voltam à fila da Equipe de origem.
    for (const numero of [7811, 7814, 7815]) {
      const d = await demandas.obterDemanda(idDemanda(numero))
      expect(d).toMatchObject({
        status: { codigo: 'pendente-em-atendimento' },
        responsavel: null,
        equipe: { nome: 'Infraestrutura & Redes' },
      })
    }
    const depois = await demandas.obterDemanda(idDemanda(7811))
    expect(depois.sla_vencimento).toBe(antes.sla_vencimento)
    expect(depois.assentamentos).toEqual(antes.assentamentos)
    expect(depois.historico.at(-1)).toMatchObject({
      evento: 'DEMANDA_DESATRIBUIDA',
      id_usuario: U.helena,
      descricao: expect.stringContaining('Atendente Técnico → Atendente de Triagem'),
    })
    // Registro finalizado sem modal: ABANDONADO e Encerramento.
    expect(registro.data_finalizacao).not.toBeNull()
    expect(depois.checklists[0].itens.map((i) => i.estado).sort()).toEqual([
      'ABANDONADO',
      'CONCLUIDO',
    ])
    expect(
      eventosChecklist(db()).filter(
        (e) => e.id_checklist === registro.id_checklist && e.evento === 'ENCERRAMENTO',
      ),
    ).toHaveLength(1)
  })

  it('devolução pela Central leva a Demanda sem responsável à fila como Pendente em atendimento', async () => {
    desatribuirPorMudancaDeFuncao(ctx(), U.camila, {
      funcao_anterior: 'tecnico',
      funcao_nova: 'gerente',
    })
    como(U.fernanda)
    const devolvida = await demandas.validarDemanda(idDemanda(7799), {
      decisao: 'devolver',
      parecer: 'Certificado não instalado.',
    })
    expect(devolvida).toMatchObject({
      status: { codigo: 'pendente-em-atendimento' },
      responsavel: null,
      equipe: { nome: 'Infraestrutura & Redes' },
    })
    expect((await demandas.obterDemanda(idDemanda(7799))).historico.at(-1)).toMatchObject({
      evento: 'VALIDACAO_DEVOLVIDA',
      descricao: 'Certificado não instalado.',
    })
    // Outro atendente elegível assume.
    como(U.bruno)
    expect(await demandas.assumirDemanda(idDemanda(7799))).toMatchObject({
      status: { codigo: 'em-atendimento' },
    })
  })

  it('Supervisor: aplica somente quando a nova função retira a capacidade de atender', async () => {
    como(U.lucas)
    // Supervisor que passa a Técnico continua atendendo: nada é desatribuído.
    const antes = await demandas.obterDemanda(idDemanda(7804))
    expect(
      desatribuirPorMudancaDeFuncao(ctx(), U.rafael, {
        funcao_anterior: 'supervisor',
        funcao_nova: 'tecnico',
      }),
    ).toEqual([])
    const depois = await demandas.obterDemanda(idDemanda(7804))
    expect(depois).toMatchObject({
      responsavel: { nome_completo: 'Rafael Lima' },
      status: { codigo: antes.status.codigo },
      equipe: antes.equipe,
    })
    expect(depois.historico).toEqual(antes.historico)
    expect(depois.atribuicoes).toEqual(antes.atribuicoes)
    expect(
      desatribuirPorMudancaDeFuncao(ctx(), U.camila, {
        funcao_anterior: 'tecnico',
        funcao_nova: 'supervisor',
      }),
    ).toEqual([])
    expect(db().demandas.filter((d) => d.id_usuario_responsavel === U.rafael)).toHaveLength(1)
    expect(
      desatribuirPorMudancaDeFuncao(ctx(), U.lucas, {
        funcao_anterior: 'triagem',
        funcao_nova: 'gerente',
      }),
    ).toEqual([])

    // DM-7804, assumida por Rafael, aguarda validação: permanece nela, sem responsável.
    const desatribuidas = desatribuirPorMudancaDeFuncao(ctx(), U.rafael, {
      funcao_anterior: 'supervisor',
      funcao_nova: 'gerente',
    })
    expect(desatribuidas.map((d) => d.numero_demanda)).toEqual([7804])
    expect(await statusDe(7804)).toBe('aguardando-validacao')
    expect((await demandas.obterDemanda(idDemanda(7804))).responsavel).toBeNull()
  })
})

describe('SLA pela versão ativa na criação da Demanda (IS-7; M-27)', () => {
  const minutos = (n) => new Date(AGORA.getTime() + n * 60000)
  const noInstante = (n) => setClock(() => minutos(n))
  const versaoPorNumero = (numero) => getDb().versoesSla.find((v) => v.numero_versao === numero)
  // Requisição (tipo 5) + Alta (3): 4h úteis na versão 2 (vigente na carga simulada).
  const dadosNova = (titulo) => ({
    titulo,
    id_subcategoria: 3,
    id_tipo_servico: 5,
    id_prioridade: 3,
  })

  async function novaVersao() {
    como(U.helena)
    return configuracoes.atualizarConfiguracaoSla({
      prazos: [{ id_tipo_servico: 5, id_prioridade: 3, prazo_resolucao_horas: 8 }],
      calendario: { hora_inicio: '09:00', hora_fim: '17:00' },
    })
  }

  it('vincula a versão ativa na criação; a próxima Demanda usa a nova versão', async () => {
    como(U.lucas)
    const anterior = await tickets.criarDemanda(idTicket(2494), dadosNova('Antes da alteração'))
    expect(anterior).toMatchObject({ id_versao_sla: 2, sla_prazo_horas: 4 })
    expect(anterior.sla_vencimento).toBe(
      addBusinessHours(anterior.sla_inicio, 4, versaoPorNumero(2).calendario).toISOString(),
    )

    noInstante(10)
    expect((await novaVersao()).numero_versao).toBe(3)

    noInstante(20)
    como(U.lucas)
    const posterior = await tickets.criarDemanda(idTicket(2494), dadosNova('Depois da alteração'))
    const v3 = versaoPorNumero(3)
    expect(posterior).toMatchObject({ id_versao_sla: v3.id_versao_sla, sla_prazo_horas: 8 })
    expect(posterior.sla_vencimento).toBe(
      addBusinessHours(posterior.sla_inicio, 8, v3.calendario).toISOString(),
    )
    const detalhe = await demandas.obterDemanda(posterior.id_demanda)
    expect(detalhe.sla).toMatchObject({ numero_versao: 3, prazo_horas: 8 })
  })

  it('não altera retroativamente prazo, vencimento e cálculo das Demandas existentes', async () => {
    como(U.camila)
    const antes = await demandas.obterDemanda(idDemanda(7811))
    expect(antes.sla.numero_versao).toBe(2)

    await novaVersao()
    como(U.camila)
    const depois = await demandas.obterDemanda(idDemanda(7811))
    // Prazo, vencimento, calendário (consumo e situação) e alerta da versão 2.
    expect(depois.sla).toEqual(antes.sla)
    expect(depois).toMatchObject({
      id_versao_sla: antes.id_versao_sla,
      sla_prazo_horas: antes.sla_prazo_horas,
      sla_inicio: antes.sla_inicio,
      sla_vencimento: antes.sla_vencimento,
    })
    // Histórico e assentamentos preservados.
    expect(depois.historico).toEqual(antes.historico)
    expect(depois.assentamentos).toEqual(antes.assentamentos)

    // A versão 2 continua registrada com os parâmetros originais.
    expect(versaoPorNumero(2).calendario.hora_inicio).toBe('08:00')
    expect(getDb().configuracaoSla.calendario.hora_inicio).toBe('09:00')
  })

  it('Demanda sem vínculo registrado usa a versão ativa na data de criação', async () => {
    const dm = getDb().demandas.find((d) => d.numero_demanda === 7811)
    delete dm.id_versao_sla
    await novaVersao()
    como(U.camila)
    expect((await demandas.obterDemanda(idDemanda(7811))).sla.numero_versao).toBe(2)
  })

  it('vencimento e fila Vencida seguem a versão vinculada a cada Demanda', async () => {
    como(U.lucas)
    const anterior = await tickets.criarDemanda(idTicket(2494), dadosNova('Versão 2'))
    noInstante(10)
    await novaVersao()
    noInstante(20)
    como(U.lucas)
    const posterior = await tickets.criarDemanda(idTicket(2494), dadosNova('Versão 3'))
    expect(posterior.sla_vencimento > anterior.sla_vencimento).toBe(true)

    // Logo após o vencimento pela versão 2: só a Demanda anterior vence.
    const instante = new Date(new Date(anterior.sla_vencimento).getTime() + 60000).toISOString()
    processarVencimentos(getDb(), instante)
    const codigo = (id) =>
      byId(getDb(), 'statusDemanda', byId(getDb(), 'demandas', id).id_status_demanda).codigo
    expect(codigo(anterior.id_demanda)).toBe('vencida')
    expect(codigo(posterior.id_demanda)).toBe('pendente')

    // Entrada única, histórico preservado e SLA não reiniciado.
    const dm = byId(getDb(), 'demandas', anterior.id_demanda)
    expect(dm).toMatchObject({
      id_versao_sla: anterior.id_versao_sla,
      sla_vencimento: anterior.sla_vencimento,
    })
    expect(
      historicoFluxo(getDb())
        .filter((h) => h.id_demanda === anterior.id_demanda)
        .map((h) => h.evento),
    ).toEqual(['DEMANDA_ENCAMINHADA', 'DEMANDA_VENCIDA'])
    expect(processarVencimentos(getDb(), instante)).toBe(0)
  })
})

describe('Relatório de produtividade de Serviços realizados (Documento Mestre §12.7)', () => {
  const DEZEMBRO = { inicio: '2026-12-01T03:00:00.000Z', fim: '2027-01-01T03:00:00.000Z' }
  const db = () => getDb()
  const resumo = (linhas) =>
    linhas.map((l) => [l.demanda.codigo, l.profissional.nome_completo, l.servico.nome]).sort()
  const servico = (id) => byId(db(), 'servicosCatalogo', id)

  it('conta somente serviços concluídos de registros confirmados, com o crédito de quem marcou', async () => {
    como(U.helena)
    const linhas = await relatorios.listarServicosRealizados(DEZEMBRO)
    // DM-7811: registro de Camila ainda aberto, não conta. DM-7802: o serviço
    // desmarcado na retirada (ABANDONADO) não conta.
    expect(resumo(linhas)).toEqual([
      ['DM-7788', 'Camila Duarte', 'Atualização de drivers'],
      ['DM-7790', 'Marina Costa', 'Substituição de teclado ou mouse'],
      ['DM-7799', 'Camila Duarte', 'Atualização de drivers'],
      ['DM-7802', 'Camila Duarte', 'Substituição de cabo de rede'],
      ['DM-7804', 'Rafael Lima', 'Ajuste de permissões de pasta compartilhada'],
    ])
    // Grupos de serviços do Catálogo, não a classificação da Demanda.
    expect(linhas.find((l) => l.demanda.codigo === 'DM-7804').grupo.nome).toBe(
      'Acessos e permissões',
    )

    // Crédito de quem marcou, não de quem incluiu; autoria e datas preservadas.
    const item = db().itensChecklist.find(
      (i) =>
        i.id_item_checklist ===
        linhas.find((l) => l.demanda.codigo === 'DM-7788').id_item_checklist,
    )
    item.id_usuario_inclusao = U.bruno
    const depois = await relatorios.listarServicosRealizados(DEZEMBRO)
    expect(depois.find((l) => l.demanda.codigo === 'DM-7788')).toMatchObject({
      profissional: { nome_completo: 'Camila Duarte' },
      incluido_por: { nome_completo: 'Bruno Santos' },
      data_marcacao: item.data_marcacao,
      data_inclusao: item.data_inclusao,
    })
  })

  it('ignora serviços apenas adicionados, desmarcados ou excluídos antes da confirmação', async () => {
    como(U.camila)
    const id = idDemanda(7814)
    const incluir = (servicoId) =>
      demandas.adicionarServicoRealizado(id, { id_servico_catalogo: servicoId })
    const concluido = await incluir(1)
    await demandas.marcarServicoRealizado(concluido.id_item_checklist, true)
    const desmarcado = await incluir(2)
    await demandas.marcarServicoRealizado(desmarcado.id_item_checklist, true)
    await demandas.marcarServicoRealizado(desmarcado.id_item_checklist, false)
    const excluido = await incluir(4)
    await demandas.marcarServicoRealizado(excluido.id_item_checklist, true)
    await demandas.excluirServicoRealizado(excluido.id_item_checklist)
    await incluir(3) // apenas adicionado

    como(U.helena)
    const antes = await relatorios.listarServicosRealizados(DEZEMBRO)
    expect(antes.some((l) => l.demanda.codigo === 'DM-7814')).toBe(false)

    como(U.camila)
    await demandas.enviarParaValidacao(id)
    como(U.helena)
    const depois = await relatorios.listarServicosRealizados(DEZEMBRO)
    expect(depois.filter((l) => l.demanda.codigo === 'DM-7814').map((l) => l.servico.nome)).toEqual(
      ['Reinicialização de switch de acesso'],
    )
  })

  it('registros de responsáveis diferentes na mesma Demanda não duplicam a contagem', async () => {
    como(U.bruno)
    await demandas.retirarDemanda(idDemanda(7811))
    await demandas.assumirDemanda(idDemanda(7811))
    const item = await demandas.adicionarServicoRealizado(idDemanda(7811), {
      id_servico_catalogo: 3,
    })
    await demandas.marcarServicoRealizado(item.id_item_checklist, true)
    await demandas.enviarParaValidacao(idDemanda(7811))

    como(U.helena)
    const linhas = (await relatorios.listarServicosRealizados(DEZEMBRO)).filter(
      (l) => l.demanda.codigo === 'DM-7811',
    )
    expect(linhas.map((l) => [l.profissional.nome_completo, l.servico.nome]).sort()).toEqual([
      ['Bruno Santos', 'Reconfiguração de cliente VPN'],
      ['Camila Duarte', 'Reconfiguração de cliente VPN'],
    ])
    expect(new Set(linhas.map((l) => l.id_item_checklist)).size).toBe(2)
  })

  it('período pela data de conclusão: concluído em novembro e confirmado em dezembro conta em novembro', async () => {
    const NOVEMBRO = { inicio: '2026-11-01T03:00:00.000Z', fim: '2026-12-01T03:00:00.000Z' }
    const daDemanda = (linhas) => linhas.filter((l) => l.demanda.codigo === 'DM-7814')
    // Linha do tempo coerente: atribuição em 20/11, inclusão em 25/11 e conclusão em 28/11.
    getDb().atribuicoesDemanda.find(
      (at) => at.id_demanda === idDemanda(7814) && at.data_fim == null,
    ).data_atribuicao = '2026-11-20T15:00:00.000Z'
    como(U.camila)
    setClock(() => new Date('2026-11-25T15:00:00.000Z'))
    const item = await demandas.adicionarServicoRealizado(idDemanda(7814), {
      id_servico_catalogo: 1,
    })
    setClock(() => new Date('2026-11-28T15:00:00.000Z'))
    await demandas.marcarServicoRealizado(item.id_item_checklist, true)
    setClock(() => AGORA)

    // Antes da confirmação, não conta em nenhum período.
    como(U.helena)
    expect(daDemanda(await relatorios.listarServicosRealizados(NOVEMBRO))).toEqual([])

    // Confirmação em 04/12: passa a contar em novembro, não em dezembro.
    como(U.camila)
    await demandas.enviarParaValidacao(idDemanda(7814))
    como(U.helena)
    const novembro = daDemanda(await relatorios.listarServicosRealizados(NOVEMBRO))
    expect(novembro).toMatchObject([
      {
        servico: { nome: 'Reinicialização de switch de acesso' },
        profissional: { nome_completo: 'Camila Duarte' },
        data_inclusao: '2026-11-25T15:00:00.000Z',
        data_marcacao: '2026-11-28T15:00:00.000Z',
        data_confirmacao: AGORA.toISOString(),
      },
    ])
    expect(daDemanda(await relatorios.listarServicosRealizados(DEZEMBRO))).toEqual([])
    // A data de inclusão não é referência: um período só com a inclusão não traz o serviço.
    expect(
      daDemanda(
        await relatorios.listarServicosRealizados({
          inicio: '2026-11-25T03:00:00.000Z',
          fim: '2026-11-26T03:00:00.000Z',
        }),
      ),
    ).toEqual([])
  })

  it('aplica o período pela data de conclusão e o escopo do Supervisor', async () => {
    como(U.helena)
    // Hoje (04/12, em Brasília): DM-7799 e DM-7804.
    const hoje = await relatorios.listarServicosRealizados({
      inicio: '2026-12-04T03:00:00.000Z',
      fim: '2026-12-05T03:00:00.000Z',
    })
    expect(hoje.map((l) => l.demanda.codigo).sort()).toEqual(['DM-7799', 'DM-7804'])
    expect(
      await relatorios.listarServicosRealizados({
        inicio: '2026-11-01T03:00:00.000Z',
        fim: '2026-12-01T03:00:00.000Z',
      }),
    ).toEqual([])
    expect(
      (
        await falha(
          relatorios.listarServicosRealizados({ inicio: DEZEMBRO.fim, fim: DEZEMBRO.inicio }),
        )
      ).status,
    ).toBe(422)

    // Supervisor de Equipe: somente Infraestrutura & Redes.
    como(U.bruno)
    const escopo = await relatorios.listarServicosRealizados(DEZEMBRO)
    expect(new Set(escopo.map((l) => l.equipe.nome))).toEqual(new Set(['Infraestrutura & Redes']))
    expect(escopo).toHaveLength(3)
    // Atendentes não consultam relatórios.
    como(U.camila)
    expect((await falha(relatorios.listarServicosRealizados(DEZEMBRO))).status).toBe(403)
  })

  it('reflete reclassificação e unificação; inativos permanecem', async () => {
    como(U.helena)
    const antes = await relatorios.listarServicosRealizados(DEZEMBRO)
    const marina = antes.find((l) => l.demanda.codigo === 'DM-7790')

    // Reclassificação: Atualização de drivers passa a Redes e conectividade.
    servico(7).id_grupo_servico = 1
    // Unificação (dados fixos): Substituição de teclado ou mouse → Atualização de drivers.
    db().unificacoesServicos.push({ id_servico_unificado: 6, id_servico_principal: 7 })
    // Inativação do serviço principal e de um Grupo.
    servico(7).ativo = false
    byId(db(), 'gruposServicos', 1).ativo = false

    const depois = await relatorios.listarServicosRealizados(DEZEMBRO)
    expect(depois).toHaveLength(antes.length)
    expect(depois.find((l) => l.demanda.codigo === 'DM-7790')).toMatchObject({
      servico: { nome: 'Atualização de drivers', ativo: false },
      servico_registrado: 'Substituição de teclado ou mouse',
      grupo: { nome: 'Redes e conectividade', ativo: false },
      profissional: { nome_completo: 'Marina Costa' },
      data_marcacao: marina.data_marcacao,
      data_confirmacao: marina.data_confirmacao,
    })
    expect(
      depois.filter((l) => l.servico.nome === 'Atualização de drivers').map((l) => l.grupo.nome),
    ).toEqual(['Redes e conectividade', 'Redes e conectividade', 'Redes e conectividade'])
  })

  it('unificações fixas não duplicam nem perdem itens, inclusive encadeadas ou em ciclo', async () => {
    como(U.helena)
    const antes = await relatorios.listarServicosRealizados(DEZEMBRO)
    // Encadeada: 6 → 2 → 7; ciclo 10 ↔ 9 resolve uma única vez.
    db().unificacoesServicos.push(
      { id_servico_unificado: 6, id_servico_principal: 2 },
      { id_servico_unificado: 2, id_servico_principal: 7 },
      { id_servico_unificado: 10, id_servico_principal: 9 },
      { id_servico_unificado: 9, id_servico_principal: 10 },
    )
    const depois = await relatorios.listarServicosRealizados(DEZEMBRO)
    expect(depois.map((l) => l.id_item_checklist)).toEqual(antes.map((l) => l.id_item_checklist))
    expect(depois.map((l) => l.servico.nome).sort()).toEqual([
      'Atualização de drivers',
      'Atualização de drivers',
      'Atualização de drivers',
      'Atualização de drivers',
      'Concessão de perfil de acesso no ERP',
    ])
    // A busca do Catálogo e o Checklist não são afetados.
    const busca = await catalogo.buscarServicosCatalogo('teclado')
    expect(busca.map((s) => s.nome)).toEqual(['Substituição de teclado ou mouse'])
    como(U.marina)
    const detalhe = await demandas.obterDemanda(idDemanda(7790))
    expect(detalhe.checklists[0].itens[0].servico.nome).toBe('Substituição de teclado ou mouse')
  })
})

describe('Encerramento do Ticket com Demandas (PA-1.5 e PA-3.7, 14/12/2026)', () => {
  const statusDemanda = (codigo) =>
    getDb().statusDemanda.find((s) => s.codigo === codigo).id_status_demanda
  const bloqueado = async (numero, dados = {}) =>
    (await falha(tickets.encerrarTicket(idTicket(numero), dados))).codigo

  it('1. todas as Demandas validadas: permite encerrar', async () => {
    como(U.lucas)
    await demandas.validarDemanda(idDemanda(7804), { decisao: 'aprovar' })
    getDb().demandas.find((d) => d.numero_demanda === 7811).id_status_demanda =
      statusDemanda('encerrada')
    const encerrado = await tickets.encerrarTicket(idTicket(2483), {})
    expect(encerrado.status.codigo).toBe('encerrado')
  })

  it('2. validadas e canceladas, sem outras em andamento: permite encerrar', async () => {
    como(U.lucas)
    await demandas.validarDemanda(idDemanda(7804), { decisao: 'aprovar' })
    await demandas.cancelarDemanda(idDemanda(7811), 'Atendido por outro canal.')
    const encerrado = await tickets.encerrarTicket(idTicket(2483), {})
    expect(encerrado.status.codigo).toBe('encerrado')
    // A cancelada continua cancelada; nunca é apresentada como validada.
    expect((await demandas.obterDemanda(idDemanda(7811))).status.codigo).toBe('cancelado')
  })

  it('3. todas as Demandas canceladas: permite encerrar (PA-1.5)', async () => {
    como(U.lucas)
    // Fluxo real: cancelar a única Demanda não cancela o Ticket; ele fica Em validação.
    await demandas.cancelarDemanda(idDemanda(7797), 'Solicitante não precisa mais.')
    expect((await tickets.obterTicket(idTicket(2476))).status.codigo).toBe('em-validacao')
    const encerrado = await tickets.encerrarTicket(idTicket(2476), {})
    expect(encerrado.status.codigo).toBe('encerrado')
    // Regra do domínio isolada: várias Demandas, todas canceladas.
    for (const numero of [7804, 7811]) {
      getDb().demandas.find((d) => d.numero_demanda === numero).id_status_demanda =
        statusDemanda('cancelado')
    }
    expect((await tickets.encerrarTicket(idTicket(2483), {})).status.codigo).toBe('encerrado')
  })

  it('4. pelo menos uma Demanda em andamento: bloqueia', async () => {
    como(U.lucas)
    await demandas.validarDemanda(idDemanda(7804), { decisao: 'aprovar' })
    expect((await demandas.obterDemanda(idDemanda(7811))).status.codigo).toBe('em-atendimento')
    expect(await bloqueado(2483)).toBe('ENCERRAMENTO_BLOQUEADO')
  })

  it('5. pelo menos uma aguardando validação ou em revisão: bloqueia', async () => {
    como(U.lucas)
    await demandas.cancelarDemanda(idDemanda(7811), 'Atendido por outro canal.')
    expect((await demandas.obterDemanda(idDemanda(7804))).status.codigo).toBe(
      'aguardando-validacao',
    )
    expect(await bloqueado(2483)).toBe('ENCERRAMENTO_BLOQUEADO')
    await demandas.validarDemanda(idDemanda(7804), { decisao: 'devolver', parecer: 'Revisar.' })
    expect((await demandas.obterDemanda(idDemanda(7804))).status.codigo).toBe('em-revisao')
    expect(await bloqueado(2483)).toBe('ENCERRAMENTO_BLOQUEADO')
  })

  it('6. sem Demandas e com justificativa válida: permite encerrar', async () => {
    como(U.lucas)
    const encerrado = await tickets.encerrarTicket(idTicket(2494), {
      justificativa: 'Solicitação resolvida durante a análise.',
    })
    expect(encerrado.status.codigo).toBe('encerrado')
  })

  it('7. sem Demandas e justificativa vazia ou só com espaços: bloqueia', async () => {
    como(U.lucas)
    for (const justificativa of [undefined, '', '   ']) {
      const erro = await falha(tickets.encerrarTicket(idTicket(2494), { justificativa }))
      expect(erro.status).toBe(422)
    }
    expect((await tickets.obterTicket(idTicket(2494))).status.codigo).not.toBe('encerrado')
  })

  it('8. Demanda Vencida bloqueia o encerramento até ser validada ou cancelada', async () => {
    como(U.lucas)
    expect((await tickets.obterTicket(idTicket(2476))).status.codigo).toBe('em-validacao')
    expect(await bloqueado(2476)).toBe('ENCERRAMENTO_BLOQUEADO')
    // TK-2483: Validada + Vencida também bloqueia.
    await demandas.validarDemanda(idDemanda(7804), { decisao: 'aprovar' })
    getDb().demandas.find((d) => d.numero_demanda === 7811).id_status_demanda =
      statusDemanda('vencida')
    expect(await bloqueado(2483)).toBe('ENCERRAMENTO_BLOQUEADO')
  })

  it('9. idempotente: encerrar de novo não gera novo registro; cancelado não é encerrado', async () => {
    como(U.lucas)
    await tickets.encerrarTicket(idTicket(2494), { justificativa: 'Resolvido na análise.' })
    const antes = (await tickets.obterTicket(idTicket(2494))).historico.length
    const outra = await tickets.encerrarTicket(idTicket(2494), {
      justificativa: 'De novo.',
      mensagem_final: 'Não deve ser registrada.',
    })
    expect(outra.status.codigo).toBe('encerrado')
    const depois = await tickets.obterTicket(idTicket(2494))
    expect(depois.historico).toHaveLength(antes)
    expect(depois.mensagens.filter((m) => m.direcao === 'SAIDA')).toHaveLength(0)
    expect(await bloqueado(2459, { justificativa: 'x' })).toBe('TICKET_FINALIZADO')
  })
})

describe('Criação de Demanda: Triagem e Gerente em contingência (13/12/2026)', () => {
  const dados = {
    titulo: 'Conceder perfil fiscal à equipe contábil',
    id_subcategoria: 9,
    id_tipo_servico: 18,
    id_prioridade: 3,
  }

  it('Atendente de Triagem cria Demanda', async () => {
    como(U.lucas)
    const demanda = await tickets.criarDemanda(idTicket(2494), dados)
    expect(demanda.status.codigo).toBe('pendente')
  })

  it('Gerente cria Demanda em contingência, com autoria registrada', async () => {
    como(U.helena)
    const demanda = await tickets.criarDemanda(idTicket(2494), dados)
    expect(demanda).toMatchObject({
      status: { codigo: 'pendente' },
      equipe: { nome: 'ERP & Fiscal' },
    })
    const ticket = await tickets.obterTicket(idTicket(2494))
    const evento = ticket.historico.find((h) => h.evento === 'DEMANDA_CRIADA')
    expect(evento.usuario?.id_usuario ?? evento.id_usuario).toBe(U.helena)
  })

  it('outros perfis não criam Demanda; o Gerente não recebe outras operações da Triagem', async () => {
    for (const usuario of [U.renata, U.bruno, U.camila, U.beatriz, U.carlos]) {
      como(usuario)
      expect((await falha(tickets.criarDemanda(idTicket(2494), dados))).status).toBe(403)
    }
    expect(getDb().demandas.filter((d) => d.id_ticket === idTicket(2494))).toHaveLength(0)
    como(U.helena)
    expect((await falha(tickets.assumirTicket(idTicket(2494)))).status).toBe(403)
    expect((await falha(tickets.registrarAssentamentoTicket(idTicket(2494), 'x'))).status).toBe(403)
  })
})

describe('Gatilhos do Ticket — Bloco 2 do Ciclo 5 (PA-3.3, PA-3.4, PA-3.7 e PA-3.8)', () => {
  const dados = {
    titulo: 'Conceder perfil fiscal à equipe contábil',
    id_subcategoria: 9,
    id_tipo_servico: 18,
    id_prioridade: 3,
  }
  const semEncaminhar = { ...dados, encaminhar: false }
  const ticketDe = async (numero) => tickets.obterTicket(idTicket(numero))
  const transicoes = (ticket) =>
    ticket.historico
      .filter((h) => h.evento === 'STATUS_TICKET_ATUALIZADO')
      .map((h) => [h.status_anterior, h.status_novo])

  it('PA-3.3: a 1ª Demanda não encaminhada leva Em triagem → Demandas geradas, uma única vez', async () => {
    como(U.lucas)
    const antes = await ticketDe(2494)
    expect(antes.status.codigo).toBe('em-triagem')

    const primeira = await tickets.criarDemanda(idTicket(2494), semEncaminhar)
    expect(primeira).toMatchObject({ encaminhada: false, status: { codigo: 'pendente' } })
    await tickets.criarDemanda(idTicket(2494), { ...semEncaminhar, titulo: 'Segunda necessidade' })

    const depois = await ticketDe(2494)
    expect(depois.status.codigo).toBe('demandas-geradas')
    expect(transicoes(depois).slice(transicoes(antes).length)).toEqual([
      ['em-triagem', 'demandas-geradas'],
    ])
    // Não entra na fila da Equipe: nenhuma atribuição aberta.
    expect(
      getDb().atribuicoesDemanda.filter((a) => a.id_demanda === primeira.id_demanda),
    ).toHaveLength(0)
  })

  it('Demanda não encaminhada fica fora das filas e das operações da Equipe', async () => {
    como(U.lucas)
    const demanda = await tickets.criarDemanda(idTicket(2494), semEncaminhar)
    const codigos = (lista) => lista.map((d) => d.codigo)
    expect(codigos(await demandas.listarDemandas({}))).not.toContain(demanda.codigo)
    expect(
      codigos(await demandas.listarDemandas({ equipe: demanda.equipe.id_equipe })),
    ).not.toContain(demanda.codigo)
    // Na consulta pelo Ticket ela aparece.
    expect(codigos(await demandas.listarDemandas({ ticket: idTicket(2494) }))).toEqual([
      demanda.codigo,
    ])
    como(U.paulo)
    expect((await falha(demandas.assumirDemanda(demanda.id_demanda))).codigo).toBe(
      'DEMANDA_NAO_ENCAMINHADA',
    )
    // O SLA não leva Demanda não encaminhada à fila Vencida.
    processarVencimentos(getDb(), '2027-12-31T12:00:00.000Z')
    expect((await demandas.obterDemanda(demanda.id_demanda)).status.codigo).toBe('pendente')
  })

  it('PA-3.4: Distribuído somente quando todas as Demandas forem encaminhadas', async () => {
    como(U.lucas)
    const a = await tickets.criarDemanda(idTicket(2494), semEncaminhar)
    const b = await tickets.criarDemanda(idTicket(2494), { ...semEncaminhar, titulo: 'Outra' })

    const encaminhada = await demandas.encaminharDemandaParaEquipe(a.id_demanda)
    expect(encaminhada).toMatchObject({ encaminhada: true, status: { codigo: 'pendente' } })
    expect((await ticketDe(2494)).status.codigo).toBe('demandas-geradas')

    await demandas.encaminharDemandaParaEquipe(b.id_demanda)
    const ticket = await ticketDe(2494)
    expect(ticket.status.codigo).toBe('distribuido')
    expect(transicoes(ticket).slice(-2)).toEqual([
      ['em-triagem', 'demandas-geradas'],
      ['demandas-geradas', 'distribuido'],
    ])
    // Entrou na fila da Equipe e pode ser assumida.
    const detalhe = await demandas.obterDemanda(a.id_demanda)
    expect(detalhe.historico.at(-1)).toMatchObject({ evento: 'DEMANDA_ENCAMINHADA' })
    expect(
      (await demandas.listarDemandas({ equipe: a.equipe.id_equipe })).map((d) => d.codigo),
    ).toContain(a.codigo)
    // Encaminhar de novo é recusado.
    expect((await falha(demandas.encaminharDemandaParaEquipe(a.id_demanda))).codigo).toBe(
      'DEMANDA_JA_ENCAMINHADA',
    )
  })

  it('encaminhar imediatamente continua disponível e distribui o Ticket', async () => {
    como(U.lucas)
    const demanda = await tickets.criarDemanda(idTicket(2494), dados)
    expect(demanda.encaminhada).toBe(true)
    const ticket = await ticketDe(2494)
    expect(ticket.status.codigo).toBe('distribuido')
    expect(transicoes(ticket).at(-1)).toEqual(['em-triagem', 'distribuido'])
  })

  it('encaminhamento: Triagem e Gerente; demais funções recebem 403', async () => {
    como(U.lucas)
    const demanda = await tickets.criarDemanda(idTicket(2494), semEncaminhar)
    for (const usuario of [U.camila, U.bruno, U.renata]) {
      como(usuario)
      expect((await falha(demandas.encaminharDemandaParaEquipe(demanda.id_demanda))).status).toBe(
        403,
      )
    }
    como(U.helena)
    expect((await demandas.encaminharDemandaParaEquipe(demanda.id_demanda)).encaminhada).toBe(true)
  })

  it('PA-3.5: Demanda Em atendimento leva o Ticket a Em andamento, inclusive com outra não encaminhada', async () => {
    como(U.lucas)
    await tickets.criarDemanda(idTicket(2493), semEncaminhar)
    expect((await ticketDe(2493)).status.codigo).toBe('demandas-geradas')
    como(U.camila)
    await demandas.assumirDemanda(idDemanda(7818))
    como(U.lucas)
    expect((await ticketDe(2493)).status.codigo).toBe('em-andamento')
  })

  it('PA-3.8: cancela Ticket sem Demandas encaminhadas e cancela em cascata as não encaminhadas', async () => {
    como(U.lucas)
    const a = await tickets.criarDemanda(idTicket(2494), semEncaminhar)
    const b = await tickets.criarDemanda(idTicket(2494), { ...semEncaminhar, titulo: 'Outra' })
    expect((await falha(tickets.cancelarTicket(idTicket(2494), '  '))).status).toBe(422)
    // A recusa não cancela nada.
    expect((await demandas.obterDemanda(a.id_demanda)).status.codigo).toBe('pendente')

    const cancelado = await tickets.cancelarTicket(idTicket(2494), 'Solicitação duplicada.')
    expect(cancelado.status.codigo).toBe('cancelado')
    for (const demanda of [a, b]) {
      const detalhe = await demandas.obterDemanda(demanda.id_demanda)
      expect(detalhe.status.codigo).toBe('cancelado')
      expect(detalhe.data_encerramento).toBeTruthy()
      expect(detalhe.historico.at(-1)).toMatchObject({
        evento: 'CANCELAMENTO_EM_CASCATA',
        status_anterior: 'pendente',
        status_novo: 'cancelado',
      })
      expect(detalhe.historico.at(-1).descricao).toContain('Solicitação duplicada.')
    }
    // Nenhum registro excluído: as Demandas e o histórico de criação permanecem.
    expect(getDb().demandas.filter((d) => d.id_ticket === idTicket(2494))).toHaveLength(2)
    const ticket = await ticketDe(2494)
    expect(ticket.historico.at(-1)).toMatchObject({
      evento: 'TICKET_CANCELADO',
      status_anterior: 'demandas-geradas',
      status_novo: 'cancelado',
    })
  })

  it('PA-3.8: bloqueia o cancelamento se ao menos uma Demanda já foi encaminhada', async () => {
    como(U.lucas)
    const a = await tickets.criarDemanda(idTicket(2494), semEncaminhar)
    await tickets.criarDemanda(idTicket(2494), dados)
    expect((await falha(tickets.cancelarTicket(idTicket(2494), 'Engano'))).codigo).toBe(
      'CANCELAMENTO_BLOQUEADO',
    )
    expect((await demandas.obterDemanda(a.id_demanda)).status.codigo).toBe('pendente')
    expect((await ticketDe(2494)).status.codigo).not.toBe('cancelado')
  })

  it('Gerente encerra e cancela sob as mesmas regras; outras funções recebem 403', async () => {
    for (const usuario of [U.bruno, U.camila, U.renata]) {
      como(usuario)
      expect((await falha(tickets.cancelarTicket(idTicket(2495), 'x'))).status).toBe(403)
      expect(
        (await falha(tickets.encerrarTicket(idTicket(2494), { justificativa: 'x' }))).status,
      ).toBe(403)
    }
    como(U.helena)
    expect((await falha(tickets.cancelarTicket(idTicket(2495), ''))).status).toBe(422)
    expect((await falha(tickets.cancelarTicket(idTicket(2493), 'x'))).codigo).toBe(
      'CANCELAMENTO_BLOQUEADO',
    )
    expect((await falha(tickets.encerrarTicket(idTicket(2483), {}))).codigo).toBe(
      'ENCERRAMENTO_BLOQUEADO',
    )
    expect(
      (await tickets.cancelarTicket(idTicket(2495), 'Mensagem duplicada.')).status.codigo,
    ).toBe('cancelado')
    const encerrado = await tickets.encerrarTicket(idTicket(2494), {
      justificativa: 'Resolvido durante a análise.',
    })
    expect(encerrado.status.codigo).toBe('encerrado')
    expect((await ticketDe(2494)).historico.at(-1)).toMatchObject({
      evento: 'TICKET_ENCERRADO',
      autor: { nome_completo: 'Helena Oliveira' },
    })
  })

  it('nenhuma operação sobre as Demandas leva o Ticket a Encerrado ou Cancelado', async () => {
    como(U.lucas)
    await demandas.cancelarDemanda(idDemanda(7818), 'Não será mais atendida.')
    expect((await ticketDe(2493)).status.codigo).toBe('em-validacao')
    await demandas.validarDemanda(idDemanda(7799), { decisao: 'aprovar' })
    expect((await ticketDe(2478)).status.codigo).toBe('em-validacao')
  })
})
