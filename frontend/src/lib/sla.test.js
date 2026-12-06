import { describe, expect, it } from 'vitest'
import { addBusinessHours, businessMillisBetween, slaStatus } from './sla'

// Expediente dos protótipos: segunda a sexta, 08h às 18h (Brasília, UTC−3).
const calendario = { dias_semana: [1, 2, 3, 4, 5], hora_inicio: '08:00', hora_fim: '18:00' }
const feriados = [{ data: '2026-12-25', nome: 'Natal' }]
const local = (data, hora) => new Date(`${data}T${hora}:00-03:00`)

describe('addBusinessHours', () => {
  it('conta somente dentro do expediente e continua no próximo dia útil', () => {
    // Sexta 16h + 4h úteis = 2h na sexta + 2h na segunda.
    expect(addBusinessHours(local('2026-12-04', '16:00'), 4, calendario, feriados)).toEqual(
      local('2026-12-07', '10:00'),
    )
  })

  it('começa na próxima abertura quando criada fora do expediente (RN §6)', () => {
    expect(addBusinessHours(local('2026-12-05', '10:00'), 2, calendario, feriados)).toEqual(
      local('2026-12-07', '10:00'),
    )
    expect(addBusinessHours(local('2026-12-03', '20:00'), 1, calendario, feriados)).toEqual(
      local('2026-12-04', '09:00'),
    )
  })

  it('ignora feriados importados', () => {
    // Quinta 24/12 17h: 1h no dia 24, Natal e fim de semana sem contagem, 1h na segunda 28/12.
    expect(addBusinessHours(local('2026-12-24', '17:00'), 2, calendario, feriados)).toEqual(
      local('2026-12-28', '09:00'),
    )
  })

  it('desconta os intervalos do expediente', () => {
    const comAlmoco = { ...calendario, intervalos: [{ inicio: '12:00', fim: '13:00' }] }
    expect(addBusinessHours(local('2026-12-04', '11:00'), 2, comAlmoco, [])).toEqual(
      local('2026-12-04', '14:00'),
    )
  })

  it('falha quando o calendário não tem dias de expediente', () => {
    expect(() => addBusinessHours(new Date(), 1, { ...calendario, dias_semana: [] }, [])).toThrow()
  })
})

describe('businessMillisBetween', () => {
  it('soma apenas as horas úteis entre dois instantes', () => {
    const horas = (a, b) => businessMillisBetween(a, b, calendario, feriados) / 3_600_000
    expect(horas(local('2026-12-04', '16:00'), local('2026-12-07', '10:00'))).toBe(4)
    expect(horas(local('2026-12-05', '09:00'), local('2026-12-06', '17:00'))).toBe(0)
    expect(horas(local('2026-12-07', '10:00'), local('2026-12-04', '16:00'))).toBe(0)
  })
})

describe('slaStatus', () => {
  const base = {
    inicio: local('2026-12-04', '08:00'),
    prazoHoras: 10,
    calendario,
    feriados,
    alertaPercentual: 80,
  }

  it('fica dentro do prazo abaixo de 80%', () => {
    expect(slaStatus({ ...base, agora: local('2026-12-04', '13:00') })).toEqual({
      percentual_consumido: 50,
      minutos_restantes: 300,
      situacao: 'no-prazo',
    })
  })

  it('alerta a aproximação do vencimento ao atingir 80% (RN §6)', () => {
    expect(slaStatus({ ...base, agora: local('2026-12-04', '16:00') }).situacao).toBe('proximo')
  })

  it('indica vencido após o prazo, com minutos negativos', () => {
    const status = slaStatus({ ...base, agora: local('2026-12-07', '09:00') })
    expect(status.situacao).toBe('vencido')
    expect(status.minutos_restantes).toBe(-60)
  })

  it('para a contagem no encerramento', () => {
    const status = slaStatus({
      ...base,
      agora: local('2026-12-10', '09:00'),
      encerradaEm: local('2026-12-04', '10:00'),
    })
    expect(status).toMatchObject({ percentual_consumido: 20, situacao: 'no-prazo' })
  })
})
