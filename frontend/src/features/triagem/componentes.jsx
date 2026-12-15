import { Link, useLocation } from 'react-router'
import Alert from '@/components/ui/Alert'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Spinner from '@/components/ui/Spinner'
import StatusBadge from '@/components/ui/StatusBadge'
import { Tab, TabList } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useAssumirTicket, useDemandas, useTickets } from '@/services/queries'
import { cn } from '@/lib/cn'
import {
  SEM_PRIORIDADE,
  podeAssumirTicket,
  podeOperarTriagem,
  prontosParaEncerrar,
  ticketFinalizado,
} from './regras'

/*
 * Peças compartilhadas pelas telas da Triagem (RN §3, §4.3 e §12.1).
 */

/** Sub-navegação da Central: Triagem e Monitoramento, Minha Fila, Validação, Fila Vencida e Finalização. */
export function TriagemNav() {
  const { user } = useSession()
  const { pathname } = useLocation()
  const operador = podeOperarTriagem(user)
  const todos = useTickets()
  const meus = useTickets({ responsavel: 'eu' })
  const validacao = useDemandas({ status: ['aguardando-validacao'] })
  const vencidas = useDemandas({ status: ['vencida'] })
  const validadas = useDemandas({ status: ['encerrada'] })

  const abas = [
    {
      to: PATHS.triagem,
      label: 'Triagem e Monitoramento',
      icon: 'inbox',
      total: todos.data?.length,
    },
    operador && {
      to: PATHS.triagemMinhaFila,
      label: 'Minha Fila de Tickets',
      icon: 'person',
      total: meus.data?.filter((t) => !ticketFinalizado(t)).length,
    },
    {
      to: PATHS.triagemValidacao,
      label: 'Validação de Demandas',
      icon: 'fact_check',
      total: validacao.data?.length,
    },
    {
      to: PATHS.triagemVencida,
      label: 'Fila Vencida',
      icon: 'timer_off',
      total: vencidas.data?.length,
    },
    {
      to: PATHS.triagemFinalizacao,
      label: 'Finalização',
      icon: 'assignment_turned_in',
      // Só os pendentes de encerramento.
      total: todos.data && validadas.data && prontosParaEncerrar(todos.data, validadas.data).length,
    },
  ].filter(Boolean)

  return (
    <TabList label="Seções da Triagem">
      {abas.map((aba) => (
        <Tab key={aba.to} as={Link} to={aba.to} icon={aba.icon} active={pathname === aba.to}>
          {aba.label}
          {aba.total != null && ` (${aba.total})`}
        </Tab>
      ))}
    </TabList>
  )
}

/** Página da Triagem: sub-navegação seguida do conteúdo. */
export function PaginaTriagem({ children, className }) {
  return (
    <div className={cn('flex flex-col gap-section', className)}>
      <TriagemNav />
      {children}
    </div>
  )
}

/**
 * Aguarda as consultas da tela: indicador de carregamento enquanto carregam e,
 * em caso de falha, o estado de erro de carregamento (ícone e cor de erro,
 * mensagem devolvida pela API, anúncio a leitores de tela e nova tentativa).
 */
export function AguardarConsultas({ queries, titulo, carregando, children }) {
  const falhas = queries.filter((q) => q.isError)
  if (falhas.length) {
    return (
      <Card padding="none">
        <EmptyState
          icon="error"
          tone="error"
          role="alert"
          title={titulo}
          description={falhas[0].error?.message ?? 'Tente novamente em instantes.'}
          action={
            <Button
              variant="secondary"
              icon="refresh"
              onClick={() => falhas.forEach((q) => q.refetch?.())}
            >
              Tentar novamente
            </Button>
          }
        />
      </Card>
    )
  }
  if (queries.some((q) => q.isPending)) {
    return (
      <div className="flex justify-center p-10 text-light-primary">
        <Spinner size={28} label={carregando} />
      </div>
    )
  }
  return children()
}

/**
 * Mensagem de erro de uma operação, dentro de modais e formulários.
 * Usa o alerta padronizado (ícone + cor de erro + anúncio imediato).
 */
export function ErroOperacao({ error, className }) {
  if (!error) return null
  return (
    <Alert tone="error" className={className}>
      {error.message ?? 'Não foi possível concluir a operação.'}
    </Alert>
  )
}

/** Linha rótulo/valor dos cards de resumo. */
export function LinhaResumo({ label, children, mono = false, data = false }) {
  return (
    <div className="flex items-center justify-between gap-gutter-md py-2.5">
      <dt className="font-body text-body-sm font-medium text-[#7a7382]">{label}</dt>
      <dd
        className={cn(
          'text-right font-semibold',
          mono
            ? 'font-mono text-mono-sm text-light-primary'
            : data
              ? 'font-mono text-mono-sm text-light-on-surface'
              : 'font-label text-label-md text-light-on-surface',
        )}
      >
        {children}
      </dd>
    </div>
  )
}

/**
 * Responsável pelo Ticket com o indicador "Em atendimento" (Documento Mestre
 * §7.5), ou "Sem responsável" quando não há responsável.
 */
export function ResponsavelTicket({ ticket }) {
  const responsavel = ticket.responsavel_triagem
  if (!responsavel) return <span className="text-light-on-surface-variant">Sem responsável</span>
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span>{responsavel.nome_completo}</span>
      <Badge tone="info">Em atendimento</Badge>
    </span>
  )
}

/**
 * Prioridade do Ticket, derivada da maior prioridade entre as Demandas e
 * calculada pela API; somente leitura. Sem Demandas: "Sem prioridade".
 */
export function PrioridadeTicket({ ticket }) {
  return (
    <StatusBadge
      type="prioridade"
      value={ticket.prioridade?.nome ?? SEM_PRIORIDADE}
      className="whitespace-nowrap"
    />
  )
}

/** Ação "Assumir Ticket", inclusive de Ticket já atribuído a outro atendente. */
export function AssumirTicketButton({ ticket, size = 'sm', variant = 'secondary' }) {
  const { user } = useSession()
  const toast = useToast()
  const assumir = useAssumirTicket()
  if (!podeAssumirTicket(user, ticket)) return null

  function assumirTicket() {
    assumir.mutate(ticket.id_ticket, {
      onSuccess: () => toast(`${ticket.codigo} assumido. Você é o Responsável pelo Ticket.`),
      onError: (erro) => toast(erro.message, { tone: 'error' }),
    })
  }

  return (
    <Button
      variant={variant}
      size={size}
      icon="person_add"
      loading={assumir.isPending}
      onClick={assumirTicket}
      aria-label={`Assumir Ticket ${ticket.codigo}`}
      className="whitespace-nowrap"
    >
      Assumir Ticket
    </Button>
  )
}
