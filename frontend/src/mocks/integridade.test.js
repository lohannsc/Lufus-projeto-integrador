import { beforeAll, describe, expect, it } from 'vitest'
import { addBusinessHours } from '@/lib/sla'
import { AGORA } from '@/test/fixtures'
import {
  byId,
  demandasAtivasDo,
  equipesDoAtendente,
  funcaoDo,
  ID_KEYS,
  supervisiona,
} from './domain/base'
import { createSeed } from './seed'
import { historicoFluxo } from '@/mocks/domain/auditoria'

let db
beforeAll(() => {
  db = createSeed(AGORA)
})

const statusDe = (d) => byId(db, 'statusDemanda', d.id_status_demanda).codigo
const statusTicketDe = (t) => byId(db, 'statusTicket', t.id_status_ticket)?.codigo ?? null
const demandasDoTicket = (t) => db.demandas.filter((d) => d.id_ticket === t.id_ticket)

describe('integridade dos dados simulados', () => {
  it('cada coleção tem identificadores únicos', () => {
    for (const [colecao, key] of Object.entries(ID_KEYS)) {
      const ids = db[colecao].map((item) => item[key])
      expect(ids.every(Number.isInteger), colecao).toBe(true)
      expect(new Set(ids).size, colecao).toBe(ids.length)
    }
  })

  it('usa os status oficiais do Ticket (Documento Mestre §7.2) e da Demanda', () => {
    expect(db.statusTicket.map((s) => s.nome)).toEqual([
      'Na fila',
      'Em triagem',
      'Demandas geradas',
      'Distribuído',
      'Em andamento',
      'Em validação',
      'Encerrado',
      'Cancelado',
    ])
    expect(db.statusTicket.filter((s) => s.finalizador).map((s) => s.codigo)).toEqual([
      'encerrado',
      'cancelado',
    ])
    expect(db.statusDemanda.map((s) => s.nome)).toEqual([
      'Pendente',
      'Em atendimento',
      'Aguardando validação',
      'Em revisão',
      'Pendente em atendimento',
      'Encerrada',
      'Cancelado',
      'Vencida',
    ])
    expect(db.prioridades.map((p) => p.nome)).toEqual(['Baixa', 'Média', 'Alta', 'Crítica'])
  })

  it('mantém a estrutura padrão protegida (RN §9)', () => {
    const central = db.departamentos.find((d) => d.padrao)
    expect(central.nome).toBe('Central de Triagem')
    expect(
      db.equipes.filter((e) => e.id_departamento === central.id_departamento).map((e) => e.nome),
    ).toEqual(['Triagem', 'Validação', 'Vencimento'])
    expect(db.equipes.filter((e) => e.padrao).every((e) => e.id_departamento === 1)).toBe(true)
  })

  it('gera identificadores nomeSobrenomeNNN com numeração global e única (RN §8.3)', () => {
    const numeros = db.usuarios.map((u) => {
      expect(u.username).toMatch(/^[a-z]+[A-Z][a-zA-Z]*\d{3}$/)
      return Number(u.username.slice(-3))
    })
    expect(new Set(numeros).size).toBe(numeros.length)
  })

  it('tem configuração de SLA para toda combinação Tipo de Serviço + Prioridade (RN §6)', () => {
    for (const tipo of db.tiposServico) {
      for (const prioridade of db.prioridades) {
        const prazo = db.configuracaoSla.prazos.filter(
          (p) =>
            p.id_tipo_servico === tipo.id_tipo_servico &&
            p.id_prioridade === prioridade.id_prioridade,
        )
        expect(prazo).toHaveLength(1)
        expect(prazo[0].prazo_resolucao_horas).toBeGreaterThan(0)
      }
    }
    expect(db.configuracaoSla.alerta_percentual).toBe(80)
    expect(db.versoesSla.filter((v) => v.data_fim == null)).toHaveLength(1)
  })
})

describe('relacionamentos', () => {
  it('Responsável pelo Ticket corresponde à atribuição vigente do histórico (DM §7.5)', () => {
    for (const ticket of db.tickets) {
      const doTicket = db.atribuicoesTicket.filter((a) => a.id_ticket === ticket.id_ticket)
      const vigentes = doTicket.filter((a) => a.data_fim == null)
      expect(vigentes.length, `TK-${ticket.numero_ticket}`).toBeLessThanOrEqual(1)
      expect(vigentes[0]?.id_usuario ?? null).toBe(ticket.id_usuario_responsavel_triagem)
    }
  })

  it('Catálogo de serviços: Grupos existentes e independência da classificação (DM §12.7)', () => {
    for (const servico of db.servicosCatalogo) {
      if (servico.id_grupo_servico != null) {
        expect(byId(db, 'gruposServicos', servico.id_grupo_servico), servico.nome).not.toBeNull()
      }
      for (const campo of ['id_categoria', 'id_subcategoria', 'id_tipo_servico', 'id_servico']) {
        expect(servico, servico.nome).not.toHaveProperty(campo)
      }
    }
    for (const grupo of db.gruposServicos) {
      expect(grupo).not.toHaveProperty('id_categoria')
    }
  })

  it('estrutura: Operação → Departamento → Equipe', () => {
    for (const departamento of db.departamentos) {
      expect(departamento.id_operacao).toBe(db.operacao.id_operacao)
      expect(db.equipes.some((e) => e.id_departamento === departamento.id_departamento)).toBe(true)
    }
    for (const equipe of db.equipes) {
      expect(byId(db, 'departamentos', equipe.id_departamento)).not.toBeNull()
    }
  })

  it('catálogo: Subcategoria vinculada a uma Equipe do Departamento da Categoria', () => {
    for (const sub of db.subcategorias) {
      const categoria = byId(db, 'categorias', sub.id_categoria)
      const equipe = byId(db, 'equipes', sub.id_equipe)
      expect(equipe.id_departamento).toBe(categoria.id_departamento)
    }
    for (const tipo of db.tiposServico) {
      expect(byId(db, 'subcategorias', tipo.id_subcategoria)).not.toBeNull()
    }
    for (const servico of db.servicos) {
      expect(byId(db, 'tiposServico', servico.id_tipo_servico)).not.toBeNull()
    }
  })

  it('usuários: perfil obrigatório, no máximo uma função e vínculos válidos', () => {
    for (const usuario of db.usuarios) {
      expect(usuario.ids_perfil_acesso.length).toBeGreaterThan(0)
      usuario.ids_perfil_acesso.forEach((id) => expect(byId(db, 'perfisAcesso', id)).not.toBeNull())
      expect(Array.isArray(usuario.id_funcao_operacional)).toBe(false)

      const funcao = funcaoDo(db, usuario)
      if (funcao === 'tecnico' || funcao === 'triagem') {
        expect(equipesDoAtendente(db, usuario.id_usuario).length).toBeGreaterThan(0)
      }
      if (!usuario.ativo) {
        expect(equipesDoAtendente(db, usuario.id_usuario)).toEqual([])
        expect(demandasAtivasDo(db, usuario.id_usuario)).toEqual([])
      }
    }
    for (const vinculo of [
      ...db.equipeAtendentes,
      ...db.equipeSupervisores,
      ...db.departamentoSupervisores,
    ]) {
      expect(byId(db, 'usuarios', vinculo.id_usuario)).not.toBeNull()
    }
    // A Central usa Atendentes de Triagem; as demais equipes, Atendentes Técnicos.
    for (const vinculo of db.equipeAtendentes.filter((v) => v.data_fim_vinculo == null)) {
      const funcao = funcaoDo(db, byId(db, 'usuarios', vinculo.id_usuario))
      const central = byId(db, 'equipes', vinculo.id_equipe).id_departamento === 1
      expect(funcao).toBe(central ? 'triagem' : 'tecnico')
    }
  })

  it('Demanda: classificação coerente e destino derivado da Subcategoria', () => {
    for (const d of db.demandas) {
      const sub = byId(db, 'subcategorias', d.id_subcategoria)
      expect(sub.id_categoria).toBe(d.id_categoria)
      expect(byId(db, 'categorias', d.id_categoria).id_departamento).toBe(d.id_departamento)
      expect(byId(db, 'tiposServico', d.id_tipo_servico).id_subcategoria).toBe(d.id_subcategoria)
      if (d.id_servico) {
        expect(byId(db, 'servicos', d.id_servico).id_tipo_servico).toBe(d.id_tipo_servico)
      }
      expect(byId(db, 'equipes', d.id_equipe).id_departamento).toBe(d.id_departamento)
      expect(byId(db, 'tickets', d.id_ticket)).not.toBeNull()
    }
  })

  it('Demanda: responsável compatível com o status e com a Equipe', () => {
    for (const d of db.demandas) {
      const status = statusDe(d)
      if (['pendente', 'pendente-em-atendimento'].includes(status)) {
        expect(d.id_usuario_responsavel, d.numero_demanda).toBeNull()
      }
      if (['em-atendimento', 'aguardando-validacao', 'em-revisao'].includes(status)) {
        const usuario = byId(db, 'usuarios', d.id_usuario_responsavel)
        const daEquipe = equipesDoAtendente(db, usuario.id_usuario).includes(d.id_equipe)
        expect(daEquipe || supervisiona(db, usuario, d.id_equipe), d.numero_demanda).toBe(true)
      }
      expect(status === 'encerrada').toBe(d.data_encerramento != null)
    }
  })

  it('Demanda: uma única atribuição vigente, igual ao destino atual e sem sobreposição', () => {
    for (const d of db.demandas) {
      const atribuicoes = db.atribuicoesDemanda
        .filter((a) => a.id_demanda === d.id_demanda)
        .sort((a, b) => a.data_atribuicao.localeCompare(b.data_atribuicao))
      const vigentes = atribuicoes.filter((a) => a.data_fim == null)
      expect(vigentes).toHaveLength(1)
      expect(vigentes[0]).toMatchObject({
        id_equipe: d.id_equipe,
        id_departamento: d.id_departamento,
        id_usuario: d.id_usuario_responsavel,
      })
      atribuicoes
        .slice(1)
        .forEach((a, i) => expect(atribuicoes[i].data_fim).toBe(a.data_atribuicao))
    }
  })

  it('Demanda: o Histórico do Fluxo registra cada alteração de status (RN §4.2)', () => {
    for (const d of db.demandas) {
      const mudancas = historicoFluxo(db)
        .filter((h) => h.id_demanda === d.id_demanda && h.status_novo)
        .sort((a, b) => a.data_hora.localeCompare(b.data_hora))
      expect(mudancas[0].status_anterior).toBeNull()
      mudancas.slice(1).forEach((h, i) => expect(h.status_anterior).toBe(mudancas[i].status_novo))
      expect(mudancas.at(-1).status_novo).toBe(statusDe(d))
    }
  })

  it('Demanda: SLA calculado pela combinação Tipo de Serviço + Prioridade em horas úteis', () => {
    for (const d of db.demandas) {
      const prazo = db.configuracaoSla.prazos.find(
        (p) => p.id_tipo_servico === d.id_tipo_servico && p.id_prioridade === d.id_prioridade,
      )
      expect(d.sla_prazo_horas).toBe(prazo.prazo_resolucao_horas)
      expect(d.sla_vencimento).toBe(
        addBusinessHours(
          d.sla_inicio,
          d.sla_prazo_horas,
          db.configuracaoSla.calendario,
        ).toISOString(),
      )
    }
  })

  it('Atendentes Técnicos respeitam o limite simultâneo da Equipe (RN §7)', () => {
    for (const usuario of db.usuarios.filter((u) => funcaoDo(db, u) === 'tecnico')) {
      for (const idEquipe of equipesDoAtendente(db, usuario.id_usuario)) {
        const { limite_demandas_simultaneas: limite } = byId(db, 'equipes', idEquipe)
        expect(demandasAtivasDo(db, usuario.id_usuario).length).toBeLessThanOrEqual(limite)
      }
    }
  })

  it('Ticket: encerramento e cancelamento conforme RN §3.4 e §3.6', () => {
    for (const t of db.tickets) {
      const demandas = demandasDoTicket(t)
      const status = statusTicketDe(t)
      if (status === 'encerrado') {
        expect(demandas.every((d) => statusDe(d) === 'encerrada')).toBe(true)
      }
      // Sem status apenas antes de entrar na fila da Central (§7.3).
      expect(status).not.toBeNull()
      if (status === 'cancelado') {
        expect(demandas).toHaveLength(0)
        const evento = historicoFluxo(db).find(
          (h) => h.id_ticket === t.id_ticket && h.evento === 'TICKET_CANCELADO',
        )
        expect(evento.descricao).toBeTruthy()
      }
      expect(['encerrado', 'cancelado'].includes(status)).toBe(t.data_encerramento != null)
    }
  })

  it('Ticket: preserva o e-mail original como mensagem de entrada (RN §3.1)', () => {
    for (const t of db.tickets) {
      const entrada = db.mensagens.find(
        (m) => m.id_ticket === t.id_ticket && m.direcao === 'ENTRADA',
      )
      expect(entrada.conteudo).toBe(t.descricao_inicial)
      expect(entrada.remetente).toBe(t.email_solicitante)
    }
  })

  it('assentamentos e histórico pertencem a um único destino (Ticket ou Demanda)', () => {
    for (const registro of [...db.assentamentos, ...historicoFluxo(db)]) {
      expect((registro.id_ticket == null) !== (registro.id_demanda == null)).toBe(true)
    }
  })

  it('cobre os status de Demanda e de Ticket alcançáveis pelos fluxos', () => {
    const usados = new Set(db.demandas.map(statusDe))
    // Cancelado é exercitado nos testes do fluxo de cancelamento (IS-4).
    const demandaAlcancaveis = db.statusDemanda
      .map((s) => s.codigo)
      .filter((c) => c !== 'cancelado')
    expect([...usados].sort()).toEqual(demandaAlcancaveis.sort())
    // Demandas geradas (PA-3.3: Demanda criada sem encaminhamento) não está na
    // carga inicial; é exercitado nos testes do fluxo (services.test.js).
    const ticketsUsados = new Set(db.tickets.map(statusTicketDe))
    const ticketAlcancaveis = db.statusTicket
      .map((s) => s.codigo)
      .filter((c) => c !== 'demandas-geradas')
    expect([...ticketsUsados].sort()).toEqual(ticketAlcancaveis.sort())
  })
})
