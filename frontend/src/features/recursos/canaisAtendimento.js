/*
 * Contato institucional do suporte exibido na Ajuda (PA-11.1).
 *
 * A Ajuda apresenta UM único contato: o e-mail institucional configurado na
 * Operação (`operacao.email_atendimento`, GET /operacao), o mesmo endereço
 * da caixa postal que recebe os e-mails que dão origem aos Tickets. Não há
 * chat, telefone, WhatsApp, formulário nem abertura de Ticket pela página.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Contato pronto para exibição ({ valor, href }), ou null quando a Operação
 * não tem e-mail institucional válido (nada incompleto é apresentado).
 */
export function contatoInstitucional(operacao) {
  const valor =
    typeof operacao?.email_atendimento === 'string' ? operacao.email_atendimento.trim() : ''
  if (!EMAIL.test(valor)) return null
  return { valor, href: `mailto:${valor}` }
}
