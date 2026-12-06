import { duracao, equipesDoEscopo } from '@/features/visao-geral/indicadores'

/*
 * Regras de exibição do módulo Demandas (RN §4, §5, §7 e §12.3), sem componentes.
 *
 * As condições abaixo apenas decidem quais ações a interface oferece; elas
 * repetem as verificações da API (src/mocks/domain/demandas.js), que continua
 * sendo a responsável por aceitar ou recusar cada operação.
 */

/** Pendente ou Pendente em atendimento, sem responsável: pode ser assumida (RN §4.1 e §5.2). */
export const DISPONIVEIS = ['pendente', 'pendente-em-atendimento']
/** Sob atendimento do responsável: pode receber serviços, ser concluída ou retirada. */
export const EM_TRATAMENTO = ['em-atendimento', 'em-revisao']
/** Fila Geral da Equipe: disponíveis, devolvidas para revisão e em execução. */
export const STATUS_FILA_EQUIPE = [...DISPONIVEIS, ...EM_TRATAMENTO]

export const estaEncerrada = (demanda) => demanda.status.codigo === 'encerrada'
export const estaDisponivel = (demanda) =>
  DISPONIVEIS.includes(demanda.status.codigo) && demanda.responsavel == null
export const emTratamento = (demanda) => EM_TRATAMENTO.includes(demanda.status.codigo)
export const ehResponsavel = (user, demanda) => demanda.responsavel?.id_usuario === user?.id

/** Técnicos e Supervisores atendem Demandas e têm fila pessoal (RN §12.3). */
export const atendeDemandas = (user) => ['tecnico', 'supervisor'].includes(user?.funcao)

/**
 * Equipes que o usuário consulta na Fila Geral:
 * - Atendente Técnico: Equipes em que atua;
 * - Supervisor: Equipes supervisionadas ou dos Departamentos supervisionados;
 * - demais funções (consulta): todas as Equipes operacionais, sem as da Central.
 */
export function equipesConsultadas(user, equipes) {
  if (user.funcao === 'tecnico') {
    const minhas = user.equipes.map((e) => e.id_equipe)
    return equipes.filter((e) => minhas.includes(e.id_equipe))
  }
  if (user.funcao === 'supervisor') return equipesDoEscopo(user.supervisao, equipes)
  return equipes.filter((e) => !e.padrao)
}

/** Supervisor com escopo sobre a Equipe da Demanda. */
export const supervisionaEquipe = (user, idsEscopo, demanda) =>
  user?.funcao === 'supervisor' && idsEscopo.includes(demanda.equipe.id_equipe)

/** Assumir: Demanda disponível; técnico da Equipe ou Supervisor do escopo (RN §4.1 e §5.4). */
export function podeAssumir(user, idsEscopo, demanda) {
  if (!estaDisponivel(demanda)) return false
  const tecnicoDaEquipe =
    user?.funcao === 'tecnico' && user.equipes.some((e) => e.id_equipe === demanda.equipe.id_equipe)
  return tecnicoDaEquipe || supervisionaEquipe(user, idsEscopo, demanda)
}

/** Retirar do atendente: Supervisor do escopo e Demanda sob atendimento (RN §5.2). */
export const podeRetirar = (user, idsEscopo, demanda) =>
  emTratamento(demanda) && supervisionaEquipe(user, idsEscopo, demanda)

/** Concluir e encaminhar para validação: somente o responsável (RN §4.3). */
export const podeConcluir = (user, demanda) => ehResponsavel(user, demanda) && emTratamento(demanda)

/** Serviços executados: responsável, com a Demanda sob atendimento. */
export const podeRegistrarServico = podeConcluir

/** Assentamentos: responsável, enquanto a Demanda não estiver encerrada (RN §4.2). */
export const podeRegistrarAssentamento = (user, demanda) =>
  ehResponsavel(user, demanda) && !estaEncerrada(demanda)

/** Validação: Atendente de Triagem, com a Demanda aguardando validação (RN §4.3). */
export const podeValidar = (user, demanda) =>
  user?.funcao === 'triagem' && demanda.status.codigo === 'aguardando-validacao'

/** Mesmos campos da busca da API (GET /demandas?busca). */
export function correspondeBusca(demanda, termo) {
  const texto = termo.trim().toLocaleLowerCase('pt-BR')
  if (!texto) return true
  return [demanda.codigo, demanda.ticket.codigo, demanda.titulo, demanda.responsavel?.nome_completo]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase('pt-BR')
    .includes(texto)
}

/** Ordenações das filas. A API já devolve as Demandas pelo vencimento do SLA. */
export const ORDENACOES = [
  { value: 'prazo', label: 'Prazo mais próximo' },
  { value: 'recentes', label: 'Mais recentes' },
]

export function ordenar(demandas, ordem) {
  if (ordem !== 'recentes') return demandas
  return [...demandas].sort((a, b) => b.data_criacao.localeCompare(a.data_criacao))
}

/** Tempo restante do SLA em horas úteis ("SLA: 48 min", "SLA: vencido há 2h"). */
export function textoSla(demanda) {
  if (estaEncerrada(demanda)) return 'SLA encerrado'
  const { minutos_restantes: restantes } = demanda.sla
  return restantes >= 0 ? `SLA: ${duracao(restantes)}` : `SLA: vencido há ${duracao(restantes)}`
}
