import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { rotuloStatus } from '@/components/ui/statusApresentacao'
import { dataHora } from '@/features/triagem/regras'

/** Rótulos dos metadados da PA-14.4, na ordem de exibição. */
const METADADOS = [
  ['valoresAnteriores', 'Valores anteriores'],
  ['valoresNovos', 'Valores novos'],
  ['justificativa', 'Justificativa'],
  ['origemOperacao', 'Origem da operação'],
  ['registrosRelacionados', 'Registros relacionados'],
  ['detalhes', 'Detalhes'],
  ['efeitosDecorrentes', 'Efeitos decorrentes'],
]

/**
 * Detalhes de um evento da Auditoria, somente leitura (PA-14.5): mostra
 * apenas os metadados aplicáveis ao evento, sem editar nem excluir.
 */
export default function EventoModal({ evento, onClose }) {
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Detalhes do evento"
      description={evento.descricao}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Fechar detalhes
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="outline">{evento.modulo.nome}</Badge>
        <strong className="font-label text-label-lg font-semibold text-light-on-surface">
          {evento.tipo.nome}
        </strong>
        <Badge tone="neutral" icon="lock">
          Somente leitura
        </Badge>
      </div>
      <dl className="flex flex-col divide-y divide-light-outline-variant font-body text-body-sm text-light-on-surface">
        <Item rotulo="Data e hora">
          <span className="font-mono text-mono-sm">{dataHora(evento.data_hora)}</span>
        </Item>
        <Item rotulo="Responsável">{evento.usuario?.nome_completo ?? 'Sistema (automático)'}</Item>
        {evento.entidade?.rotulo && <Item rotulo="Registro afetado">{evento.entidade.rotulo}</Item>}
        {METADADOS.filter(([chave]) => evento.metadados[chave] != null).map(([chave, rotulo]) => (
          <Item key={chave} rotulo={rotulo}>
            <Valor valor={evento.metadados[chave]} modulo={evento.modulo.codigo} />
          </Item>
        ))}
      </dl>
    </Modal>
  )
}

function Item({ rotulo, children }) {
  return (
    <div className="grid grid-cols-1 gap-x-gutter-md gap-y-0.5 py-2.5 sm:grid-cols-[150px_1fr]">
      <dt className="text-light-on-surface-variant">{rotulo}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  )
}

/** Texto, lista ou pares rótulo → valor (status de Demanda com o rótulo oficial). */
function Valor({ valor, modulo }) {
  if (Array.isArray(valor)) {
    return (
      <ul className="list-disc pl-5">
        {valor.map((v) => (
          <li key={v}>{v}</li>
        ))}
      </ul>
    )
  }
  if (typeof valor !== 'object') return valor
  return (
    <dl className="flex flex-col gap-1">
      {Object.entries(valor).map(([rotulo, v]) => (
        <div key={rotulo} className="flex flex-wrap gap-x-2">
          <dt className="font-semibold">{rotulo}:</dt>
          <dd>{rotulo === 'Status' && modulo === 'demandas' ? rotuloStatus('demanda', v) : v}</dd>
        </div>
      ))}
    </dl>
  )
}
