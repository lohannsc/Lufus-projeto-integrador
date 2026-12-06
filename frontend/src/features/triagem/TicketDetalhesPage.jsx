import { useState } from 'react'
import { Link, useParams } from 'react-router'
import Badge from '@/components/ui/Badge'
import Breadcrumb from '@/components/ui/Breadcrumb'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import Input from '@/components/ui/Input'
import ProgressBar from '@/components/ui/ProgressBar'
import StatusBadge from '@/components/ui/StatusBadge'
import { useToast } from '@/components/ui/toast-context'
import { PATHS, caminhoTicket, caminhoValidacao } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useAssentamentoTicket, useTicket } from '@/services/queries'
import { dataRelativa, textoPrazo } from '@/features/visao-geral/indicadores'
import { cn } from '@/lib/cn'
import AcompanharDemandaModal from './AcompanharDemandaModal'
import { AguardarConsultas, ErroOperacao, LinhaResumo } from './componentes'
import { podeOperarTriagem, ticketFinalizado } from './regras'
import NovaDemandaModal from './NovaDemandaModal'
import { CancelarTicketModal, EncerrarTicketModal } from './TicketAcoesModais'

/*
 * Detalhes do Ticket (detalhes_do_ticket_lufus_helpdesk; RN §3).
 * - E-mail original do solicitante, preservado (RN §3.1).
 * - Demandas derivadas, com equipe, prioridade, responsável, status e SLA
 *   próprios; criação/encaminhamento pelo botão "Nova demanda".
 * - Assentamentos do Ticket, imutáveis e separados dos da Demanda (RN §4.2).
 * - Resumo e regras de encerramento/cancelamento (RN §3.4 e §3.6).
 * Título, status e ações ficam no cabeçalho da página (TicketCabecalho e
 * TicketAcoes), como no protótipo.
 */

const idDaRota = (params) => Number(params.idTicket)

/** Encerramento liberado: há Demandas e todas estão encerradas (validadas). */
const prontoParaEncerrar = (ticket) =>
  ticket.total_demandas > 0 && ticket.demandas_encerradas === ticket.total_demandas

// Cabeçalho -----------------------------------------------------------------

export function TicketCabecalho() {
  const ticket = useTicket(idDaRota(useParams())).data
  return (
    <div className="flex flex-col gap-1">
      <Breadcrumb
        back={{ label: 'Triagem', to: PATHS.triagem, as: Link }}
        current={ticket?.codigo ?? 'Ticket'}
        mono
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="font-headline text-headline-md text-light-on-surface">
          {ticket ? `${ticket.codigo} — ${ticket.assunto}` : 'Detalhes do Ticket'}
        </h1>
        {ticket && <StatusBadge type="ticket" value={ticket.status.nome} />}
      </div>
    </div>
  )
}

export function TicketAcoes() {
  const { user } = useSession()
  const ticket = useTicket(idDaRota(useParams())).data
  const [aberto, setAberto] = useState(null)
  if (!ticket || !podeOperarTriagem(user) || ticketFinalizado(ticket)) return null

  const comDemandas = ticket.total_demandas > 0
  const pendentes = ticket.total_demandas - ticket.demandas_encerradas
  const encerrarBloqueado = comDemandas && pendentes > 0
  const fechar = () => setAberto(null)

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        disabled={comDemandas}
        title={
          comDemandas
            ? 'Não é possível cancelar um ticket com demanda já encaminhada para equipe'
            : undefined
        }
        onClick={() => setAberto('cancelar')}
      >
        Cancelar ticket
      </Button>
      <Button
        size="sm"
        disabled={encerrarBloqueado}
        title={
          encerrarBloqueado
            ? `Aguardando a validação de ${pendentes} ${pendentes === 1 ? 'demanda' : 'demandas'} para encerrar o ticket`
            : undefined
        }
        onClick={() => setAberto('encerrar')}
      >
        Encerrar ticket
      </Button>
      {aberto === 'cancelar' && <CancelarTicketModal ticket={ticket} open onClose={fechar} />}
      {aberto === 'encerrar' && <EncerrarTicketModal ticket={ticket} open onClose={fechar} />}
    </>
  )
}

// Página ------------------------------------------------------------------

export default function TicketDetalhesPage() {
  const ticket = useTicket(idDaRota(useParams()))
  return (
    <AguardarConsultas
      queries={[ticket]}
      titulo="Não foi possível abrir o ticket"
      carregando="Carregando o ticket"
    >
      {() => <Conteudo ticket={ticket.data} />}
    </AguardarConsultas>
  )
}

function Conteudo({ ticket }) {
  const { user } = useSession()
  const operador = podeOperarTriagem(user) && !ticketFinalizado(ticket)

  return (
    <div className="grid grid-cols-1 items-start gap-section xl:grid-cols-12">
      <div className="flex flex-col gap-section xl:col-span-8">
        <EmailSolicitante ticket={ticket} />
        <DemandasDerivadas ticket={ticket} operador={operador} />
        <Assentamentos ticket={ticket} operador={operador} />
      </div>
      <div className="flex flex-col gap-section xl:col-span-4">
        <ResumoTicket ticket={ticket} />
        <RegrasTicket ticket={ticket} />
      </div>
    </div>
  )
}

function EmailSolicitante({ ticket }) {
  const [original, ...posteriores] = ticket.mensagens
  return (
    <Card
      aria-label="Mensagem original recebida por e-mail"
      className="flex flex-col gap-gutter-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-md">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface">E-mail do solicitante</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            De: {ticket.nome_solicitante} ({ticket.email_solicitante}) ·{' '}
            {dataRelativa(ticket.data_abertura)}
          </p>
        </div>
        <Badge tone="neutral">Canal: E-mail</Badge>
      </div>
      <p className="font-body text-body-md whitespace-pre-line text-light-on-surface">
        {original?.conteudo ?? ticket.descricao_inicial}
      </p>
      {posteriores.length > 0 && (
        <ul className="flex flex-col gap-gutter-sm border-t border-light-outline-variant pt-gutter-md">
          {posteriores.map((mensagem) => (
            <li key={mensagem.id_mensagem} className="rounded bg-light-surface-container-low p-3">
              <p className="font-label text-label-sm text-light-on-surface-variant">
                {mensagem.direcao === 'SAIDA'
                  ? `Comunicação registrada pela Central para ${mensagem.destinatario}`
                  : `Mensagem recebida de ${mensagem.remetente}`}{' '}
                · {dataRelativa(mensagem.data_criacao)}
              </p>
              <p className="font-body text-body-sm whitespace-pre-line text-light-on-surface">
                {mensagem.conteudo}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function DemandasDerivadas({ ticket, operador }) {
  const [novaAberta, setNovaAberta] = useState(false)
  const [acompanhar, setAcompanhar] = useState(null)

  return (
    <Card aria-label="Demandas vinculadas ao ticket" className="flex flex-col gap-gutter-md">
      <CardHeader
        title={`Demandas derivadas (${ticket.demandas.length})`}
        subtitle="Cada demanda possui equipe, prioridade, responsável e SLA próprios."
        action={
          operador && (
            <Button variant="gradient" icon="add" onClick={() => setNovaAberta(true)}>
              Nova demanda
            </Button>
          )
        }
      />
      {ticket.demandas.length ? (
        <ul className="divide-y divide-light-outline-variant">
          {ticket.demandas.map((demanda) => (
            <ItemDemanda
              key={demanda.id_demanda}
              demanda={demanda}
              operador={operador}
              onAcompanhar={() => setAcompanhar(demanda.id_demanda)}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded bg-light-surface-container-low px-3.5 py-3 font-body text-body-sm text-light-on-surface-variant">
          {operador
            ? 'Nenhuma demanda criada. Analise o e-mail e crie uma demanda para cada necessidade identificada.'
            : 'Nenhuma demanda criada para este ticket.'}
        </p>
      )}
      {novaAberta && <NovaDemandaModal ticket={ticket} open onClose={() => setNovaAberta(false)} />}
      {acompanhar != null && (
        <AcompanharDemandaModal idDemanda={acompanhar} onClose={() => setAcompanhar(null)} />
      )}
    </Card>
  )
}

function ItemDemanda({ demanda, operador, onAcompanhar }) {
  const status = demanda.status.codigo
  const encerrada = status === 'encerrada'
  const responsavel = demanda.responsavel?.nome_completo
  const pessoa =
    status === 'aguardando-validacao'
      ? `Concluída por ${responsavel}`
      : responsavel
        ? `Atendente: ${responsavel}`
        : 'Aguardando atendente'
  const tomSla = { vencido: 'text-light-error', proximo: 'text-light-warning' }[
    demanda.sla.situacao
  ]

  return (
    <li className="flex flex-wrap items-center justify-between gap-gutter-md py-3 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-mono-sm text-light-primary">{demanda.codigo}</span>
          <StatusBadge type="demanda" value={demanda.status.nome} />
          <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
        </div>
        <p className="mt-1 font-title text-title-md text-light-on-surface">{demanda.titulo}</p>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Equipe: {demanda.equipe.nome} · {pessoa}
          {!encerrada && (
            <>
              {' · '}
              <span className={cn(tomSla)}>SLA: {textoPrazo(demanda.sla)}</span>
            </>
          )}
        </p>
      </div>
      {operador && status === 'aguardando-validacao' ? (
        <Button
          as={Link}
          to={caminhoValidacao(demanda.id_demanda)}
          size="sm"
          aria-label={`Validar demanda ${demanda.codigo}`}
        >
          Validar demanda
        </Button>
      ) : (
        <Button variant="link" onClick={onAcompanhar} aria-label={`Acompanhar ${demanda.codigo}`}>
          Acompanhar
        </Button>
      )}
    </li>
  )
}

function Assentamentos({ ticket, operador }) {
  const toast = useToast()
  const registrar = useAssentamentoTicket()
  const [conteudo, setConteudo] = useState('')

  function enviar(event) {
    event.preventDefault()
    if (!conteudo.trim()) return
    registrar.mutate(
      { id: ticket.id_ticket, conteudo: conteudo.trim() },
      {
        onSuccess: () => {
          setConteudo('')
          toast('Assentamento registrado no ticket.')
        },
      },
    )
  }

  return (
    <Card aria-label="Assentamentos do ticket" className="flex flex-col gap-gutter-md">
      <h2 className="font-title text-title-lg text-light-on-surface">
        Assentamentos do ticket (imutáveis)
      </h2>
      {ticket.assentamentos.length ? (
        <ul className="flex flex-col gap-gutter-sm">
          {ticket.assentamentos.map((a) => (
            <li
              key={a.id_assentamento}
              className="rounded border border-light-outline-variant bg-light-surface-container-low p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-md text-light-on-surface">
                  {a.autor?.nome_completo ?? 'Sistema'}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {dataRelativa(a.data_criacao)}
                </span>
              </div>
              <p className="mt-1 font-body text-body-sm whitespace-pre-line text-light-on-surface">
                {a.conteudo}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Nenhum assentamento registrado no ticket.
        </p>
      )}
      {operador && (
        <form onSubmit={enviar} className="flex flex-col gap-gutter-sm sm:flex-row">
          <Input
            value={conteudo}
            onChange={(event) => setConteudo(event.target.value)}
            placeholder="Registrar novo assentamento no ticket (não editável após envio)..."
            aria-label="Novo assentamento do ticket"
            size="sm"
          />
          <Button
            type="submit"
            loading={registrar.isPending}
            disabled={!conteudo.trim()}
            className="shrink-0"
          >
            Registrar
          </Button>
        </form>
      )}
      <ErroOperacao error={registrar.error} />
    </Card>
  )
}

function ResumoTicket({ ticket }) {
  const total = ticket.total_demandas
  const progresso = total ? Math.round((ticket.demandas_encerradas / total) * 100) : 0
  return (
    <Card aria-label="Dados do ticket" className="flex flex-col gap-gutter-sm">
      <h2 className="font-title text-title-lg text-light-on-surface">Resumo do ticket</h2>
      <dl className="divide-y divide-light-outline-variant">
        <LinhaResumo label="Código" mono>
          {ticket.codigo}
        </LinhaResumo>
        <LinhaResumo label="Responsável Triagem">
          {ticket.responsavel_triagem?.nome_completo ?? 'Não atribuído'}
        </LinhaResumo>
        <LinhaResumo label="Demandas validadas">
          {ticket.demandas_encerradas} de {total}
        </LinhaResumo>
        <LinhaResumo label="Abertura">{dataRelativa(ticket.data_abertura)}</LinhaResumo>
        {ticket.data_encerramento && (
          <LinhaResumo
            label={ticket.status.codigo === 'cancelado' ? 'Cancelamento' : 'Encerramento'}
          >
            {dataRelativa(ticket.data_encerramento)}
          </LinhaResumo>
        )}
        {ticket.ticket_anterior && (
          <LinhaResumo label="Ticket anterior" mono>
            <Link to={caminhoTicket(ticket.ticket_anterior.id_ticket)} className="underline">
              {ticket.ticket_anterior.codigo}
            </Link>
          </LinhaResumo>
        )}
      </dl>
      <div className="flex flex-col gap-1.5 pt-1">
        <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface">
          <span>Progresso para encerramento</span>
          <span className="tabular-nums">{progresso}%</span>
        </div>
        <ProgressBar value={progresso} size="sm" label="Progresso para encerramento" />
      </div>
    </Card>
  )
}

/** Situação das regras de cancelamento e encerramento deste Ticket. */
function regrasDo(ticket) {
  if (ticketFinalizado(ticket)) {
    return [
      ticket.status.codigo === 'cancelado'
        ? 'O ticket foi cancelado e não pode ser reaberto.'
        : 'O ticket foi encerrado e não pode ser reaberto.',
      'Novas mensagens do solicitante ficam registradas no histórico deste ticket; uma nova solicitação gera outro ticket.',
    ]
  }
  const total = ticket.total_demandas
  if (!total) {
    return [
      'O cancelamento é permitido enquanto nenhuma demanda for encaminhada e exige justificativa.',
      'Sem demandas, o encerramento exige o registro do motivo.',
    ]
  }
  return [
    'O cancelamento está bloqueado porque já existem demandas encaminhadas para equipes.',
    prontoParaEncerrar(ticket)
      ? 'Todas as demandas foram concluídas e validadas: o ticket pode ser encerrado.'
      : `O encerramento será liberado quando ${
          total === 1
            ? 'a demanda estiver concluída e validada'
            : `todas as ${total} demandas estiverem concluídas e validadas`
        }.`,
  ]
}

function RegrasTicket({ ticket }) {
  return (
    <section
      aria-label="Regras deste ticket"
      className="flex flex-col gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low p-section"
    >
      <h2 className="flex items-center gap-2 font-title text-title-lg text-light-on-surface">
        <Icon name="info" className="text-light-primary" />
        Regras deste ticket
      </h2>
      {regrasDo(ticket).map((regra) => (
        <p key={regra} className="font-body text-body-sm text-light-on-surface-variant">
          {regra}
        </p>
      ))}
    </section>
  )
}
