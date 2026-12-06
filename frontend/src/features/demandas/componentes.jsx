import { Link, useLocation } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { IconBubble } from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import StatusBadge from '@/components/ui/StatusBadge'
import { Tab, TabList } from '@/components/ui/Tabs'
import { PATHS, caminhoDemanda, caminhoTicket } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useDemandas } from '@/services/queries'
import { LinhaResumo } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { cn } from '@/lib/cn'
import AcoesDemanda from './AcoesDemanda'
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
        Fila da equipe
      </Tab>
    </TabList>
  )
}

const TOM_SLA = {
  vencido: 'text-light-error',
  proximo: 'text-light-warning',
  'no-prazo': 'text-light-on-surface-variant',
}

export function Sla({ demanda, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-mono text-mono-sm',
        estaEncerrada(demanda) ? TOM_SLA['no-prazo'] : TOM_SLA[demanda.sla.situacao],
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
          {mostrarAtendente && (
            <div>
              <dt className="inline">Atendente: </dt>
              <dd className="inline font-label text-light-on-surface">
                {demanda.responsavel?.nome_completo ?? '—'}
              </dd>
            </div>
          )}
        </dl>
        <div className="flex w-full items-center justify-between gap-gutter-sm border-t border-light-outline-variant pt-3">
          <Sla demanda={demanda} />
          <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
        </div>
      </Card>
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
              {demanda.responsavel?.nome_completo ?? 'Sem responsável'}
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
