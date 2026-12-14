import { describe, expect, it } from 'vitest'
import { createSeed } from '@/mocks/seed'
import { codigoFiltroTicket, nomeStatusTicket, SEM_STATUS } from '@/features/triagem/regras'
import { codigosFinalizadores, estaAtiva } from '@/features/visao-geral/indicadores'
import { statusTicket as catalogoStatusTicket } from '@/mocks/data/referencias'
import {
  calcularStatusConsolidadoTicket as calcular,
  STATUS_TERMINAIS_TICKET,
  statusConsolidadoDoTicket,
} from './statusTicket'

/*
 * Bloco 1 do Ciclo 5 — PA-1 (matriz de precedência), PA-3.6 (reavaliação) e
 * M-01 (Sem status). Decisões em docs/decisoes-ciclo-4-2026-12-14.md.
 */

// Códigos internos → rótulos oficiais (M-02).
const EM_ATENDIMENTO = 'em-atendimento'
const PENDENTE = 'pendente'
const PARA_RETOMADA = 'pendente-em-atendimento'
const EM_REVISAO = 'em-revisao'
const EM_VALIDACAO = 'aguardando-validacao'
const VALIDADA = 'encerrada'
const CANCELADO = 'cancelado'
const VENCIDA = 'vencida'

const STATUS_DEMANDA = [
  PENDENTE,
  EM_ATENDIMENTO,
  PARA_RETOMADA,
  EM_VALIDACAO,
  EM_REVISAO,
  VALIDADA,
  CANCELADO,
  VENCIDA,
]
const NAO_TERMINAIS = [
  null,
  'na-fila',
  'em-triagem',
  'demandas-geradas',
  'distribuido',
  'em-andamento',
  'em-validacao',
]

const t = (status = 'distribuido') => ({ status })
const d = (status, encaminhada) =>
  encaminhada === undefined ? { status } : { status, encaminhada }
const ds = (...codigos) => codigos.map((c) => d(c))

/** Todas as combinações (multiconjuntos) de 1 a `max` Demandas. */
function combinacoes(max) {
  const resultado = []
  const gerar = (inicio, atual) => {
    if (atual.length) resultado.push([...atual])
    if (atual.length === max) return
    for (let i = inicio; i < STATUS_DEMANDA.length; i++) gerar(i, [...atual, STATUS_DEMANDA[i]])
  }
  gerar(0, [])
  return resultado
}

describe('calcularStatusConsolidadoTicket — degraus da PA-1', () => {
  it('PA-1.1: uma Demanda Em atendimento leva a Em andamento e prevalece sobre todas as demais', () => {
    expect(calcular(t(), ds(EM_ATENDIMENTO))).toBe('em-andamento')
    for (const outro of STATUS_DEMANDA) {
      expect(calcular(t(), ds(outro, EM_ATENDIMENTO))).toBe('em-andamento')
    }
    // Prevalece inclusive sobre Demanda ainda não encaminhada (degrau 2).
    expect(calcular(t(), [d(PENDENTE, false), d(EM_ATENDIMENTO)])).toBe('em-andamento')
  })

  it('PA-3.4: Demanda criada e não encaminhada leva a Demandas geradas (sem Em atendimento)', () => {
    expect(calcular(t('em-triagem'), [d(PENDENTE, false)])).toBe('demandas-geradas')
    expect(calcular(t('em-triagem'), [d(PENDENTE, false), d(PENDENTE, false)])).toBe(
      'demandas-geradas',
    )
    // Uma encaminhada e outra não: permanece Demandas geradas até todas serem encaminhadas.
    expect(calcular(t('demandas-geradas'), [d(PENDENTE, false), d(PENDENTE, true)])).toBe(
      'demandas-geradas',
    )
    // Prevalece sobre Distribuído e Em validação.
    for (const outro of [PARA_RETOMADA, EM_REVISAO, EM_VALIDACAO, VALIDADA, CANCELADO, VENCIDA]) {
      expect(calcular(t(), [d(PENDENTE, false), d(outro)])).toBe('demandas-geradas')
    }
  })

  it('PA-3.4: com todas encaminhadas o Ticket segue para Distribuído', () => {
    expect(calcular(t('demandas-geradas'), [d(PENDENTE, true), d(PENDENTE, true)])).toBe(
      'distribuido',
    )
    // Sem o indicador, a Demanda é considerada encaminhada (comportamento atual, P-03).
    expect(calcular(t('demandas-geradas'), ds(PENDENTE))).toBe('distribuido')
  })

  it('Demanda não encaminhada já cancelada não mantém Demandas geradas', () => {
    expect(calcular(t(), [d(CANCELADO, false), d(PENDENTE)])).toBe('distribuido')
    expect(calcular(t(), [d(CANCELADO, false), d(EM_VALIDACAO)])).toBe('em-validacao')
  })

  it('PA-1.2/PA-1.3: Pendente, Para retomada ou Em revisão levam a Distribuído', () => {
    for (const codigo of [PENDENTE, PARA_RETOMADA, EM_REVISAO]) {
      expect(calcular(t('em-andamento'), ds(codigo))).toBe('distribuido')
      for (const outro of [EM_VALIDACAO, VALIDADA, CANCELADO, VENCIDA]) {
        expect(calcular(t('em-andamento'), ds(codigo, outro))).toBe('distribuido')
      }
    }
  })

  it('PA-1.3/PA-1.4: restando só Em validação, Validada, Cancelado ou Vencida → Em validação', () => {
    for (const codigo of [EM_VALIDACAO, VALIDADA, CANCELADO, VENCIDA]) {
      expect(calcular(t('em-andamento'), ds(codigo))).toBe('em-validacao')
    }
    expect(calcular(t(), ds(EM_VALIDACAO, VALIDADA, CANCELADO, VENCIDA))).toBe('em-validacao')
  })

  it('PA-1.5: todas Validadas, todas Canceladas ou mistas não encerram nem cancelam automaticamente', () => {
    expect(calcular(t('em-andamento'), ds(VALIDADA, VALIDADA))).toBe('em-validacao')
    expect(calcular(t('em-andamento'), ds(CANCELADO, CANCELADO))).toBe('em-validacao')
    expect(calcular(t('em-andamento'), ds(VALIDADA, CANCELADO))).toBe('em-validacao')
  })
})

describe('calcularStatusConsolidadoTicket — Vencida (PA-1.4)', () => {
  it('Vencida não altera, por si só, o status consolidado', () => {
    for (const combinacao of combinacoes(3)) {
      const sem = calcular(t(), ds(...combinacao))
      expect(calcular(t(), ds(...combinacao, VENCIDA)), combinacao.join('+')).toBe(sem)
    }
  })

  it('Vencida acompanha o degrau das demais Demandas do Ticket', () => {
    expect(calcular(t(), ds(VENCIDA, EM_ATENDIMENTO))).toBe('em-andamento')
    expect(calcular(t(), ds(VENCIDA, PENDENTE))).toBe('distribuido')
    expect(calcular(t(), ds(VENCIDA, EM_VALIDACAO))).toBe('em-validacao')
    expect(calcular(t(), [d(VENCIDA), d(PENDENTE, false)])).toBe('demandas-geradas')
  })
})

describe('calcularStatusConsolidadoTicket — estados terminais, ausência de Demandas e Sem status', () => {
  it('Ticket Encerrado ou Cancelado mantém o status, qualquer que seja o estado das Demandas', () => {
    for (const terminal of STATUS_TERMINAIS_TICKET) {
      for (const combinacao of combinacoes(2)) {
        expect(calcular(t(terminal), ds(...combinacao))).toBe(terminal)
      }
      expect(calcular(t(terminal), [])).toBe(terminal)
    }
  })

  it('sem Demandas o status atual é mantido, inclusive null (Sem status; M-01)', () => {
    for (const atual of NAO_TERMINAIS) {
      expect(calcular(t(atual), [])).toBe(atual)
      expect(calcular(t(atual))).toBe(atual)
    }
    expect(calcular({ status: null }, [])).toBeNull()
    expect(calcular(null, [])).toBeNull()
  })

  it('o resultado não depende do status atual (não terminal) nem da ordem das Demandas', () => {
    for (const combinacao of combinacoes(3)) {
      const esperado = calcular(t('na-fila'), ds(...combinacao))
      for (const atual of NAO_TERMINAIS) {
        expect(calcular(t(atual), ds(...combinacao))).toBe(esperado)
      }
      expect(calcular(t(), ds(...[...combinacao].reverse()))).toBe(esperado)
    }
  })

  it('nunca devolve Encerrado nem Cancelado a partir de status não terminal (PA-1.5, PA-3.7, PA-3.8)', () => {
    for (const combinacao of combinacoes(3)) {
      for (const encaminhada of [true, false]) {
        const resultado = calcular(
          t(),
          combinacao.map((c) => d(c, encaminhada)),
        )
        expect(STATUS_TERMINAIS_TICKET).not.toContain(resultado)
      }
    }
  })

  it('cobre a matriz completa: toda combinação cai em exatamente um degrau', () => {
    for (const combinacao of combinacoes(3)) {
      const esperado = combinacao.includes(EM_ATENDIMENTO)
        ? 'em-andamento'
        : combinacao.some((c) => [PENDENTE, PARA_RETOMADA, EM_REVISAO].includes(c))
          ? 'distribuido'
          : 'em-validacao'
      expect(calcular(t(), ds(...combinacao)), combinacao.join('+')).toBe(esperado)
    }
  })

  it('PA-3.6: recalcular sobre o próprio resultado não produz nova transição', () => {
    for (const combinacao of combinacoes(3)) {
      const primeiro = calcular(t(), ds(...combinacao))
      expect(calcular(t(primeiro), ds(...combinacao))).toBe(primeiro)
    }
  })

  it('aceita os objetos de status das views ({ codigo }) além dos códigos', () => {
    expect(
      calcular({ status: { codigo: 'distribuido' } }, [{ status: { codigo: EM_ATENDIMENTO } }]),
    ).toBe('em-andamento')
    expect(calcular({ status: { codigo: 'encerrado' } }, ds(PENDENTE))).toBe('encerrado')
  })

  it('recusa status de Demanda desconhecido em vez de presumir um degrau', () => {
    expect(() => calcular(t(), ds('inexistente'))).toThrow(/desconhecido/)
    expect(() => calcular(t(), [{ status: null }])).toThrow(/desconhecido/)
  })
})

describe('statusConsolidadoDoTicket — adaptador do banco simulado', () => {
  const novoDb = () => createSeed(new Date('2026-12-04T15:00:00Z'))
  const porNumero = (db, numero) => db.tickets.find((tk) => tk.numero_ticket === numero)

  it('aplica a matriz às Demandas do seed sem alterar o banco', () => {
    const db = novoDb()
    const antes = JSON.stringify(db)
    const esperado = {
      2461: 'encerrado', // terminal
      2459: 'cancelado', // terminal, sem Demandas
      2472: 'em-validacao', // Validada
      2476: 'em-validacao', // somente Vencida
      2478: 'em-validacao', // Em validação
      2481: 'distribuido', // Para retomada
      2483: 'em-validacao', // Vencida + Em validação
      2486: 'distribuido', // Em revisão
      2487: 'em-andamento', // Em atendimento
      2493: 'distribuido', // Pendente
      2494: 'em-triagem', // sem Demandas: mantém o status (triagem iniciada, PA-3.2)
      2495: 'na-fila', // sem Demandas e sem responsável
    }
    for (const [numero, status] of Object.entries(esperado)) {
      expect(statusConsolidadoDoTicket(db, porNumero(db, Number(numero)).id_ticket), numero).toBe(
        status,
      )
    }
    expect(JSON.stringify(db)).toBe(antes)
  })

  it('considera a Demanda marcada como não encaminhada (PA-3.3/PA-3.4)', () => {
    const db = novoDb()
    const ticket = porNumero(db, 2493)
    const demanda = db.demandas.find((dm) => dm.id_ticket === ticket.id_ticket)
    demanda.encaminhada = false
    expect(statusConsolidadoDoTicket(db, ticket.id_ticket)).toBe('demandas-geradas')
  })
})

describe('Sem status (M-01)', () => {
  it('o catálogo tem exatamente os oito status oficiais, sem registro para NULL', () => {
    expect(catalogoStatusTicket.map((s) => s.nome)).toEqual([
      'Na fila',
      'Em triagem',
      'Demandas geradas',
      'Distribuído',
      'Em andamento',
      'Em validação',
      'Encerrado',
      'Cancelado',
    ])
    expect(catalogoStatusTicket.some((s) => s.codigo == null || s.nome === SEM_STATUS)).toBe(false)
  })

  it('Ticket com status nulo é exibido e filtrado como Sem status', () => {
    expect(nomeStatusTicket({ status: null })).toBe('Sem status')
    expect(codigoFiltroTicket({ status: null })).toBe('sem-status')
  })

  it('Ticket com status nulo conta como ativo nos indicadores, sem erro', () => {
    const ativa = estaAtiva(codigosFinalizadores(catalogoStatusTicket))
    expect(ativa({ status: null })).toBe(true)
    expect(ativa({ status: { codigo: 'na-fila' } })).toBe(true)
    expect(ativa({ status: { codigo: 'encerrado' } })).toBe(false)
  })
})
