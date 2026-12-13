/*
 * Apresentação dos status (Documento Mestre revisado, seção D; Registro das
 * Decisões §16.9.4; MAPEAMENTO_STATUS_DEMANDA.md).
 *
 * CAMADA EXCLUSIVAMENTE DE APRESENTAÇÃO. Este módulo só traduz, no momento da
 * renderização, os nomes internos dos status para os rótulos oficiais da
 * interface e fornece as cores das etiquetas em chevron. Ele NÃO altera
 * `status.codigo`, IDs, seeds, enums, transições, regras, permissões nem os
 * valores enviados aos serviços. Os componentes continuam recebendo e
 * comparando os valores internos originais; filtros e condições de negócio
 * devem seguir usando `status.codigo`.
 *
 * Os tons dos badges continuam em statusTones.js / tones.js (inalterados).
 */

/** Status da Demanda: nome interno (seed) → rótulo oficial exibido. */
export const ROTULO_STATUS_DEMANDA = Object.freeze({
  Pendente: 'Pendente',
  'Em atendimento': 'Em atendimento',
  'Pendente em atendimento': 'Para retomada',
  'Aguardando validação': 'Em validação',
  'Em revisão': 'Em revisão',
  Encerrada: 'Validada',
  Cancelado: 'Cancelado',
  Vencida: 'Vencida',
})

/** Status da Demanda: código interno → rótulo oficial (para quem recebe códigos, ex.: histórico). */
export const ROTULO_STATUS_DEMANDA_POR_CODIGO = Object.freeze({
  pendente: 'Pendente',
  'em-atendimento': 'Em atendimento',
  'pendente-em-atendimento': 'Para retomada',
  'aguardando-validacao': 'Em validação',
  'em-revisao': 'Em revisão',
  encerrada: 'Validada',
  cancelado: 'Cancelado',
  vencida: 'Vencida',
})

const ROTULOS = { demanda: ROTULO_STATUS_DEMANDA }

/**
 * Rótulo exibido para um status. `tipo`: ticket | demanda | prioridade | situacao.
 * Só a Demanda tem rótulos oficiais distintos; os demais tipos e valores
 * desconhecidos são exibidos como recebidos.
 */
export function rotuloStatus(tipo, nomeInterno) {
  return ROTULOS[tipo]?.[nomeInterno] ?? nomeInterno
}

/** Rótulo oficial da Demanda a partir do código interno; `alternativo` quando não mapeado. */
export function rotuloStatusDemandaPorCodigo(codigo, alternativo = codigo) {
  return ROTULO_STATUS_DEMANDA_POR_CODIGO[codigo] ?? alternativo
}

/*
 * Cores das etiquetas em chevron (paleta pastel aprovada em 13/12/2026).
 * Onde a cor já existe como token do tema, usa-se o token; os demais valores
 * ficam isolados aqui como valores arbitrários, sem criar nem alterar tokens
 * globais. Classes escritas por extenso para que o Tailwind as detecte.
 */
const CHEVRON_NEUTRO = 'bg-light-surface-container-high text-light-on-surface-variant'

// Demanda — chave: nome interno do status.
const CHEVRON_DEMANDA = {
  Pendente: 'bg-lufus-amber-bg text-lufus-amber-ink', // #FEF3C7 / #92400E
  'Em atendimento': 'bg-[#dbeafe] text-[#1e40af]',
  'Pendente em atendimento': 'bg-lufus-violet-bg text-[#5b21b6]', // Para retomada
  'Aguardando validação': 'bg-lufus-amber-bg text-lufus-amber-ink', // Em validação
  'Em revisão': 'bg-[#ffedd5] text-[#9a3412]',
  Encerrada: 'bg-lufus-success-bg text-[#166534]', // Validada
  Cancelado: 'bg-[#fef2f2] text-light-error', // #B91C1C
  Vencida: 'bg-[#fef2f2] text-light-error',
}

// Ticket — chave: nome do status do Ticket.
const CHEVRON_TICKET = {
  'Na fila': 'bg-light-surface-container text-light-on-surface-variant', // #F1E8F4 / #4A454E
  'Em triagem': 'bg-[#fffbeb] text-lufus-amber-ink',
  'Demandas geradas': 'bg-[#dbeafe] text-[#1e40af]',
  Distribuído: 'bg-[#dbeafe] text-[#1e40af]',
  'Em andamento': 'bg-[#dbeafe] text-[#1e40af]',
  'Em validação': 'bg-[#eef2ff] text-[#3730a3]',
  Encerrado: 'bg-lufus-success-bg text-[#166534]',
  Cancelado: 'bg-[#fef2f2] text-light-error',
}

const CHEVRONS = { demanda: CHEVRON_DEMANDA, ticket: CHEVRON_TICKET }

/** Classes de cor do chevron; "Sem status" ou valor desconhecido usam o tom neutro. */
export function classesChevron(tipo, nomeInterno) {
  return CHEVRONS[tipo]?.[nomeInterno] ?? CHEVRON_NEUTRO
}
