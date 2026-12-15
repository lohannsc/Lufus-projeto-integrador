import { useState } from 'react'
import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import FilterChips from '@/components/ui/FilterChips'
import Input from '@/components/ui/Input'
import StatusBadge from '@/components/ui/StatusBadge'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { caminhoTicket } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useReferencias, useTickets } from '@/services/queries'
import { textoIdade } from '@/features/visao-geral/indicadores'
import { cn } from '@/lib/cn'
import {
  AguardarConsultas,
  AssumirTicketButton,
  PaginaTriagem,
  PrioridadeTicket,
  ResponsavelTicket,
} from './componentes'
import {
  FILTRO_SEM_STATUS,
  SEM_STATUS,
  codigoFiltroTicket,
  nomeStatusTicket,
  podeOperarTriagem,
  resumoDemandas,
  ticketFinalizado,
} from './regras'

/*
 * Triagem e Monitoramento (triagem_e_monitoramento_de_tickets_lufus_helpdesk).
 * Consulta de todos os Tickets da Central com busca por código, assunto,
 * solicitante ou e-mail e filtro por status (nomes da Especificação §6.2).
 *
 * Fila compartilhada da Central (Documento Mestre §7.5): todos os Tickets ficam
 * visíveis, com o Responsável pelo Ticket e o indicador "Em atendimento"; o
 * Atendente de Triagem pode assumir qualquer Ticket não finalizado, inclusive
 * um já atribuído a outro atendente.
 *
 * A ação de cada linha leva aos Detalhes do Ticket, onde ocorrem a análise,
 * a criação/encaminhamento de Demandas e o encerramento. O rótulo acompanha
 * a etapa do Ticket, como no protótipo; para quem só consulta, "Consultar".
 */

const TODOS = 'todos'

/** Mesmos campos da busca da API (GET /tickets?busca). */
function correspondeBusca(ticket, termo) {
  if (!termo) return true
  const alvo = [ticket.codigo, ticket.assunto, ticket.nome_solicitante, ticket.email_solicitante]
    .join(' ')
    .toLocaleLowerCase('pt-BR')
  return alvo.includes(termo.toLocaleLowerCase('pt-BR'))
}

// Ticket Na fila aguarda a análise da Central (Documento Mestre §7.2). As ações
// das demais etapas dependem da matriz de precedência (PA-1): "Ver detalhes".
const ACAO_POR_STATUS = { 'na-fila': { label: 'Analisar', variant: 'primary' } }
const VER_DETALHES = { label: 'Ver detalhes', variant: 'secondary' }
const CONSULTAR = { label: 'Consultar', variant: 'secondary' }

export default function TriagemMonitoramentoPage() {
  const tickets = useTickets()
  const referencias = useReferencias()

  return (
    <PaginaTriagem>
      <AguardarConsultas
        queries={[tickets, referencias]}
        titulo="Não foi possível carregar os tickets"
        carregando="Carregando tickets"
      >
        {() => <Conteudo tickets={tickets.data} statusTicket={referencias.data.status_ticket} />}
      </AguardarConsultas>
    </PaginaTriagem>
  )
}

function Conteudo({ tickets, statusTicket }) {
  const { user } = useSession()
  const operador = podeOperarTriagem(user)
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState(TODOS)

  const encontrados = tickets.filter((t) => correspondeBusca(t, busca.trim()))
  const visiveis =
    status === TODOS ? encontrados : encontrados.filter((t) => codigoFiltroTicket(t) === status)
  const filtros = [
    { value: TODOS, label: 'Todos', count: encontrados.length },
    ...statusTicket
      .filter((s) => s.ativo)
      .map((s) => ({
        value: s.codigo,
        label: s.nome,
        count: encontrados.filter((t) => codigoFiltroTicket(t) === s.codigo).length,
      })),
    {
      value: FILTRO_SEM_STATUS,
      label: SEM_STATUS,
      count: encontrados.filter((t) => t.status == null).length,
    },
  ]

  return (
    <>
      <section
        aria-label="Filtros de tickets"
        className="flex flex-col gap-gutter-lg rounded-md border border-[#eae4ee] bg-light-surface-container-lowest p-4 shadow-card"
      >
        <div className="w-full max-w-sm">
          <Input
            type="search"
            icon="search"
            size="sm"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar por código, assunto ou e-mail..."
            aria-label="Buscar tickets"
          />
        </div>
        <FilterChips label="Status do ticket" items={filtros} value={status} onChange={setStatus} />
      </section>

      <Card as="section" padding="none" aria-label="Lista de tickets">
        {visiveis.length ? (
          <Table>
            <THead>
              <tr>
                <TH>Ticket</TH>
                {/* Cabeçalhos longos podem quebrar: a tabela cabe em 1280px. */}
                <TH className="whitespace-normal!">Assunto &amp; Solicitante (E-mail)</TH>
                <TH>Demandas</TH>
                <TH>Prioridade</TH>
                <TH className="whitespace-normal!">Responsável pelo Ticket</TH>
                <TH>Status</TH>
                <TH align="right">Ações</TH>
              </tr>
            </THead>
            <TBody>
              {visiveis.map((ticket) => (
                <LinhaTicket key={ticket.id_ticket} ticket={ticket} operador={operador} />
              ))}
            </TBody>
          </Table>
        ) : (
          <EmptyState
            title="Nenhum ticket encontrado"
            description={
              tickets.length
                ? 'Ajuste a busca ou o filtro de status para encontrar o ticket.'
                : 'Nenhum ticket foi recebido pela Central.'
            }
          />
        )}
      </Card>
    </>
  )
}

/** E-mail com ponto de quebra antes do "@" (mesmo texto, sem omitir nada). */
function EmailQuebravel({ email }) {
  const arroba = email?.indexOf('@') ?? -1
  if (arroba <= 0) return email ?? null
  return (
    <>
      {email.slice(0, arroba)}
      <wbr />
      {email.slice(arroba)}
    </>
  )
}

function LinhaTicket({ ticket, operador }) {
  const finalizado = ticketFinalizado(ticket)
  const acao =
    operador && !finalizado ? (ACAO_POR_STATUS[ticket.status?.codigo] ?? VER_DETALHES) : CONSULTAR

  return (
    <TR>
      <TD
        variant="mono"
        className={cn(
          'font-semibold',
          finalizado ? 'text-light-on-surface-variant' : 'text-light-primary',
        )}
      >
        {ticket.codigo}
      </TD>
      <TD className="min-w-44">
        <p className="font-title text-title-md text-light-on-surface">{ticket.assunto}</p>
        <p className="text-light-on-surface-variant">
          {/* Ponto de quebra antes do "@": o e-mail não alarga a coluna em 1280px. */}
          <EmailQuebravel email={ticket.email_solicitante} />
          {/* Lista de Tickets: dias corridos desde a criação. */}
          {' · '}
          {textoIdade('Aberto', ticket.data_abertura)}
        </p>
      </TD>
      <TD className="min-w-28">{resumoDemandas(ticket)}</TD>
      <TD>
        <PrioridadeTicket ticket={ticket} />
      </TD>
      <TD className="min-w-40">
        <ResponsavelTicket ticket={ticket} />
      </TD>
      <TD>
        <StatusBadge type="ticket" value={nomeStatusTicket(ticket)} className="whitespace-nowrap" />
      </TD>
      <TD align="right">
        <div className="flex flex-wrap items-center justify-end gap-gutter-sm min-[1400px]:flex-nowrap">
          <AssumirTicketButton ticket={ticket} />
          <Button
            as={Link}
            to={caminhoTicket(ticket.id_ticket)}
            variant={acao.variant}
            size="sm"
            aria-label={`${acao.label} ${ticket.codigo}`}
            className="whitespace-nowrap"
          >
            {acao.label}
          </Button>
        </div>
      </TD>
    </TR>
  )
}
