import Alert from '@/components/ui/Alert'
import Badge from '@/components/ui/Badge'
import { FieldError } from '@/components/ui/Field'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import ProgressBar from '@/components/ui/ProgressBar'
import Spinner from '@/components/ui/Spinner'
import StatusBadge from '@/components/ui/StatusBadge'
import { useToast } from '@/components/ui/toast-context'
import {
  DEMANDA_STATUS_TONE,
  PRIORIDADE_TONE,
  SITUACAO_TONE,
  TICKET_STATUS_TONE,
} from '@/components/ui/statusTones'
import CatalogSection, { Caption, Specimen } from '../CatalogSection'

const tones = ['success', 'warning', 'info', 'error', 'primary', 'neutral', 'outline']
const provisional = ['Pendente em atendimento', 'Crítica']

function StatusRow({ title, type, map }) {
  return (
    <div className="flex flex-col gap-2">
      <Caption>{title}</Caption>
      <div className="flex flex-wrap items-center gap-2">
        {Object.keys(map).map((value) => (
          <span key={value} className="inline-flex items-center gap-1">
            <StatusBadge type={type} value={value} />
            {provisional.includes(value) && (
              <span className="font-label text-label-sm text-light-warning">*</span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function FeedbackSection() {
  const toast = useToast()

  return (
    <CatalogSection
      id="feedback"
      title="Badges, status e feedback"
      description="Tons extraídos dos protótipos. Os status seguem a Especificação v1.1 (§6.2) e as prioridades as Regras de Negócio (§6)."
    >
      <Specimen title="Tons de badge">
        {tones.map((tone) => (
          <Badge key={tone} tone={tone}>
            {tone}
          </Badge>
        ))}
        <Badge tone="warning" icon="warning">
          Com ícone
        </Badge>
      </Specimen>

      <Specimen
        title="Status e prioridades"
        note="* Sem referência nos protótipos: tom provisório, igual ao do item mais próximo."
        className="flex flex-col items-start gap-4"
      >
        <StatusRow title="Ticket" type="ticket" map={TICKET_STATUS_TONE} />
        <StatusRow title="Demanda" type="demanda" map={DEMANDA_STATUS_TONE} />
        <StatusRow title="Prioridade" type="prioridade" map={PRIORIDADE_TONE} />
        <StatusRow title="Situação de cadastro" type="situacao" map={SITUACAO_TONE} />
      </Specimen>

      <Specimen title="Barras de progresso" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Caption>SLA dentro do prazo · 75%</Caption>
          <ProgressBar value={75} label="SLA da fila" />
        </div>
        <div className="flex flex-col gap-2">
          <Caption>Alerta de aproximação · 84%</Caption>
          <ProgressBar value={84} tone="error" size="sm" label="SLA consumido" />
        </div>
        <div className="flex flex-col gap-2">
          <Caption>success · 95%</Caption>
          <ProgressBar value={95} tone="success" size="sm" label="Exemplo" />
        </div>
        <div className="flex flex-col gap-2">
          <Caption>secondary · 40%</Caption>
          <ProgressBar value={40} tone="secondary" size="sm" label="Exemplo" />
        </div>
      </Specimen>

      <Specimen title="Carregamento e notificações">
        <Spinner />
        <Spinner size={24} className="text-light-primary" />
        <Button variant="secondary" onClick={() => toast('Ação concluída.')}>
          Notificação de sucesso
        </Button>
        <Button
          variant="secondary"
          onClick={() => toast('Não foi possível concluir a ação.', { tone: 'error' })}
        >
          Notificação de erro
        </Button>
        <Button
          variant="secondary"
          onClick={() => toast('Revise os dados antes de continuar.', { tone: 'warning' })}
        >
          Notificação de atenção
        </Button>
        <Button
          variant="secondary"
          onClick={() => toast('Dados simulados nesta demonstração.', { tone: 'info' })}
        >
          Notificação informativa
        </Button>
      </Specimen>

      <Specimen
        title="Alertas e validação"
        note="Estados semânticos: success (verde), error (vermelho), warning (âmbar, token oficial) e info. Sempre com texto e ícone."
        className="flex flex-col items-stretch gap-3"
      >
        <Alert tone="success">Operação concluída.</Alert>
        <Alert tone="error">Não foi possível concluir a operação.</Alert>
        <Alert tone="warning">Atenção necessária antes de continuar.</Alert>
        <Alert tone="info" title="Informação">
          Orientação sobre o uso da tela.
        </Alert>
        <FieldError>Informe a justificativa para continuar.</FieldError>
      </Specimen>

      <Specimen title="Estado vazio" className="block">
        <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
          <EmptyState
            title="Nenhum registro encontrado"
            description="Ajuste o filtro ou os termos da busca."
          />
        </div>
        <div className="mt-4 rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
          <EmptyState
            icon="error"
            tone="error"
            title="Falha ao carregar"
            description="Mensagem devolvida pela API, com a opção de tentar novamente."
            action={
              <Button variant="secondary" size="sm" icon="refresh">
                Tentar novamente
              </Button>
            }
          />
        </div>
      </Specimen>
    </CatalogSection>
  )
}
