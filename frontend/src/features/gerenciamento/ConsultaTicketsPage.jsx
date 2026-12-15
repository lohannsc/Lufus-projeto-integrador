import { useState } from 'react'
import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { DadoCard, ZonaCabecalho, ZonaCorpo, ZonaRodape } from '@/components/ui/Card'
import { CARD_TRES_ZONAS } from '@/components/ui/cardPadrao'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import StatusBadge from '@/components/ui/StatusBadge'
import { caminhoTicketPara } from '@/app/access'
import { useSession } from '@/app/session/session-context'
import { plural } from '@/features/visao-geral/indicadores'
import { PrioridadeTicket } from '@/features/triagem/componentes'
import { BarraLista, Busca } from './componentes'
import { contem } from './regras'
import {
  FILTRO_SEM_STATUS,
  SEM_STATUS,
  codigoFiltroTicket,
  dataHora,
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
 * Aba "Tickets" da Consulta (Sitemap v1.1): busca, filtros de status e
 * prioridade e grade de cards no padrão dos Departamentos, com todos os Tickets.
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
    <Card aria-label="Tickets" padding="md" className="flex flex-col gap-gutter-lg">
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
      {visiveis.length ? (
        <>
          <ul
            aria-label="Tickets encontrados"
            className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 xl:grid-cols-3"
          >
            {visiveis.map((ticket) => (
              <CardTicket key={ticket.id_ticket} ticket={ticket} />
            ))}
          </ul>
          <p className="font-label text-label-sm text-light-on-surface-variant">
            Mostrando {visiveis.length} de {plural(tickets.length, 'ticket')}
          </p>
        </>
      ) : (
        <EmptyState
          icon={tickets.length ? 'search_off' : 'inbox'}
          title={tickets.length ? 'Nenhum ticket encontrado' : 'Nenhum ticket registrado'}
          description={
            tickets.length
              ? 'Ajuste a busca ou os filtros.'
              : 'Os tickets recebidos pela Central aparecem aqui.'
          }
        />
      )}
    </Card>
  )
}

function CardTicket({ ticket }) {
  const { user } = useSession()
  return (
    <li>
      <Card as="article" aria-label={ticket.codigo} className={CARD_TRES_ZONAS}>
        <ZonaCabecalho>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-mono text-mono-sm font-semibold text-light-primary">
              {ticket.codigo}
            </span>
            <h2 className="font-title text-title-lg break-words text-light-on-surface">
              {ticket.assunto}
            </h2>
          </div>
          <StatusBadge type="ticket" value={nomeStatusTicket(ticket)} />
        </ZonaCabecalho>
        <ZonaCorpo as="dl" className="grid grid-cols-1 content-start gap-gutter-md sm:grid-cols-2">
          <DadoCard rotulo="Solicitante">{ticket.nome_solicitante}</DadoCard>
          <DadoCard rotulo="Responsável">
            {ticket.responsavel_triagem?.nome_completo ?? 'Sem responsável'}
          </DadoCard>
          <DadoCard rotulo="Demandas">
            {ticket.total_demandas ? plural(ticket.total_demandas, 'demanda') : 'Nenhuma'}
          </DadoCard>
          <DadoCard rotulo="Prioridade">
            <PrioridadeTicket ticket={ticket} />
          </DadoCard>
        </ZonaCorpo>
        <ZonaRodape>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Aberto em{' '}
            <span className="font-mono text-mono-sm">{dataHora(ticket.data_abertura)}</span>
          </span>
          <Button
            as={Link}
            to={caminhoTicketPara(user, ticket.id_ticket)}
            variant="link"
            iconEnd="arrow_forward"
            aria-label={`Ver detalhes de ${ticket.codigo}`}
          >
            Ver detalhes
          </Button>
        </ZonaRodape>
      </Card>
    </li>
  )
}
