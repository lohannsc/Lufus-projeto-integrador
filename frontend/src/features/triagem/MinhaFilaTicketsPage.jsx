import { useState } from 'react'
import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import FilterChips from '@/components/ui/FilterChips'
import StatusBadge from '@/components/ui/StatusBadge'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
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
          return <ListaTickets ativos={ativos} demandas={demandas.data} />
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

const TODOS = 'todos'

/**
 * Lista da Minha Fila em tabela (proposta v2 "Meus Tickets"): um único card
 * com filtros de status em chips e linhas com divisórias de 1px. Os status
 * dos chips são os presentes na própria fila (nenhum é inventado).
 */
function ListaTickets({ ativos, demandas }) {
  const [filtro, setFiltro] = useState(TODOS)
  const daFila = (ticket) => demandas.filter((d) => d.ticket.id_ticket === ticket.id_ticket)
  const status = [...new Set(ativos.map(nomeStatusTicket))]
  const visiveis = filtro === TODOS ? ativos : ativos.filter((t) => nomeStatusTicket(t) === filtro)
  return (
    <Card as="section" padding="none" aria-label="Minha fila de tickets" className="flex flex-col">
      <div className="border-b border-light-outline-variant px-gutter-lg py-gutter-md">
        <FilterChips
          label="Filtrar por status"
          value={filtro}
          onChange={setFiltro}
          items={[
            { value: TODOS, label: 'Todos', count: ativos.length },
            ...status.map((nome) => ({
              value: nome,
              label: nome,
              count: ativos.filter((t) => nomeStatusTicket(t) === nome).length,
            })),
          ]}
        />
      </div>
      <Table empilhar>
        <THead>
          <tr>
            <TH>Ticket</TH>
            <TH>Assunto</TH>
            <TH>Demandas</TH>
            <TH>Prioridade</TH>
            <TH>Status</TH>
            <TH>Ações</TH>
          </tr>
        </THead>
        <TBody>
          {visiveis.map((ticket) => (
            <LinhaTicket key={ticket.id_ticket} ticket={ticket} demandas={daFila(ticket)} />
          ))}
        </TBody>
      </Table>
    </Card>
  )
}

function LinhaTicket({ ticket, demandas }) {
  const situacao = acompanhamento(demandas)
  return (
    <TR aria-label={ticket.codigo}>
      <TD variant="mono" className="font-semibold text-light-primary">
        {ticket.codigo}
      </TD>
      <TD rotulo="Assunto">
        <span className="block font-body text-body-md text-light-on-surface">{ticket.assunto}</span>
        {/* Idade do registro (revisão do Lote 1). */}
        <span className="block font-body text-body-sm text-light-on-surface-variant">
          {ticket.nome_solicitante} · {textoIdade('Aberto', ticket.data_abertura)}
        </span>
      </TD>
      <TD rotulo="Demandas">
        <span className="block font-body text-body-sm text-light-on-surface">
          {detalheDemandas(demandas)}
        </span>
        <span className={cn('block font-label text-label-sm', TONS_RODAPE[situacao.tone])}>
          {situacao.texto}
        </span>
      </TD>
      <TD rotulo="Prioridade">
        <PrioridadeTicket ticket={ticket} />
      </TD>
      <TD rotulo="Status">
        {situacao.pronto ? (
          <Badge tone="success" dot>
            Pronto para encerrar
          </Badge>
        ) : (
          <StatusBadge type="ticket" value={nomeStatusTicket(ticket)} />
        )}
      </TD>
      <TD rotulo="Ações">
        <Button
          as={Link}
          to={caminhoTicket(ticket.id_ticket)}
          variant={situacao.acao.variant}
          size="sm"
          aria-label={`${situacao.acao.label} ${ticket.codigo}`}
        >
          {situacao.acao.label}
        </Button>
      </TD>
    </TR>
  )
}
