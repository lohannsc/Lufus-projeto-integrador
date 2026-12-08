import { useState } from 'react'
import { exigeConfirmacaoEncaminhamento } from './regras'

/**
 * Etapa de confirmação comum aos modais de encaminhamento (Documento Mestre
 * §12.7): o formulário valida os campos e chama `prosseguir`; se a Demanda
 * tiver responsável com participação aberta, o modal Confirmar encaminhamento
 * é exibido antes da operação.
 */
export function useConfirmacaoEncaminhamento(demanda) {
  const [confirmando, setConfirmando] = useState(false)
  return {
    confirmando,
    voltar: () => setConfirmando(false),
    prosseguir: (executar) => {
      if (exigeConfirmacaoEncaminhamento(demanda)) setConfirmando(true)
      else executar()
    },
  }
}
