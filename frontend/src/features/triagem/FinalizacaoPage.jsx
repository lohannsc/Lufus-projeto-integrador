import { useState } from 'react'
import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { DadoCard, ZonaCabecalho, ZonaCorpo, ZonaRodape } from '@/components/ui/Card'
import { CARD_TRES_ZONAS } from '@/components/ui/cardPadrao'
import EmptyState from '@/components/ui/EmptyState'
import FilterChips from '@/components/ui/FilterChips'
import StatusBadge from '@/components/ui/StatusBadge'
import { caminhoTicket } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useDemandas, useTickets } from '@/services/queries'
import { comStatus, nosUltimosDias, plural } from '@/features/visao-geral/indicadores'
import { AguardarConsultas, PaginaTriagem, PrioridadeTicket } from './componentes'
import { EncerrarTicketModal } from './TicketAcoesModais'
import { dataHora, nomeStatusTicket, podeFinalizarTicket, prontosParaEncerrar } from './regras'

/*
 * Finalização (5ª aba da Triagem): Tickets em aberto com pelo menos uma Demanda
 * e todas elas Validadas, à espera do encerramento formal. O encerramento usa o
 * mesmo modal e as mesmas regras dos Detalhes do Ticket (PA-1.5 e PA-3.7) e é
 * definitivo: Ticket encerrado não reabre. "Encerrados recentemente" mostra os
 * dos últimos 30 dias, só para consulta.
 */

const DIAS_RECENTES = 30

const VAZIO = {
  prontos: {
    icon: 'task_alt',
    title: 'Nenhum ticket pronto para encerrar',
    description: 'Os tickets aparecem aqui quando todas as suas demandas são validadas.',
  },
  encerrados: {
    icon: 'inbox',
    title: 'Nenhum ticket encerrado recentemente',
    description: `Os tickets encerrados nos últimos ${DIAS_RECENTES} dias aparecem aqui.`,
  },
}

export default function FinalizacaoPage() {
  const tickets = useTickets()
  const validadas = useDemandas({ status: ['encerrada'] })
  return (
    <PaginaTriagem>
      <AguardarConsultas
        queries={[tickets, validadas]}
        titulo="Não foi possível carregar a finalização"
        carregando="Carregando os tickets prontos para encerrar"
      >
        {() => <Finalizacao tickets={tickets.data} validadas={validadas.data} />}
      </AguardarConsultas>
    </PaginaTriagem>
  )
}

function Finalizacao({ tickets, validadas }) {
  const [filtro, setFiltro] = useState('prontos')
  // O modal fica aqui: ao encerrar, o card sai da lista antes da confirmação.
  const [encerrando, setEncerrando] = useState(null)
  const listas = {
    prontos: prontosParaEncerrar(tickets, validadas),
    encerrados: nosUltimosDias(
      comStatus(tickets, 'encerrado'),
      'data_encerramento',
      DIAS_RECENTES,
    ).sort((a, b) => b.data_encerramento.localeCompare(a.data_encerramento)),
  }
  const visiveis = listas[filtro]

  return (
    <Card aria-label="Finalização" padding="md" className="flex flex-col gap-gutter-lg">
      <FilterChips
        label="Situação do encerramento"
        value={filtro}
        onChange={setFiltro}
        items={[
          { value: 'prontos', label: 'Prontos para encerrar', count: listas.prontos.length },
          {
            value: 'encerrados',
            label: 'Encerrados recentemente',
            count: listas.encerrados.length,
          },
        ]}
      />
      {visiveis.length ? (
        <ul
          aria-label={filtro === 'prontos' ? 'Tickets prontos para encerrar' : 'Tickets encerrados'}
          className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 xl:grid-cols-3"
        >
          {visiveis.map((ticket) => (
            <CardFinalizacao
              key={ticket.id_ticket}
              ticket={ticket}
              onEncerrar={filtro === 'prontos' ? () => setEncerrando(ticket) : null}
            />
          ))}
        </ul>
      ) : (
        <EmptyState {...VAZIO[filtro]} />
      )}
      {encerrando && (
        <EncerrarTicketModal ticket={encerrando} open onClose={() => setEncerrando(null)} />
      )}
    </Card>
  )
}

function CardFinalizacao({ ticket, onEncerrar }) {
  const { user } = useSession()
  return (
    <li>
      <Card as="article" aria-label={ticket.codigo} className={CARD_TRES_ZONAS}>
        <ZonaCabecalho>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-mono text-mono-sm font-semibold text-light-primary">
              {ticket.codigo}
            </span>
            <h2 className="font-title text-title-lg text-light-on-surface">{ticket.assunto}</h2>
          </div>
          <StatusBadge type="ticket" value={nomeStatusTicket(ticket)} />
        </ZonaCabecalho>
        <ZonaCorpo as="dl" className="grid grid-cols-1 content-start gap-gutter-md sm:grid-cols-2">
          <DadoCard rotulo="Solicitante">{ticket.nome_solicitante}</DadoCard>
          <DadoCard rotulo="Responsável">
            {ticket.responsavel_triagem?.nome_completo ?? 'Sem responsável'}
          </DadoCard>
          <DadoCard rotulo="Demandas">
            {onEncerrar
              ? plural(ticket.total_demandas, 'validada')
              : plural(ticket.total_demandas, 'demanda')}
          </DadoCard>
          <DadoCard rotulo="Prioridade">
            <PrioridadeTicket ticket={ticket} />
          </DadoCard>
        </ZonaCorpo>
        <ZonaRodape>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            {onEncerrar ? 'Aberto em ' : 'Encerrado em '}
            <span className="font-mono text-mono-sm">
              {dataHora(onEncerrar ? ticket.data_abertura : ticket.data_encerramento)}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-gutter-md">
            <Button
              as={Link}
              to={caminhoTicket(ticket.id_ticket)}
              variant="link"
              aria-label={`Ver detalhes de ${ticket.codigo}`}
            >
              Ver detalhes
            </Button>
            {onEncerrar && podeFinalizarTicket(user) && (
              <Button
                size="sm"
                onClick={onEncerrar}
                aria-label={`Encerrar ticket ${ticket.codigo}`}
              >
                Encerrar ticket
              </Button>
            )}
          </span>
        </ZonaRodape>
      </Card>
    </li>
  )
}
