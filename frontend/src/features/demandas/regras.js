import { equipesDoEscopo, textoPrazoRestante } from '@/features/visao-geral/indicadores'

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
 * Quem acessa "Minha Fila de Demandas": Supervisor e todos os atendentes. O
 * Atendente de Triagem consulta a própria fila, mas continua sem assumir
 * Demandas técnicas (a API recusa; RN §4.1).
 */
export const temFilaPessoal = (user) => atendeDemandas(user) || user?.funcao === 'triagem'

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

// Redistribuição, envio para fila e transferência (PA-4; Documento Mestre §8.4) ----

/** Situações em que o Supervisor redistribui (P4 e Q5). */
export const REDISTRIBUIVEIS = [...DISPONIVEIS, ...EM_TRATAMENTO]

/** Redistribuir ou enviar para a fila de outra Equipe: Supervisor do escopo. */
export const podeRedistribuir = (user, idsEscopo, demanda) =>
  REDISTRIBUIVEIS.includes(demanda.status.codigo) && supervisionaEquipe(user, idsEscopo, demanda)

/** Transferir: somente o Atendente Técnico responsável, com a Demanda sob atendimento. */
export const podeTransferir = (user, demanda) =>
  user?.funcao === 'tecnico' && ehResponsavel(user, demanda) && emTratamento(demanda)

/**
 * A operação encerra a participação de um responsável com registro em aberto:
 * exige o modal Confirmar encaminhamento (Documento Mestre §12.7).
 */
export const exigeConfirmacaoEncaminhamento = (demanda) =>
  demanda.responsavel != null && emTratamento(demanda)

/** Equipes de destino do Supervisor: do escopo, ativas e no Departamento da Demanda (P2). */
export const equipesDestinoRedistribuicao = (user, equipes, demanda) =>
  equipesConsultadas(user, equipes).filter(
    (e) => e.ativo && e.id_departamento === demanda.departamento.id_departamento,
  )

/**
 * Destino da redistribuição para atendente: Atendente Técnico da Equipe ou
 * Supervisor com escopo sobre ela (Q9), exceto o responsável atual.
 */
export function candidatosRedistribuicao(usuarios, equipe, demanda) {
  if (!equipe) return []
  return usuarios
    .filter((u) => u.ativo && u.id_usuario !== demanda.responsavel?.id_usuario)
    .filter((u) =>
      u.funcao?.codigo === 'tecnico'
        ? u.equipes.some((e) => e.id_equipe === equipe.id_equipe)
        : u.funcao?.codigo === 'supervisor' &&
          (u.supervisao.equipes.some((e) => e.id_equipe === equipe.id_equipe) ||
            u.supervisao.departamentos.some((d) => d.id_departamento === equipe.id_departamento)),
    )
    .sort((a, b) => a.nome_completo.localeCompare(b.nome_completo, 'pt-BR'))
}

/**
 * Destino da transferência: Equipe técnica ativa de qualquer Departamento,
 * exceto as Equipes da Central de Triagem e a própria Equipe (P5).
 */
export function equipesDestinoTransferencia(equipes, departamentos, demanda) {
  const centrais = departamentos.filter((d) => d.padrao).map((d) => d.id_departamento)
  return equipes.filter(
    (e) =>
      e.ativo &&
      !e.padrao &&
      !centrais.includes(e.id_departamento) &&
      e.id_equipe !== demanda.equipe.id_equipe,
  )
}

/** Concluir e encaminhar para validação: somente o responsável (RN §4.3). */
export const podeConcluir = (user, demanda) => ehResponsavel(user, demanda) && emTratamento(demanda)
/** Desistência após o início do atendimento: o responsável encaminha à Central (§7.6). */
export const podeSolicitarCancelamento = podeConcluir
/** Demanda aguardando validação de um pedido de cancelamento (não de resolução). */
export const cancelamentoEmValidacao = (demanda) =>
  demanda.status.codigo === 'aguardando-validacao' && demanda.cancelamento_solicitado != null

/** Serviços executados: responsável, com a Demanda sob atendimento. */
export const podeRegistrarServico = podeConcluir

/** Por que a Demanda não recebe serviços agora (ou null, se não há o que avisar). */
export function bloqueioDeServicos(user, demanda) {
  if (podeRegistrarServico(user, demanda)) return null
  if (demanda.status.codigo === 'aguardando-validacao') {
    return 'Demanda em validação: a inclusão de serviços fica bloqueada até a decisão da Central.'
  }
  if (demanda.status.codigo === 'encerrada') {
    return 'Demanda validada: os serviços realizados são somente leitura.'
  }
  if (emTratamento(demanda)) return 'Só o responsável pela demanda pode adicionar serviços.'
  return null
}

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
/** Prazo restante ou tempo fora do SLA (indicadores padronizados, revisão do Lote 1). */
export function textoSla(demanda) {
  if (['encerrada', 'cancelado'].includes(demanda.status.codigo)) return 'SLA encerrado'
  return textoPrazoRestante(demanda.sla)
}
