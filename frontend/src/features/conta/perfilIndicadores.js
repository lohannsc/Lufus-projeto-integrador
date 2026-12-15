import { tempoMedioUtil } from '@/features/gerenciamento/regras'
import {
  comStatus,
  contarPor,
  dataRelativa,
  noMesCorrente,
  percentualNoPrazo,
} from '@/features/visao-geral/indicadores'

/*
 * Indicadores individuais de Meu Perfil (Supervisor, Triagem e Técnico),
 * calculados das Demandas do próprio usuário. Nada é estimado: sem base, o
 * valor é `null` e a tela mostra "—".
 *
 * "Atendida" = Demanda Validada (código interno `encerrada`), no mês em que
 * foi encerrada (fuso de Brasília). Não há comparação com colegas.
 */

/** Perfis com desempenho individual; Administrador e Gerente não têm. */
export const temDesempenho = (user) => ['supervisor', 'triagem', 'tecnico'].includes(user?.visao)

/** A camada de dados simulada responde para este usuário? */
export const temDados = (user) => !user.real || Boolean(user.mockAvailable)

export function abasDoPerfil(user) {
  return [
    { valor: 'perfil', rotulo: 'Meu Perfil', icone: 'person' },
    ...(temDesempenho(user) && temDados(user)
      ? [{ valor: 'estatisticas', rotulo: 'Estatísticas', icone: 'monitoring' }]
      : []),
    { valor: 'historico', rotulo: 'Histórico', icone: 'history' },
  ]
}

/** Aba pedida na URL (`?aba=`), ou a visão geral quando não existe para o perfil. */
export function abaAtual(user, params) {
  const aba = params.get('aba')
  return abasDoPerfil(user).some((a) => a.valor === aba) ? aba : 'perfil'
}

/**
 * Demandas do usuário: as que estão sob sua responsabilidade ou, na Triagem
 * (que não atende Demandas), as originadas dos Tickets sob sua responsabilidade.
 */
export function demandasDoUsuario(user, demandas, tickets) {
  if (user.visao !== 'triagem') return demandas.filter((d) => d.responsavel?.id_usuario === user.id)
  const meus = new Set(
    tickets.filter((t) => t.responsavel_triagem?.id_usuario === user.id).map((t) => t.id_ticket),
  )
  return demandas.filter((d) => meus.has(d.ticket.id_ticket))
}

export const atendidas = (demandas) => comStatus(demandas, 'encerrada')

const BRASILIA_MS = 3 * 60 * 60 * 1000
const MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' })
const MES_CURTO = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })
const maiuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** Atendidas, SLA e tempo médio útil (minutos; `null` sem atendidas) de cada um dos últimos `n` meses, do mais antigo ao atual. */
export function evolucaoMensal(demandas, n, agora = new Date()) {
  const local = new Date(agora.getTime() - BRASILIA_MS)
  return Array.from({ length: n }, (_, i) => {
    // Dia 15 ao meio-dia: sempre dentro do mês, em qualquer fuso.
    const mes = new Date(
      Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - (n - 1 - i), 15, 12),
    )
    const doMes = noMesCorrente(atendidas(demandas), 'data_encerramento', mes)
    return {
      id: mes.toISOString().slice(0, 7),
      nome: `${maiuscula(MES.format(mes))} ${mes.getUTCFullYear()}`,
      curto: maiuscula(MES_CURTO.format(mes).replace('.', '')),
      total: doMes.length,
      sla: percentualNoPrazo(doMes)?.percentual ?? null,
      tempo: tempoMedioUtil(doMes),
    }
  })
}

/** Variação percentual do mês atual sobre o anterior; `null` sem base. */
export function variacaoMensal(meses) {
  const [anterior, atual] = meses.slice(-2)
  return anterior?.total
    ? Math.round(((atual.total - anterior.total) / anterior.total) * 100)
    : null
}

/** Demandas atendidas hoje (encerradas na data de Brasília). */
export const atendidasHoje = (demandas, agora = new Date()) =>
  atendidas(demandas).filter(
    (d) => d.data_encerramento && dataRelativa(d.data_encerramento, agora).startsWith('Hoje'),
  )

/** Atendidas por Serviço (ou Tipo de Serviço, quando a Demanda não tem Serviço). */
export function atendidasPorServico(demandas) {
  const lista = atendidas(demandas)
  const nome = (d) => d.servico?.nome ?? d.tipo_servico?.nome
  return contarPor(lista, nome, Infinity).map((item) => ({
    ...item,
    percentual: Math.round((item.valor / lista.length) * 100),
    sla: percentualNoPrazo(lista.filter((d) => nome(d) === item.rotulo)),
  }))
}

/** Demandas pela movimentação mais recente conhecida (encerramento ou criação). */
export const atividades = (demandas) =>
  demandas
    .map((d) => ({ ...d, data_atividade: d.data_encerramento ?? d.data_criacao }))
    .sort((a, b) => b.data_atividade.localeCompare(a.data_atividade))
