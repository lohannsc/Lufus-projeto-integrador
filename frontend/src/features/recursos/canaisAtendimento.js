/*
 * Canais de atendimento do suporte exibidos na Ajuda (PA-11).
 *
 * A Ajuda é para os usuários internos da plataforma. Os solicitantes não
 * acessam o Lufus: a comunicação com eles ocorre exclusivamente por e-mail,
 * pelo fluxo de Tickets (RN), e não por esta página.
 *
 * Os canais reais (e-mail, telefone, horário de atendimento e outros) ainda
 * não foram fornecidos. Enquanto CANAIS_ATENDIMENTO estiver vazio, a Ajuda
 * informa que os canais serão disponibilizados. Não preencher com dados
 * fictícios: os endereços existentes no projeto (dados simulados e banco de
 * demonstração, @empresa.com.br e @demo.local) não são canais reais, e o
 * horário "Seg–Sex, 08h às 18h" é o do cálculo do SLA, não o de atendimento.
 *
 * Para publicar os canais, basta preencher as constantes abaixo:
 *
 * CANAIS_ATENDIMENTO: [{
 *   id: string,                  // identificador estável
 *   tipo: 'email' | 'telefone',  // ícone, rótulo e link vêm do tipo
 *   valor: string,               // endereço ou número, como deve ser exibido
 *   rotulo?: string,             // substitui o rótulo do tipo (ex.: 'Suporte de TI')
 *   descricao?: string,          // ex.: orientação ou horário específico do canal
 * }]
 *
 * HORARIO_ATENDIMENTO: string | null — horário geral do suporte.
 *
 * Outros tipos de canal dependem de autorização (PA-11) e devem ser
 * acrescentados em TIPOS_CANAL antes de serem usados.
 */
export const CANAIS_ATENDIMENTO = []

export const HORARIO_ATENDIMENTO = null

export const TIPOS_CANAL = {
  email: { icone: 'mail', rotulo: 'E-mail', href: (valor) => `mailto:${valor.trim()}` },
  telefone: {
    icone: 'call',
    rotulo: 'Telefone',
    href: (valor) => `tel:${valor.replace(/[^\d+]/g, '')}`,
  },
}

/**
 * Canal pronto para exibição ({ id, icone, rotulo, valor, href, descricao }).
 * Canais de tipo desconhecido ou sem valor são descartados, para que nada
 * incompleto seja apresentado como canal oficial.
 */
export function canalParaExibicao(canal) {
  const tipo = TIPOS_CANAL[canal?.tipo]
  const valor = typeof canal?.valor === 'string' ? canal.valor.trim() : ''
  if (!tipo || !valor) return null
  return {
    id: canal.id ?? `${canal.tipo}-${valor}`,
    icone: tipo.icone,
    rotulo: canal.rotulo || tipo.rotulo,
    valor,
    href: tipo.href(valor),
    descricao: canal.descricao || null,
  }
}
