import { Link, useLocation } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { IconBubble } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Icon from '@/components/ui/Icon'
import IconButton from '@/components/ui/IconButton'
import StatusBadge from '@/components/ui/StatusBadge'
import { Tab, TabList } from '@/components/ui/Tabs'
import { PATHS, caminhoDemanda, caminhoTicket } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useDemanda, useDemandas, useReferencias } from '@/services/queries'
import { LinhaResumo } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { cn } from '@/lib/cn'
import { textoIdade } from '@/features/visao-geral/indicadores'
import AcoesDemanda, { AcoesRapidasSupervisor } from './AcoesDemanda'
import ChecklistDemanda from './ChecklistDemanda'
import { AbasHistorico, FormAssentamento, ListaAssentamentos } from './RegistrosDemanda'
import { atendeDemandas, estaEncerrada, textoSla } from './regras'

/*
 * Peças compartilhadas pelas telas de Demandas (demandas_minha_fila_de_demandas,
 * demandas_fila_geral_da_equipe e demandas_detalhes_da_demanda).
 */

/** Abas do módulo. Minha Fila só existe para quem atende Demandas (Técnico e Supervisor). */
export function DemandasNav() {
  const { user } = useSession()
  const { pathname } = useLocation()
  const atende = atendeDemandas(user)
  const minhas = useDemandas({ responsavel: 'eu' })
  const ativas = minhas.data?.filter((d) => !estaEncerrada(d)).length

  return (
    <TabList label="Seções de Demandas">
      {atende && (
        <Tab as={Link} to={PATHS.demandas} icon="person" active={pathname === PATHS.demandas}>
          Minha Fila de Demandas{ativas != null && ` (${ativas})`}
        </Tab>
      )}
      <Tab
        as={Link}
        to={PATHS.demandasEquipe}
        icon="groups"
        active={pathname === PATHS.demandasEquipe}
      >
        Atendimento em equipe
      </Tab>
    </TabList>
  )
}

// Indicador de prazo em pílula pastel (proposta v2 de badges e indicadores).
const TOM_SLA = {
  vencido: 'bg-light-error-container text-light-on-error-container',
  proximo: 'bg-light-warning-container text-light-on-warning-container',
  'no-prazo': 'bg-light-surface-container-high text-light-on-surface-variant',
}

export function Sla({ demanda, className }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 font-mono text-mono-sm font-semibold',
        ['encerrada', 'cancelado'].includes(demanda.status.codigo)
          ? TOM_SLA['no-prazo']
          : TOM_SLA[demanda.sla.situacao],
        className,
      )}
    >
      <Icon name="schedule" size={16} />
      {textoSla(demanda)}
    </span>
  )
}

/** Card das filas (grade). Selecionável: o painel abaixo mostra a Demanda escolhida. */
export function CardDemanda({ demanda, selecionada, onSelecionar, mostrarAtendente = false }) {
  return (
    <li>
      <Card
        as="button"
        type="button"
        padding="md"
        interactive
        selected={selecionada}
        aria-pressed={selecionada}
        aria-label={`${demanda.codigo} — ${demanda.titulo}`}
        onClick={onSelecionar}
        className="flex h-full w-full flex-col gap-gutter-md text-left"
      >
        <div className="flex w-full items-start justify-between gap-gutter-sm">
          <span
            className={cn(
              'font-title text-title-lg',
              selecionada ? 'text-light-primary' : 'text-light-on-surface',
            )}
          >
            {demanda.codigo}
          </span>
          <StatusBadge type="demanda" value={demanda.status.nome} className="whitespace-nowrap" />
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          {demanda.ticket.codigo} · {demanda.titulo}
        </p>
        <dl className="flex flex-1 flex-col gap-1 font-body text-body-sm text-light-on-surface-variant">
          <div>
            <dt className="inline">Serviço: </dt>
            <dd className="inline font-label text-light-on-surface">
              {demanda.servico?.nome ?? demanda.subcategoria.nome}
            </dd>
          </div>
          <div>
            <dt className="inline">Equipe: </dt>
            <dd className="inline font-label text-light-on-surface">{demanda.equipe.nome}</dd>
          </div>
          <div>
            <dt className="sr-only">Idade: </dt>
            <dd>{textoIdade('Criada', demanda.data_criacao)}</dd>
          </div>
          {mostrarAtendente && (
            <div>
              <dt className="inline">Atendente: </dt>
              <dd className="inline font-label text-light-on-surface">
                {demanda.responsavel?.nome_completo ?? 'Não atribuído'}
              </dd>
            </div>
          )}
        </dl>
        <div className="flex w-full items-center justify-between gap-gutter-sm border-t border-light-outline-variant pt-3">
          <Sla demanda={demanda} />
          <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
        </div>
      </Card>
      {/* Atalhos do Supervisor, fora do card (o card é um botão de seleção). */}
      <AcoesRapidasSupervisor demanda={demanda} />
    </li>
  )
}

/**
 * Painel da Demanda selecionada (abaixo da grade, como nos protótipos):
 * cabeçalho, ações compatíveis com o perfil, informações e descrição.
 */
export function PainelSelecionada({ demanda }) {
  return (
    <Card aria-label="Demanda selecionada" className="flex flex-col gap-gutter-lg">
      <div className="flex items-start gap-3">
        <IconBubble icon="description" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              {demanda.codigo}
            </h2>
            <StatusBadge type="demanda" value={demanda.status.nome} />
            <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">{demanda.titulo}</p>
        </div>
      </div>
      <AcoesDemanda demanda={demanda}>
        <Button
          as={Link}
          to={caminhoDemanda(demanda.id_demanda)}
          variant="secondary"
          size="sm"
          icon="open_in_new"
        >
          Abrir demanda
        </Button>
      </AcoesDemanda>
      <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
        <SubPainel icon="assignment" titulo="Informações da demanda">
          <dl className="divide-y divide-light-outline-variant">
            <LinhaResumo label="Ticket" mono>
              <Link to={caminhoTicket(demanda.ticket.id_ticket)} className="hover:underline">
                {demanda.ticket.codigo}
              </Link>
            </LinhaResumo>
            <LinhaResumo label="Equipe">{demanda.equipe.nome}</LinhaResumo>
            <LinhaResumo label="Atendente">
              {demanda.responsavel?.nome_completo ?? 'Não atribuído'}
            </LinhaResumo>
            <LinhaResumo label="Vencimento">{dataHora(demanda.sla.vencimento)}</LinhaResumo>
          </dl>
        </SubPainel>
        <SubPainel icon="description" titulo="Descrição">
          <p className="py-2.5 font-body text-body-sm whitespace-pre-line text-light-on-surface">
            {demanda.descricao ?? 'Sem descrição registrada.'}
          </p>
        </SubPainel>
      </div>
    </Card>
  )
}

function SubPainel({ icon, titulo, children }) {
  return (
    <section
      aria-label={titulo}
      className="overflow-hidden rounded-md border border-light-outline-variant"
    >
      <h3 className="flex items-center gap-2 border-b border-light-outline-variant bg-light-surface-container-low px-4 py-3 font-title text-title-md text-light-on-surface">
        <Icon name={icon} size={18} className="text-light-primary" />
        {titulo}
      </h3>
      <div className="px-4 py-1.5">{children}</div>
    </section>
  )
}

/** Linha do resumo lateral das filas (ícone, rótulo e quantidade). */
export function ItemResumo({ icon, label, valor, tone = 'default' }) {
  return (
    <div className="flex items-center justify-between gap-gutter-md py-1.5">
      <dt className="flex items-center gap-2 font-body text-body-sm text-light-on-surface-variant">
        <Icon name={icon} size={18} />
        {label}
      </dt>
      <dd
        className={cn(
          'font-title text-title-md tabular-nums',
          tone === 'error' ? 'text-light-error' : 'text-light-on-surface',
        )}
      >
        {valor}
      </dd>
    </div>
  )
}

/**
 * Card compacto do Atendimento em equipe (layout em dois painéis). Faixa superior com
 * o atendente responsável (rosa claro com atendente; cinza neutro sem
 * atendente, sempre com o texto) e, no corpo, somente
 * título, Ticket, prioridade e status — por texto, não apenas por cor.
 */
export function CardDemandaCompacto({ demanda, selecionada, onSelecionar }) {
  const atendente = demanda.responsavel?.nome_completo
  return (
    <li>
      <Card
        as="button"
        type="button"
        padding="none"
        interactive
        selected={selecionada}
        aria-pressed={selecionada}
        aria-label={`${demanda.codigo} — ${demanda.titulo}`}
        onClick={onSelecionar}
        className={cn(
          'flex w-full flex-col text-left shadow-sm hover:translate-y-0',
          selecionada && 'ring-2 ring-light-primary/15',
        )}
      >
        <span
          className={cn(
            'flex min-h-7 w-full items-center gap-1.5 border-b px-3 py-1 font-label text-label-sm',
            atendente
              ? 'border-light-primary/20 bg-brand-blush text-light-primary'
              : 'border-light-outline-variant bg-light-surface-container-high text-light-on-surface-variant',
          )}
        >
          <Icon name={atendente ? 'person' : 'person_off'} size={16} />
          <span className="truncate">{atendente ?? 'Sem atendente'}</span>
        </span>
        <span className="flex w-full flex-col gap-1.5 px-3 py-2.5">
          <span
            className={cn(
              'line-clamp-2 font-title text-title-md',
              selecionada ? 'text-light-primary' : 'text-light-on-surface',
            )}
          >
            {demanda.titulo}
          </span>
          <span className="flex w-full flex-wrap items-center justify-between gap-1.5">
            <span className="font-mono text-mono-sm font-semibold text-light-on-surface-variant">
              {demanda.codigo} · {demanda.ticket.codigo}
            </span>
            <span className="flex flex-wrap items-center gap-1.5">
              <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
              <StatusBadge
                type="demanda"
                value={demanda.status.nome}
                className="whitespace-nowrap"
              />
            </span>
          </span>
        </span>
      </Card>
      <AcoesRapidasSupervisor demanda={demanda} />
    </li>
  )
}

/**
 * Painel "Em atendimento" da Fila da equipe. O título identifica o painel; o
 * status real da Demanda aparece no badge. Cabeçalho: nome da Demanda em
 * destaque com a identificação (Demanda e Ticket) à direita; status e
 * prioridade na linha de baixo. Duas colunas internas (container query,
 * empilhadas quando o painel é estreito):
 * - esquerda: novo assentamento, assentamentos anteriores e histórico;
 * - direita: Checklist (o mesmo componente dos Detalhes da Demanda), no topo,
 *   e informações e descrição da Demanda.
 * O ícone de expandir abre os Detalhes da Demanda (mesma rota de "Abrir demanda").
 */
export function PainelEmAtendimento({ demanda, className }) {
  return (
    <Card
      aria-label="Demanda selecionada"
      className={cn('@container/painel flex min-w-0 flex-col gap-gutter-lg', className)}
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="flex items-center gap-2 font-title text-title-lg text-light-on-surface">
          <Icon name="support_agent" className="text-light-primary" />
          Em atendimento
        </h2>
        {demanda && (
          <IconButton
            as={Link}
            to={caminhoDemanda(demanda.id_demanda)}
            icon="open_in_full"
            label="Expandir demanda"
            variant="outline"
          />
        )}
      </div>
      {demanda ? (
        <ConteudoEmAtendimento demanda={demanda} />
      ) : (
        <EmptyState
          icon="touch_app"
          title="Nenhuma demanda selecionada"
          description="Selecione uma demanda na fila para ver os detalhes e as ações."
        />
      )}
    </Card>
  )
}

function ConteudoEmAtendimento({ demanda }) {
  // Detalhe da Demanda (assentamentos e histórico), a mesma consulta dos Detalhes.
  const detalhe = useDemanda(demanda.id_demanda)
  const referencias = useReferencias()
  const registros = detalhe.data
  const statusDemanda = referencias.data?.status_demanda ?? []

  return (
    <>
      <header className="flex flex-col gap-gutter-sm border-b border-light-outline-variant pb-gutter-lg">
        <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-lg gap-y-1">
          <h3 className="min-w-0 flex-1 font-headline text-headline-md text-light-on-surface">
            {demanda.titulo}
          </h3>
          <p
            aria-label="Identificação da demanda"
            className="shrink-0 font-mono text-mono-sm font-semibold text-light-on-surface-variant"
          >
            <span className="text-light-primary">{demanda.codigo}</span> ·{' '}
            <Link to={caminhoTicket(demanda.ticket.id_ticket)} className="hover:underline">
              {demanda.ticket.codigo}
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge type="demanda" value={demanda.status.nome} />
          <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
        </div>
      </header>
      <AcoesDemanda demanda={demanda} />
      <div className="grid grid-cols-1 items-start gap-gutter-lg @2xl/painel:grid-cols-2">
        <SubPainel icon="edit_note" titulo="Atendimento e histórico">
          <div className="flex flex-col gap-gutter-md py-2.5">
            {registros ? (
              <>
                <FormAssentamento demanda={registros} />
                <div className="max-h-80 overflow-y-auto pr-1">
                  <ListaAssentamentos assentamentos={registros.assentamentos} recentesPrimeiro />
                </div>
                <section
                  aria-label="Histórico da demanda"
                  className="flex flex-col gap-gutter-sm border-t border-light-outline-variant pt-gutter-md"
                >
                  <h4 className="font-title text-title-md text-light-on-surface">
                    Histórico da demanda
                  </h4>
                  <div className="flex max-h-80 flex-col gap-gutter-sm overflow-y-auto pr-1">
                    <AbasHistorico demanda={registros} statusDemanda={statusDemanda} />
                  </div>
                </section>
              </>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {detalhe.isError
                  ? 'Não foi possível carregar os registros da demanda.'
                  : 'Carregando os registros da demanda...'}
              </p>
            )}
          </div>
        </SubPainel>
        <div className="flex min-w-0 flex-col gap-gutter-lg">
          {registros && (
            <ChecklistDemanda
              key={registros.id_demanda}
              demanda={registros}
              className="lg:border-l-0 lg:pl-0"
            />
          )}
          <SubPainel icon="assignment" titulo="Informações da demanda">
            <dl className="divide-y divide-light-outline-variant">
              <LinhaResumo label="Ticket" mono>
                <Link to={caminhoTicket(demanda.ticket.id_ticket)} className="hover:underline">
                  {demanda.ticket.codigo}
                </Link>
              </LinhaResumo>
              <LinhaResumo label="Solicitante">{demanda.ticket.nome_solicitante}</LinhaResumo>
              <LinhaResumo label="Atendente">
                {demanda.responsavel?.nome_completo ?? 'Não atribuído'}
              </LinhaResumo>
              <LinhaResumo label="Serviço">
                {demanda.servico?.nome ?? demanda.subcategoria.nome}
              </LinhaResumo>
              <LinhaResumo label="Criação">
                {textoIdade('Criada', demanda.data_criacao)}
              </LinhaResumo>
              <LinhaResumo label="SLA">
                <Sla demanda={demanda} />
              </LinhaResumo>
              <LinhaResumo label="Vencimento">{dataHora(demanda.sla.vencimento)}</LinhaResumo>
            </dl>
          </SubPainel>
          <SubPainel icon="description" titulo="Descrição">
            <p className="py-2.5 font-body text-body-sm whitespace-pre-line text-light-on-surface">
              {demanda.descricao ?? 'Sem descrição registrada.'}
            </p>
          </SubPainel>
        </div>
      </div>
    </>
  )
}
