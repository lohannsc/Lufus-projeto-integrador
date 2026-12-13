import { cn } from '@/lib/cn'
import { classesChevron, rotuloStatus } from './statusApresentacao'

/**
 * Etiqueta em chevron (fita com ponta à direita) para protocolos DM-... e
 * TK-... nos cabeçalhos de detalhe (protótipo lufus_helpdesk_badges_e_
 * indicadores_de_status_proposta). Red Hat Mono 600, 13px, 30px de altura.
 *
 * `tipo`: demanda | ticket · `protocolo`: código exibido sem alteração ·
 * `status`: nome interno do status (a cor e o rótulo são derivados dele).
 * `descricaoId`: id de um elemento visível com o status (ex.: o texto ao lado
 * do título). Sem ele, o status é anunciado por um texto só para leitores de
 * tela dentro da etiqueta. Com ele, a etiqueta é descrita por esse elemento,
 * para não alterar o nome acessível do título em que estiver.
 */
export default function EtiquetaProtocolo({ tipo, protocolo, status, descricaoId, className }) {
  const rotulo = status ? rotuloStatus(tipo, status) : null
  return (
    <span
      title={rotulo ? `Status: ${rotulo}` : undefined}
      aria-describedby={descricaoId}
      className={cn(
        'inline-flex h-[30px] shrink-0 items-center rounded-l-[4px] pr-[18px] pl-[14px] font-mono text-[13px] leading-none font-semibold tracking-tight whitespace-nowrap [clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%)]',
        classesChevron(tipo, status),
        className,
      )}
    >
      {protocolo}
      {rotulo && !descricaoId && <span className="sr-only">, status {rotulo}</span>}
    </span>
  )
}
