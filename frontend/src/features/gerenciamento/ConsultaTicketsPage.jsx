import { useState } from 'react'
import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { caminhoTicket } from '@/app/paths'
import { useReferencias, useTickets } from '@/services/queries'
import { comStatus, noMesCorrente, plural, textoIdade } from '@/features/visao-geral/indicadores'
import { AguardarConsultas, PrioridadeTicket } from '@/features/triagem/componentes'
import { BarraLista, Busca, PaginaGerenciamento } from './componentes'
import { contem } from './regras'
import {
  FILTRO_SEM_STATUS,
  SEM_STATUS,
  codigoFiltroTicket,
  nomeStatusTicket,
} from '@/features/triagem/regras'

/*
 * Gerenciamento — Consulta de Tickets (gerenciamento_consulta_de_tickets).
 * Acompanhamento gerencial, somente leitura, de todos os Tickets (GET /tickets).
 * As operações sobre o Ticket continuam na Central de Atendimento: "Ver detalhes"
 * abre a página do Ticket, onde as ações aparecem apenas para a Triagem.
 */

const TODOS = ''

export default function ConsultaTicketsPage() {
  const tickets = useTickets()
  const referencias = useReferencias()
  return (
    <PaginaGerenciamento>
      <AguardarConsultas
        queries={[tickets, referencias]}
        titulo="Não foi possível carregar os tickets"
        carregando="Carregando os tickets"
      >
        {() => <Consulta tickets={tickets.data} status={referencias.data.status_ticket} />}
      </AguardarConsultas>
    </PaginaGerenciamento>
  )
}

function Consulta({ tickets, status }) {
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState(TODOS)
  const visiveis = tickets
    .filter((t) => filtro === TODOS || codigoFiltroTicket(t) === filtro)
    .filter((t) => contem(busca, t.codigo, t.assunto, t.nome_solicitante, t.email_solicitante))

  return (
    <>
      <section
        aria-label="Indicadores de tickets"
        className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Total no mês"
          value={noMesCorrente(tickets, 'data_abertura').length}
          helper="Tickets abertos no mês corrente"
        />
        <StatCard
          label="Na fila"
          value={comStatus(tickets, 'na-fila').length}
          valueTone="warning"
        />
        <StatCard
          label="Em andamento"
          value={comStatus(tickets, 'em-andamento').length}
          valueTone="info"
        />
        <StatCard
          label="Encerrados"
          value={comStatus(tickets, 'encerrado').length}
          valueTone="success"
        />
      </section>

      <Card as="section" aria-label="Tickets" padding="none" className="flex flex-col">
        <div className="p-gutter-xl">
          <BarraLista
            acao={
              <div className="w-full sm:w-56">
                <Select
                  size="sm"
                  aria-label="Filtrar por status"
                  value={filtro}
                  onChange={(event) => setFiltro(event.target.value)}
                >
                  <option value={TODOS}>Todos os status</option>
                  {status.map((s) => (
                    <option key={s.codigo} value={s.codigo}>
                      {s.nome}
                    </option>
                  ))}
                  {/* Ticket sem status (NULL) também é filtrável (M-01). */}
                  <option value={FILTRO_SEM_STATUS}>{SEM_STATUS}</option>
                </Select>
              </div>
            }
          >
            <Busca
              label="Buscar tickets"
              placeholder="Buscar ticket por código, assunto ou solicitante..."
              value={busca}
              onChange={setBusca}
            />
          </BarraLista>
        </div>
        {visiveis.length ? (
          <TabelaTickets tickets={visiveis} />
        ) : (
          <EmptyState
            icon={tickets.length ? 'search_off' : 'inbox'}
            title={tickets.length ? 'Nenhum ticket encontrado' : 'Nenhum ticket registrado'}
            description={
              tickets.length
                ? 'Ajuste a busca ou o filtro de status.'
                : 'Os tickets recebidos pela Central aparecem aqui.'
            }
          />
        )}
      </Card>
    </>
  )
}

/**
 * E-mail do solicitante em texto secundário (não mono, que é mais largo), com
 * ponto de quebra antes do "@" para não alargar a coluna em telas de 1280px.
 */
function EmailQuebravel({ email }) {
  if (!email) return null
  const arroba = email.indexOf('@')
  return (
    <span className="block font-body text-body-sm text-light-on-surface-variant">
      {arroba > 0 ? (
        <>
          {email.slice(0, arroba)}
          <wbr />
          {email.slice(arroba)}
        </>
      ) : (
        email
      )}
    </span>
  )
}

function TabelaTickets({ tickets }) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>Código</TH>
          <TH>Assunto</TH>
          <TH>Solicitante</TH>
          <TH>Demandas</TH>
          <TH>Prioridade</TH>
          <TH>Status</TH>
          <TH align="right">Ações</TH>
        </tr>
      </THead>
      <TBody>
        {tickets.map((ticket) => (
          <TR key={ticket.id_ticket}>
            <TD variant="mono" className="font-semibold text-light-primary">
              {ticket.codigo}
            </TD>
            <TD className="min-w-52 text-body-md">
              {ticket.assunto}
              <span className="block text-body-sm text-light-on-surface-variant">
                {textoIdade('Aberto', ticket.data_abertura)}
              </span>
            </TD>
            <TD>
              <span className="block">{ticket.nome_solicitante}</span>
              <EmailQuebravel email={ticket.email_solicitante} />
            </TD>
            <TD className="whitespace-nowrap">
              {ticket.total_demandas ? (
                <>
                  <span className="block">{plural(ticket.total_demandas, 'demanda')}</span>
                  <span className="block text-light-on-surface-variant">
                    {plural(ticket.demandas_encerradas, 'encerrada')}
                  </span>
                </>
              ) : (
                'Nenhuma'
              )}
            </TD>
            <TD>
              <PrioridadeTicket ticket={ticket} />
            </TD>
            <TD>
              <StatusBadge type="ticket" value={nomeStatusTicket(ticket)} />
            </TD>
            <TD align="right">
              <Button
                as={Link}
                to={caminhoTicket(ticket.id_ticket)}
                variant="link"
                aria-label={`Ver detalhes de ${ticket.codigo}`}
              >
                Ver detalhes
              </Button>
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  )
}
