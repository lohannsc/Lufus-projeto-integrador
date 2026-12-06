/*
 * Associação visual entre status/prioridades e tons de badge.
 *
 * Os nomes seguem a Especificação v1.1 (§6.2) e as Regras de Negócio (§6).
 * Os tons foram extraídos dos protótipos, pela cor mais frequente de cada rótulo.
 * Este arquivo define apenas aparência; não define transições nem regras.
 *
 * Itens marcados como PROVISÓRIO não aparecem em nenhum protótipo; receberam
 * o tom do status/prioridade mais próximo até haver referência visual própria.
 */

export const TICKET_STATUS_TONE = {
  'Em análise': 'warning',
  Analisado: 'info',
  'Em acompanhamento': 'info',
  Encerrado: 'success',
  Cancelado: 'error',
}

export const DEMANDA_STATUS_TONE = {
  Pendente: 'warning',
  'Em atendimento': 'info',
  'Aguardando validação': 'warning',
  'Em revisão': 'warning',
  'Pendente em atendimento': 'warning', // PROVISÓRIO: sem protótipo
  Encerrada: 'success',
}

export const PRIORIDADE_TONE = {
  Baixa: 'success',
  Média: 'warning',
  Alta: 'error',
  Crítica: 'error', // PROVISÓRIO: sem protótipo
}

// Situação de cadastros (usuários, departamentos, equipes, catálogo).
export const SITUACAO_TONE = {
  Ativo: 'success',
  Ativa: 'success',
  Inativo: 'neutral',
  Inativa: 'neutral',
}

export const STATUS_TONES = {
  ticket: TICKET_STATUS_TONE,
  demanda: DEMANDA_STATUS_TONE,
  prioridade: PRIORIDADE_TONE,
  situacao: SITUACAO_TONE,
}
