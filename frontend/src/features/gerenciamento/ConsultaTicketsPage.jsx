import { useState } from 'react'
import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { caminhoTicketPara } from '@/app/access'
import { useSession } from '@/app/session/session-context'
import { comStatus, noMesCorrente, plural, textoIdade } from '@/features/visao-geral/indicadores'
import { PrioridadeTicket } from '@/features/triagem/componentes'
import { BarraLista, Busca } from './componentes'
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
 * As operações sobre o Ticket continuam na Central de Triagem: "Ver detalhes"
 * abre a página do Ticket, onde as ações aparecem apenas para a Triagem.
 */

const TODOS = ''

/**
 * Aba "Tickets" da Consulta (Sitemap v1.1): indicadores, busca e filtros de
 * status e prioridade. `tickets` já vem no escopo do usuário.
 */
export function ConsultaTicketsConteudo({ tickets, status, prioridades }) {
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState(TODOS)
  const [prioridade, setPrioridade] = useState(TODOS)
  const visiveis = tickets
    .filter((t) => filtro === TODOS || codigoFiltroTicket(t) === filtro)
    .filter((t) => prioridade === TODOS || t.prioridade?.codigo === prioridade)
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
        <StatCard label="Na fila" value={comStatus(tickets, 'na-fila').length} />
        <StatCard label="Em andamento" value={comStatus(tickets, 'em-andamento').length} />
        <StatCard label="Encerrados" value={comStatus(tickets, 'encerrado').length} />
      </section>

      <Card as="section" aria-label="Tickets" padding="none" className="flex flex-col">
        {/* Título da lista com contagem (as abas ficam no topo da página). */}
        <header className="flex items-center justify-between gap-gutter-md border-b border-light-outline-variant px-gutter-xl py-gutter-md">
          <h2 className="flex items-center gap-2 font-title text-title-lg text-light-on-surface">
            Todos os tickets
            <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
              {tickets.length}
            </span>
          </h2>
        </header>
        <div className="p-gutter-xl">
          <BarraLista
            acao={
              <div className="flex w-full flex-wrap gap-gutter-sm sm:w-auto">
                <div className="w-full sm:w-48">
                  <Select
                    size="sm"
                    aria-label="Filtrar por prioridade"
                    value={prioridade}
                    onChange={(event) => setPrioridade(event.target.value)}
                  >
                    <option value={TODOS}>Todas as prioridades</option>
                    {prioridades.map((p) => (
                      <option key={p.codigo} value={p.codigo}>
                        {p.nome}
                      </option>
                    ))}
                  </Select>
                </div>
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
          <>
            <TabelaTickets tickets={visiveis} />
            <p className="border-t border-light-outline-variant px-gutter-xl py-gutter-md font-label text-label-sm text-light-on-surface-variant">
              Mostrando {visiveis.length} de {plural(tickets.length, 'ticket')}
            </p>
          </>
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
  const { user } = useSession()
  return (
    <Table aria-label="Tickets encontrados">
      <THead>
        <tr>
          <TH>Código</TH>
          <TH>Assunto</TH>
          <TH>Solicitante</TH>
          <TH>Atendente</TH>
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
              {ticket.responsavel_triagem?.nome_completo ?? (
                <span className="text-light-on-surface-variant">Sem responsável</span>
              )}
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
                to={caminhoTicketPara(user, ticket.id_ticket)}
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
