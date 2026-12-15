import { useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  AbasAtendimento,
  AreaTrabalho,
  CampoAtendimento,
  ColunaRegistros,
  ColunaVazia,
  ListaHistorico,
  PainelAtendimento,
  RegistroHistorico,
} from '@/components/layout/AreaTrabalho'
import CabecalhoDetalhes from '@/components/layout/CabecalhoDetalhes'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import ProgressBar from '@/components/ui/ProgressBar'
import StatusBadge from '@/components/ui/StatusBadge'
import { useToast } from '@/components/ui/toast-context'
import { PATHS, caminhoValidacao } from '@/app/paths'
import { canAccessArea } from '@/app/access'
import { useSession } from '@/app/session/session-context'
import {
  useAssentamentoTicket,
  useEncaminharDemandaParaEquipe,
  useTicket,
} from '@/services/queries'
import { dataRelativa, textoPrazoRestante } from '@/features/visao-geral/indicadores'
import { cn } from '@/lib/cn'
import AcompanharDemandaModal from './AcompanharDemandaModal'
import {
  AguardarConsultas,
  AssumirTicketButton,
  ErroOperacao,
  LinhaResumo,
  PrioridadeTicket,
  ResponsavelTicket,
} from './componentes'
import { CancelarDemandaModal } from './ModaisDemandaCentral'
import {
  aguardaEncaminhamento,
  dataHora,
  nomeStatusTicket,
  podeCriarDemanda,
  podeFinalizarTicket,
  podeOperarTriagem,
  ticketFinalizado,
} from './regras'
import LinkTicket from './LinkTicket'
import NovaDemandaModal from './NovaDemandaModal'
import { CancelarTicketModal, EncerrarTicketModal } from './TicketAcoesModais'

/*
 * Detalhes do Ticket (detalhes_do_ticket_lufus_helpdesk; RN §3).
 * - E-mail original do solicitante, preservado (RN §3.1).
 * - Demandas criadas, com equipe, prioridade, responsável, status e SLA
 *   próprios; criação/encaminhamento pelo botão "Criar demanda".
 * - Assentamentos do Ticket, imutáveis e separados dos da Demanda (RN §4.2).
 * - Resumo e regras de encerramento/cancelamento (RN §3.4 e §3.6).
 * Título, status, ações, dados do ticket e solicitação original ficam no
 * cabeçalho em três níveis (TicketCabecalho, com TicketAcoes no nível 1).
 */

const idDaRota = (params) => Number(params.idTicket)

// Cabeçalho -----------------------------------------------------------------

/*
 * Cabeçalho em três níveis (CabecalhoDetalhes): chevron TK, assunto, status e
 * ações (nível 1); solicitante, responsável, prioridade, demandas validadas,
 * abertura, encerramento/cancelamento e ticket anterior (nível 2); solicitação
 * original recebida por e-mail (nível 3). As mensagens posteriores ficam na
 * seção de comunicações da página.
 */
/** Código do Ticket na localização da barra superior. */
export function TicketLocalizacao() {
  const ticket = useTicket(idDaRota(useParams())).data
  if (!ticket) return 'Ticket'
  return <span className="font-mono text-mono-sm font-semibold">{ticket.codigo}</span>
}

export function TicketCabecalho({ acoes }) {
  const ticket = useTicket(idDaRota(useParams())).data
  const { user } = useSession()
  const voltar = canAccessArea(user, 'triagem')
    ? { label: 'Triagem', to: PATHS.triagem }
    : { label: 'Consulta', to: PATHS.consultaTickets }
  if (!ticket) {
    return <CabecalhoDetalhes voltar={voltar} atual="Ticket" titulo="Detalhes do Ticket" />
  }
  const status = nomeStatusTicket(ticket)
  const [original] = ticket.mensagens
  return (
    <CabecalhoDetalhes
      voltar={voltar}
      atual={ticket.codigo}
      atualMono
      protocolo={{ tipo: 'ticket', codigo: ticket.codigo, status }}
      titulo={ticket.assunto}
      status={{ tipo: 'ticket', nome: status }}
      acoes={acoes}
      metadados={{ rotulo: 'Dados do ticket', itens: metadadosDoTicket(ticket) }}
      descricao={{
        rotulo: 'Mensagem original recebida por e-mail',
        titulo: 'Solicitação original',
        icone: 'mail',
        meta: (
          <>
            <span>
              Recebida de {ticket.email_solicitante} · {dataRelativa(ticket.data_abertura)}
            </span>
            <Badge tone="neutral">Canal: E-mail</Badge>
          </>
        ),
        conteudo: original?.conteudo ?? ticket.descricao_inicial,
      }}
    />
  )
}
TicketCabecalho.integraAcoes = true

function metadadosDoTicket(ticket) {
  const total = ticket.total_demandas
  const validadas = demandasValidadas(ticket)
  const progresso = total ? Math.round((validadas / total) * 100) : 0
  return [
    { rotulo: 'Solicitante', valor: ticket.nome_solicitante },
    { rotulo: 'Responsável pelo Ticket', valor: <ResponsavelTicket ticket={ticket} /> },
    { rotulo: 'Prioridade', valor: <PrioridadeTicket ticket={ticket} /> },
    {
      rotulo: 'Demandas validadas',
      valor: (
        <span className="flex flex-col gap-1">
          <span>
            {validadas} de {total}{' '}
            <span className="font-label text-label-md text-light-on-surface-variant">
              ({progresso}%)
            </span>
          </span>
          <ProgressBar value={progresso} size="sm" label="Progresso para encerramento" />
        </span>
      ),
    },
    { rotulo: 'Abertura', mono: true, valor: dataRelativa(ticket.data_abertura) },
    ticket.data_encerramento && {
      rotulo: ticket.status?.codigo === 'cancelado' ? 'Cancelamento' : 'Encerramento',
      mono: true,
      valor: dataRelativa(ticket.data_encerramento),
    },
    ticket.ticket_anterior && {
      rotulo: 'Ticket anterior',
      mono: true,
      valor: <LinkTicket ticket={ticket.ticket_anterior} className="underline" />,
    },
  ]
}

/**
 * Demandas validadas pela Central (código interno `encerrada`, exibido como
 * "Validada").
 */
const demandasValidadas = (ticket) =>
  ticket.demandas.filter((d) => d.status.codigo === 'encerrada').length

/**
 * Mesma regra da API (mocks/domain/tickets.js, encerrarTicket; PA-1.5): todas
 * as Demandas validadas ou canceladas, inclusive todas canceladas. Devolve o
 * motivo do bloqueio, ou null quando o encerramento está liberado.
 */
function bloqueioEncerramento(ticket) {
  if (!ticket.demandas.length) return null
  const emAberto = ticket.demandas.filter(
    (d) => !['encerrada', 'cancelado'].includes(d.status.codigo),
  ).length
  if (emAberto) {
    return `Aguardando ${emAberto} ${emAberto === 1 ? 'demanda' : 'demandas'} ser validada ou cancelada para encerrar o ticket`
  }
  return null
}

/** PA-3.8: o cancelamento só é permitido enquanto nenhuma Demanda foi encaminhada. */
const temDemandaEncaminhada = (ticket) => ticket.demandas.some((d) => !aguardaEncaminhamento(d))

export function TicketAcoes() {
  const { user } = useSession()
  const ticket = useTicket(idDaRota(useParams())).data
  const [aberto, setAberto] = useState(null)
  if (!ticket || ticketFinalizado(ticket)) return null
  if (!podeOperarTriagem(user) && !podeFinalizarTicket(user)) return null

  const encaminhadas = temDemandaEncaminhada(ticket)
  const bloqueio = bloqueioEncerramento(ticket)
  const fechar = () => setAberto(null)

  return (
    <>
      <AssumirTicketButton ticket={ticket} size="md" />
      <Button
        variant="secondary"
        disabled={encaminhadas}
        title={
          encaminhadas
            ? 'Não é possível cancelar um ticket com demanda já encaminhada para equipe'
            : undefined
        }
        onClick={() => setAberto('cancelar')}
      >
        Cancelar ticket
      </Button>
      {/* Encerramento sempre por ação explícita, nunca automático (PA-3.7). */}
      <Button
        disabled={bloqueio != null}
        title={bloqueio ?? undefined}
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

/*
 * Área de trabalho inferior (Fase 3), simétrica aos Detalhes da Demanda:
 * - esquerda: "Registre seu atendimento" (assentamento do Ticket) e histórico
 *   em balões; comunicações posteriores; responsáveis e regras do Ticket;
 * - direita: coluna integrada "Demandas criadas", com "Criar demanda" (Ticket
 *   atual já vinculado) e o progresso de validação das Demandas.
 */
function Conteudo({ ticket }) {
  const { user } = useSession()
  const operador = podeOperarTriagem(user) && !ticketFinalizado(ticket)
  // PA-3.4: encaminhamento explícito pelas mesmas funções que criam Demanda.
  const encaminha = podeCriarDemanda(user) && !ticketFinalizado(ticket)

  return (
    <AreaTrabalho>
      {/* Proposta v2: "Atividade" (assentamentos e comunicações) | "Detalhes". */}
      <AbasAtendimento
        rotulo="Abas do ticket"
        atividade={
          <div className="flex min-w-0 flex-col gap-gutter-lg">
            {/* Ticket finalizado: o aviso de "não pode ser reaberto" fica à vista. */}
            {ticketFinalizado(ticket) && <RegrasTicket ticket={ticket} />}
            <Assentamentos ticket={ticket} operador={operador} />
            <ComunicacoesPosteriores ticket={ticket} />
          </div>
        }
        detalhes={
          <div className="flex min-w-0 flex-col gap-gutter-lg">
            <HistoricoResponsaveis ticket={ticket} />
            {!ticketFinalizado(ticket) && <RegrasTicket ticket={ticket} />}
          </div>
        }
      />
      <DemandasCriadas ticket={ticket} operador={operador} encaminha={encaminha} />
    </AreaTrabalho>
  )
}

/** Mensagens posteriores à solicitação original (que fica no nível 3 do cabeçalho). */
function ComunicacoesPosteriores({ ticket }) {
  const posteriores = ticket.mensagens.slice(1)
  if (!posteriores.length) return null
  return (
    <PainelAtendimento
      rotulo="Comunicações do ticket"
      titulo={`Comunicações posteriores (${posteriores.length})`}
    >
      <ListaHistorico rotulo="Comunicações posteriores">
        {posteriores.map((mensagem) => {
          const saida = mensagem.direcao === 'SAIDA'
          return (
            <RegistroHistorico
              key={mensagem.id_mensagem}
              icone={saida ? 'outgoing_mail' : 'mail'}
              autor={saida ? 'Central' : 'Solicitante'}
              meta={
                saida
                  ? `Comunicação registrada pela Central para ${mensagem.destinatario}`
                  : `Mensagem recebida de ${mensagem.remetente}`
              }
              data={dataRelativa(mensagem.data_criacao)}
            >
              {mensagem.conteudo}
            </RegistroHistorico>
          )
        })}
      </ListaHistorico>
    </PainelAtendimento>
  )
}

const recentesPrimeiro = (demandas) =>
  [...demandas].sort((a, b) => (b.data_criacao ?? '').localeCompare(a.data_criacao ?? ''))

function DemandasCriadas({ ticket, operador, encaminha }) {
  const [novaAberta, setNovaAberta] = useState(false)
  const [acompanhar, setAcompanhar] = useState(null)
  const total = ticket.demandas.length
  const validadas = demandasValidadas(ticket)
  const progresso = total ? Math.round((validadas / total) * 100) : 0

  return (
    <ColunaRegistros
      rotulo="Demandas vinculadas ao ticket"
      titulo="Demandas criadas"
      contagem={`${validadas} / ${total}`}
      adicionar={
        operador && {
          rotulo: 'Criar demanda',
          rotuloAcessivel: 'Criar demanda',
          onClick: () => setNovaAberta(true),
        }
      }
      progresso={{
        rotulo: 'Demandas validadas',
        valor: progresso,
        texto: `${validadas} de ${total}`,
      }}
    >
      {total ? (
        <ul className="flex flex-col gap-[10px]">
          {recentesPrimeiro(ticket.demandas).map((demanda) => (
            <ItemDemanda
              key={demanda.id_demanda}
              demanda={demanda}
              operador={operador}
              encaminha={encaminha}
              onAcompanhar={() => setAcompanhar(demanda.id_demanda)}
            />
          ))}
        </ul>
      ) : (
        <ColunaVazia>
          {operador
            ? 'Nenhuma demanda criada. Analise o e-mail e crie uma demanda para cada necessidade identificada.'
            : 'Nenhuma demanda criada para este ticket.'}
        </ColunaVazia>
      )}
      {novaAberta && <NovaDemandaModal ticket={ticket} open onClose={() => setNovaAberta(false)} />}
      {acompanhar != null && (
        <AcompanharDemandaModal idDemanda={acompanhar} onClose={() => setAcompanhar(null)} />
      )}
    </ColunaRegistros>
  )
}

function ItemDemanda({ demanda, operador, encaminha, onAcompanhar }) {
  const toast = useToast()
  const encaminhar = useEncaminharDemandaParaEquipe()
  const [cancelando, setCancelando] = useState(false)
  const status = demanda.status.codigo
  const finalizada = ['encerrada', 'cancelado'].includes(status)
  const naoEncaminhada = aguardaEncaminhamento(demanda) && !finalizada
  const responsavel = demanda.responsavel?.nome_completo
  const pessoa = naoEncaminhada
    ? 'Aguardando encaminhamento'
    : status === 'aguardando-validacao'
      ? responsavel
        ? `Concluída por ${responsavel}`
        : 'Sem responsável'
      : status === 'vencida'
        ? `Responsável anterior: ${demanda.responsavel_anterior?.nome_completo ?? 'Sem responsável'}`
        : responsavel
          ? `Atendente: ${responsavel}`
          : 'Sem responsável'
  const tomSla = { vencido: 'text-light-error', proximo: 'text-light-warning' }[
    demanda.sla.situacao
  ]

  return (
    <li className="flex flex-col gap-1 rounded-md border border-[#eae4ee] bg-light-surface-container-lowest px-3 py-2">
      <p
        title={demanda.titulo}
        className="truncate font-body text-body-sm font-medium text-light-on-surface"
      >
        {demanda.titulo}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-mono-sm font-semibold text-light-primary">
          {demanda.codigo}
        </span>
        <StatusBadge type="demanda" value={demanda.status.nome} />
        <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
      </div>
      <p className="truncate font-label text-badge text-light-on-surface-variant" title={pessoa}>
        {demanda.equipe.nome} · {pessoa}
      </p>
      {/* Prazo próprio de cada Demanda; não há prazo geral do Ticket. */}
      {!finalizada && (
        <p className={cn('font-label text-badge text-light-on-surface-variant', tomSla)}>
          {textoPrazoRestante(demanda.sla)}
        </p>
      )}
      <ErroOperacao error={encaminhar.error} />
      <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
        {encaminha && naoEncaminhada && (
          <Button
            variant="link"
            loading={encaminhar.isPending}
            onClick={() =>
              encaminhar.mutate(demanda.id_demanda, {
                onSuccess: (atualizada) =>
                  toast(`${atualizada.codigo} encaminhada para ${atualizada.equipe.nome}.`),
              })
            }
            aria-label={`Encaminhar demanda ${demanda.codigo}`}
          >
            Encaminhar
          </Button>
        )}
        {operador && !finalizada && (
          <Button
            variant="link-muted"
            onClick={() => setCancelando(true)}
            aria-label={`Cancelar demanda ${demanda.codigo}`}
          >
            Cancelar
          </Button>
        )}
        {operador && status === 'aguardando-validacao' ? (
          <Button
            as={Link}
            to={caminhoValidacao(demanda.id_demanda)}
            variant="link"
            aria-label={`Validar demanda ${demanda.codigo}`}
          >
            Validar
          </Button>
        ) : (
          <Button variant="link" onClick={onAcompanhar} aria-label={`Acompanhar ${demanda.codigo}`}>
            Acompanhar
          </Button>
        )}
      </div>
      {cancelando && (
        <CancelarDemandaModal demanda={demanda} onClose={() => setCancelando(false)} />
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

  const lista = [...ticket.assentamentos].reverse()

  return (
    <PainelAtendimento rotulo="Assentamentos do ticket">
      {operador && (
        <CampoAtendimento
          rotulo="Novo assentamento do ticket"
          value={conteudo}
          onChange={(event) => setConteudo(event.target.value)}
          onSubmit={enviar}
          pending={registrar.isPending}
        />
      )}
      <ErroOperacao error={registrar.error} />
      <div className="flex flex-col gap-gutter-md border-t border-[#eae4ee] pt-gutter-md">
        <h3 className="font-title text-title-md text-light-on-surface">
          Histórico (assentamentos imutáveis)
        </h3>
        {lista.length ? (
          <ListaHistorico rotulo="Assentamentos registrados">
            {lista.map((a) => (
              <RegistroHistorico
                key={a.id_assentamento}
                tipo={a.autor ? 'usuario' : 'sistema'}
                autor={a.autor?.nome_completo}
                data={dataRelativa(a.data_criacao)}
              >
                {a.conteudo}
              </RegistroHistorico>
            ))}
          </ListaHistorico>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Nenhum assentamento registrado no ticket.
          </p>
        )}
      </div>
    </PainelAtendimento>
  )
}

/** Histórico de Responsáveis pelo Ticket, do mais recente ao mais antigo (DM §7.5). */
function HistoricoResponsaveis({ ticket }) {
  const registros = [...ticket.responsaveis].reverse()
  return (
    <section aria-label="Histórico de responsáveis" className="flex flex-col gap-gutter-sm">
      <h2 className="font-title text-title-md text-light-on-surface">Histórico de responsáveis</h2>
      {registros.length ? (
        <ol className="flex flex-col divide-y divide-light-outline-variant font-body text-body-sm">
          {registros.map((r) => (
            <li key={r.id_atribuicao_ticket} className="flex flex-col gap-0.5 py-2">
              <span className="flex flex-wrap items-center gap-1.5 text-light-on-surface">
                {r.usuario?.nome_completo ?? 'Sem responsável'}
                {r.data_fim == null && <Badge tone="info">Atual</Badge>}
              </span>
              <span className="text-light-on-surface-variant">
                {r.data_fim == null
                  ? `Desde ${dataHora(r.data_atribuicao)}`
                  : `${dataHora(r.data_atribuicao)} até ${dataHora(r.data_fim)}`}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Nenhum atendente assumiu este ticket.
        </p>
      )}
    </section>
  )
}

/** Situação das regras de cancelamento e encerramento deste Ticket. */
function regrasDo(ticket) {
  if (ticketFinalizado(ticket)) {
    return [
      ticket.status?.codigo === 'cancelado'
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
    temDemandaEncaminhada(ticket)
      ? 'O cancelamento direto está bloqueado porque já existem demandas encaminhadas para equipes.'
      : 'Nenhuma demanda foi encaminhada: o cancelamento é permitido, com justificativa, e cancela também as demandas ainda não encaminhadas.',
    bloqueioEncerramento(ticket) == null
      ? 'Todas as demandas foram validadas ou canceladas: o ticket pode ser encerrado.'
      : `O encerramento será liberado quando ${
          total === 1
            ? 'a demanda estiver validada ou cancelada'
            : `todas as ${total} demandas estiverem validadas ou canceladas`
        }.`,
    'O ticket não é encerrado nem cancelado automaticamente: com todas as demandas finalizadas, ele fica Em validação até o encerramento pela Central de Triagem ou pelo Gerente.',
  ]
}

function RegrasTicket({ ticket }) {
  return (
    <section
      aria-label="Regras deste ticket"
      className="flex flex-col gap-gutter-sm border-t border-[#eae4ee] pt-gutter-md"
    >
      <h2 className="flex items-center gap-2 font-title text-title-md text-light-on-surface">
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
