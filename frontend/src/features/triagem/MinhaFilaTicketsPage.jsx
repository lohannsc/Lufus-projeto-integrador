import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import StatusBadge from '@/components/ui/StatusBadge'
import { caminhoTicket } from '@/app/paths'
import { useDemandas, useTickets } from '@/services/queries'
import { plural, textoIdade } from '@/features/visao-geral/indicadores'
import { cn } from '@/lib/cn'
import { AguardarConsultas, PaginaTriagem, PrioridadeTicket } from './componentes'
import { BotaoNovaDemanda } from './NovaDemandaModal'
import { nomeStatusTicket, ticketFinalizado } from './regras'

/*
 * Minha Fila de Tickets (minha_fila_de_tickets_lufus_helpdesk).
 * Tickets sob responsabilidade do usuário na Central que ainda não foram
 * encerrados nem cancelados: a Triagem acompanha o Ticket após distribuir as
 * Demandas até a validação final (RN §3.4).
 *
 * O rodapé de cada card resume o acompanhamento: sem Demandas, Demandas em
 * alerta/atraso de SLA ou em validação, ou todas finalizadas (pronto
 * para encerrar, como no protótipo): o encerramento é sempre ação da Triagem.
 */

export default function MinhaFilaTicketsPage() {
  const tickets = useTickets({ responsavel: 'eu' })
  const demandas = useDemandas()

  return (
    <PaginaTriagem>
      {/* Criação de Demanda com pré-seleção do Ticket relacionado (Triagem). */}
      <div className="flex justify-end">
        <BotaoNovaDemanda />
      </div>
      <AguardarConsultas
        queries={[tickets, demandas]}
        titulo="Não foi possível carregar a sua fila"
        carregando="Carregando a sua fila de tickets"
      >
        {() => {
          const ativos = tickets.data.filter((t) => !ticketFinalizado(t))
          if (!ativos.length) {
            return (
              <Card padding="none">
                <EmptyState
                  icon="inbox"
                  title="Nenhum ticket na sua fila"
                  description="Os tickets sob o seu acompanhamento aparecem aqui até o encerramento."
                />
              </Card>
            )
          }
          return (
            <section
              aria-label="Cards da minha fila de tickets"
              className="grid grid-cols-1 items-stretch gap-section md:grid-cols-2 xl:grid-cols-3"
            >
              {ativos.map((ticket) => (
                <CardTicket
                  key={ticket.id_ticket}
                  ticket={ticket}
                  demandas={demandas.data.filter((d) => d.ticket.id_ticket === ticket.id_ticket)}
                />
              ))}
            </section>
          )
        }}
      </AguardarConsultas>
    </PaginaTriagem>
  )
}

/** Situação do acompanhamento exibida no rodapé do card. */
function acompanhamento(demandas) {
  const contar = (codigo) => demandas.filter((d) => d.status.codigo === codigo).length
  const ativas = demandas.filter((d) => !['encerrada', 'cancelado'].includes(d.status.codigo))

  if (!demandas.length) {
    return {
      texto: 'Aguardando encaminhamento',
      tone: 'muted',
      acao: { label: 'Encaminhar', variant: 'secondary' },
    }
  }
  if (!ativas.length) {
    return {
      texto: 'Todas finalizadas',
      tone: 'success',
      pronto: true,
      acao: { label: 'Encerrar', variant: 'primary' },
    }
  }
  const vencidas = ativas.filter((d) => d.sla.situacao === 'vencido')
  const proximas = ativas.filter((d) => d.sla.situacao === 'proximo')
  const validar = contar('aguardando-validacao')
  const gerenciar = { label: 'Gerenciar', variant: 'primary' }
  if (vencidas.length) {
    return {
      texto: `${plural(vencidas.length, 'demanda')} com SLA vencido`,
      tone: 'error',
      acao: gerenciar,
    }
  }
  if (proximas.length) {
    return {
      texto:
        proximas.length === 1
          ? '1 demanda próxima do vencimento'
          : `${proximas.length} demandas próximas do vencimento`,
      tone: 'warning',
      acao: gerenciar,
    }
  }
  if (validar) {
    return { texto: `${plural(validar, 'demanda')} para validar`, tone: 'primary', acao: gerenciar }
  }
  return { texto: 'Demandas dentro do prazo', tone: 'muted', acao: gerenciar }
}

const TONS_RODAPE = {
  muted: 'text-light-on-surface-variant',
  success: 'text-light-success',
  warning: 'text-light-warning',
  error: 'text-light-error',
  primary: 'text-light-primary',
}

function detalheDemandas(demandas) {
  if (!demandas.length) return 'nenhuma demanda criada'
  const total = plural(demandas.length, 'demanda')
  const validar = demandas.filter((d) => d.status.codigo === 'aguardando-validacao').length
  // Encerradas e canceladas: ambas passaram pela Central.
  const validadas = demandas.filter((d) =>
    ['encerrada', 'cancelado'].includes(d.status.codigo),
  ).length
  if (validadas === demandas.length) return `${validadas}/${demandas.length} validadas`
  return validar ? `${total} (${validar} em validação)` : total
}

function CardTicket({ ticket, demandas }) {
  const situacao = acompanhamento(demandas)
  return (
    <Card as="article" aria-label={ticket.codigo} className="flex flex-col gap-gutter-md">
      <div className="flex items-start justify-between gap-gutter-sm">
        <span className="font-mono text-mono-sm font-semibold text-light-primary">
          {ticket.codigo}
        </span>
        <span className="flex flex-wrap justify-end gap-1.5">
          <PrioridadeTicket ticket={ticket} />
          {situacao.pronto ? (
            <Badge tone="success">Pronto para encerrar</Badge>
          ) : (
            <StatusBadge type="ticket" value={nomeStatusTicket(ticket)} />
          )}
        </span>
      </div>
      <div className="flex-1">
        <h2 className="font-title text-title-lg text-light-on-surface">{ticket.assunto}</h2>
        <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
          {ticket.nome_solicitante} · {detalheDemandas(demandas)}
        </p>
        {/* Card do Ticket: somente a idade do registro (revisão do Lote 1). */}
        <p className="font-body text-body-sm text-light-on-surface-variant">
          {textoIdade('Aberto', ticket.data_abertura)}
        </p>
      </div>
      <div className="flex items-center justify-between gap-gutter-sm border-t border-light-outline-variant pt-3">
        <span className={cn('font-label text-label-md', TONS_RODAPE[situacao.tone])}>
          {situacao.texto}
        </span>
        <Button
          as={Link}
          to={caminhoTicket(ticket.id_ticket)}
          variant={situacao.acao.variant}
          size="sm"
          aria-label={`${situacao.acao.label} ${ticket.codigo}`}
        >
          {situacao.acao.label}
        </Button>
      </div>
    </Card>
  )
}
