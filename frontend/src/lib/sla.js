/*
 * Cálculo de SLA em horas úteis (RN §6).
 *
 * - O prazo é contado somente dentro do expediente configurado (dias da semana,
 *   horário de início e fim e intervalos), excluindo feriados importados.
 * - Demanda criada fora do expediente começa a contar na próxima abertura.
 * - Alerta de aproximação ao atingir o percentual configurado (80% aprovado).
 *
 * Os horários são interpretados no fuso de Brasília (UTC−3, sem horário de
 * verão), para que o resultado não dependa do fuso da máquina.
 */

const HOUR = 3_600_000
const DAY = 24 * HOUR
const OFFSET = -3 * HOUR // America/Sao_Paulo
const MAX_DAYS = 800

export const SLA_SITUACOES = {
  'no-prazo': 'Dentro do prazo',
  proximo: 'Próximo do vencimento',
  vencido: 'Vencido',
}

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Data local (AAAA-MM-DD) de um instante. */
function localDateKey(dayStartUtc) {
  return new Date(dayStartUtc + OFFSET).toISOString().slice(0, 10)
}

/** Janelas de expediente [início, fim] (ms UTC) do dia local que começa em `dayStartUtc`. */
function dayWindows(dayStartUtc, calendario, feriados) {
  const weekday = new Date(dayStartUtc + OFFSET).getUTCDay()
  if (!calendario.dias_semana.includes(weekday)) return []
  if (feriados.has(localDateKey(dayStartUtc))) return []

  let windows = [[toMinutes(calendario.hora_inicio), toMinutes(calendario.hora_fim)]]
  for (const intervalo of calendario.intervalos ?? []) {
    const [a, b] = [toMinutes(intervalo.inicio), toMinutes(intervalo.fim)]
    windows = windows.flatMap(([s, e]) =>
      b <= s || a >= e ? [[s, e]] : [...(a > s ? [[s, a]] : []), ...(b < e ? [[b, e]] : [])],
    )
  }
  return windows.map(([s, e]) => [dayStartUtc + s * 60_000, dayStartUtc + e * 60_000])
}

function startOfLocalDay(ms) {
  const local = ms + OFFSET
  return local - (((local % DAY) + DAY) % DAY) - OFFSET
}

function holidaySet(feriados) {
  return new Set((feriados ?? []).map((f) => (typeof f === 'string' ? f : f.data)))
}

/** Instante em que se completam `horas` úteis a partir de `inicio`. */
export function addBusinessHours(inicio, horas, calendario, feriados) {
  const holidays = holidaySet(feriados)
  let cursor = new Date(inicio).getTime()
  let remaining = horas * HOUR
  let day = startOfLocalDay(cursor)

  for (let i = 0; i < MAX_DAYS; i += 1, day += DAY) {
    for (const [s, e] of dayWindows(day, calendario, holidays)) {
      if (e <= cursor) continue
      const from = Math.max(s, cursor)
      if (from + remaining <= e) return new Date(from + remaining)
      remaining -= e - from
      cursor = e
    }
  }
  throw new Error('Calendário de SLA sem expediente disponível.')
}

/** Milissegundos úteis entre dois instantes. */
export function businessMillisBetween(inicio, fim, calendario, feriados) {
  const holidays = holidaySet(feriados)
  const a = new Date(inicio).getTime()
  const b = new Date(fim).getTime()
  if (b <= a) return 0

  let total = 0
  for (let day = startOfLocalDay(a); day < b; day += DAY) {
    for (const [s, e] of dayWindows(day, calendario, holidays)) {
      total += Math.max(0, Math.min(e, b) - Math.max(s, a))
    }
  }
  return total
}

/**
 * Situação do SLA de uma Demanda.
 * Para Demandas encerradas, a contagem para na data de encerramento.
 */
export function slaStatus({
  inicio,
  prazoHoras,
  agora,
  encerradaEm,
  calendario,
  feriados,
  alertaPercentual,
}) {
  const fim = encerradaEm ?? agora
  const consumidoMs = businessMillisBetween(inicio, fim, calendario, feriados)
  const prazoMs = prazoHoras * HOUR
  const percentual = Math.round((consumidoMs / prazoMs) * 100)
  const situacao =
    consumidoMs >= prazoMs ? 'vencido' : percentual >= alertaPercentual ? 'proximo' : 'no-prazo'

  return {
    percentual_consumido: percentual,
    minutos_restantes: Math.round((prazoMs - consumidoMs) / 60_000),
    situacao,
  }
}
