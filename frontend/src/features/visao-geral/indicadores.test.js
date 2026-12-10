import { describe, expect, it } from 'vitest'
import {
  contasPorFuncao,
  contasPorPerfil,
  dataRelativa,
  duracao,
  equipesDoEscopo,
  noMesCorrente,
  nosUltimosDias,
  percentualNoPrazo,
  plural,
  resumoPorGrupo,
  textoPrazo,
} from './indicadores'

const demanda = (situacao, extra = {}) => ({
  sla: { situacao },
  status: { codigo: 'em-atendimento' },
  ...extra,
})

describe('indicadores da Visão Geral', () => {
  it('percentual no prazo ignora a ausência de dados em vez de mostrar 0% ou 100%', () => {
    expect(percentualNoPrazo([])).toBeNull()
    expect(
      percentualNoPrazo([demanda('no-prazo'), demanda('proximo'), demanda('vencido')]),
    ).toEqual({ percentual: 67, noPrazo: 2, total: 3 })
  })

  it('resume Demandas por grupo, separando atraso e alerta', () => {
    const finalizadoras = new Set(['encerrada'])
    const equipe = (id) => ({ equipe: { id_equipe: id } })
    const linhas = resumoPorGrupo(
      [
        { id_equipe: 1, nome: 'A' },
        { id_equipe: 2, nome: 'B' },
      ],
      [
        demanda('vencido', equipe(1)),
        demanda('proximo', equipe(1)),
        demanda('no-prazo', { ...equipe(1), status: { codigo: 'encerrada' } }),
      ],
      finalizadoras,
      'equipe',
    )
    expect(linhas[0]).toMatchObject({
      ativas: 2,
      emAtraso: 1,
      emAlerta: 1,
      sla: { percentual: 67 },
    })
    expect(linhas[1]).toMatchObject({ ativas: 0, emAtraso: 0, sla: null })
  })

  it('conta contas por perfil e as sem função operacional', () => {
    const perfis = [{ codigo: 'gerente', nome: 'Gerente' }]
    const usuarios = [
      { ativo: true, perfis: [{ codigo: 'gerente' }], funcao: { codigo: 'gerente' } },
      { ativo: false, perfis: [{ codigo: 'tecnico' }], funcao: null },
    ]
    expect(contasPorPerfil(perfis, usuarios)).toEqual([
      { id: 'gerente', nome: 'Gerente', ativos: 1, inativos: 0 },
      { id: 'nao-alocado', nome: 'Usuário não alocado', ativos: 0, inativos: 1 },
    ])
  })

  it('conta contas por função operacional, com as sem função como Usuário não alocado', () => {
    const funcoes = [
      { codigo: 'gerente', nome: 'Gerente' },
      { codigo: 'tecnico', nome: 'Atendente Técnico' },
      { codigo: 'triagem', nome: 'Atendente de Triagem' },
    ]
    const usuarios = [
      { ativo: true, funcao: { codigo: 'tecnico' } },
      { ativo: false, funcao: { codigo: 'tecnico' } },
      { ativo: true, funcao: { codigo: 'gerente' } },
      { ativo: true, funcao: null },
    ]
    // Grupos vazios (Atendente de Triagem) não entram; inativas contam.
    expect(contasPorFuncao(funcoes, usuarios)).toEqual([
      { id: 'gerente', nome: 'Gerente', total: 1 },
      { id: 'tecnico', nome: 'Atendente Técnico', total: 2 },
      { id: 'nao-alocado', nome: 'Usuário não alocado', total: 1 },
    ])
  })

  it('escopo do supervisor inclui equipes diretas e as dos departamentos supervisionados', () => {
    const equipes = [
      { id_equipe: 1, id_departamento: 1 },
      { id_equipe: 2, id_departamento: 2 },
      { id_equipe: 3, id_departamento: 2 },
      { id_equipe: 4, id_departamento: 3 },
    ]
    const ids = (supervisao) => equipesDoEscopo(supervisao, equipes).map((e) => e.id_equipe)
    expect(ids({ equipes: [{ id_equipe: 1 }], departamentos: [] })).toEqual([1])
    expect(ids({ equipes: [], departamentos: [{ id_departamento: 2 }] })).toEqual([2, 3])
  })

  it('janelas de tempo: últimos dias e mês corrente (fuso de Brasília)', () => {
    const agora = new Date('2026-12-01T12:00:00.000Z')
    const lista = [
      { data: '2026-11-30T12:00:00.000Z' },
      { data: '2026-11-20T12:00:00.000Z' },
      { data: '2026-12-01T02:00:00.000Z' }, // 30/11 às 23h em Brasília
      { data: null },
    ]
    expect(nosUltimosDias(lista, 'data', 7, agora)).toHaveLength(2)
    expect(noMesCorrente(lista, 'data', agora)).toHaveLength(0)
    expect(noMesCorrente(lista, 'data', new Date('2026-11-15T12:00:00.000Z'))).toHaveLength(3)
  })

  it('formata prazos e datas como nos protótipos', () => {
    expect(duracao(48)).toBe('48 min')
    expect(duracao(200)).toBe('3h 20min')
    expect(duracao(-120)).toBe('2h')
    expect(textoPrazo({ percentual_consumido: 84, minutos_restantes: 48 })).toBe(
      '84% consumido · 48 min restantes',
    )
    expect(textoPrazo({ percentual_consumido: 106, minutos_restantes: -15 })).toBe(
      '106% consumido · vencido há 15 min',
    )
    const agora = new Date('2026-12-04T13:30:00.000Z')
    expect(dataRelativa('2026-12-04T13:15:00.000Z', agora)).toBe('Hoje, 10:15')
    expect(dataRelativa('2026-12-03T20:15:00.000Z', agora)).toBe('Ontem, 17:15')
    expect(dataRelativa('2026-12-02T12:00:00.000Z', agora)).toBe('02/12/2026')
    expect(plural(1, 'demanda')).toBe('1 demanda')
    expect(plural(2, 'demanda')).toBe('2 demandas')
  })
})
