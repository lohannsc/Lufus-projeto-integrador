import { useId } from 'react'
import { Link, useLocation } from 'react-router'
import { AbasAtendimento, AreaTrabalho } from '@/components/layout/AreaTrabalho'
import { FaixaDescricao, FaixaMetadados } from '@/components/layout/CabecalhoDetalhes'
import EtiquetaProtocolo from '@/components/ui/EtiquetaProtocolo'
import Button from '@/components/ui/Button'
import Card, {
  DadoCard,
  IconBubble,
  ZonaCabecalho,
  ZonaCorpo,
  ZonaRodape,
} from '@/components/ui/Card'
import { CARD_TRES_ZONAS } from '@/components/ui/cardPadrao'
import EmptyState from '@/components/ui/EmptyState'
import Icon from '@/components/ui/Icon'
import IconButton from '@/components/ui/IconButton'
import StatusBadge from '@/components/ui/StatusBadge'
import { Tab, TabList } from '@/components/ui/Tabs'
import { PATHS, caminhoDemanda } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useDemanda, useDemandas, useEquipes, useReferencias } from '@/services/queries'
import { LinhaResumo } from '@/features/triagem/componentes'
import LinkTicket from '@/features/triagem/LinkTicket'
import { dataHora } from '@/features/triagem/regras'
import { PILULA } from '@/components/ui/tones'
import { cn } from '@/lib/cn'
import { duracao, textoIdade } from '@/features/visao-geral/indicadores'
import AcoesDemanda, { AcoesRapidasSupervisor } from './AcoesDemanda'
import ChecklistDemanda from './ChecklistDemanda'
import { AbasHistorico, FormAssentamento, ListaAssentamentos } from './RegistrosDemanda'
import {
  STATUS_FILA_EQUIPE,
  equipesConsultadas,
  estaEncerrada,
  temFilaPessoal,
  textoSla,
} from './regras'

/*
 * Peças compartilhadas pelas telas de Demandas (demandas_minha_fila_de_demandas,
 * demandas_fila_geral_da_equipe e demandas_detalhes_da_demanda).
 */

/** Abas do módulo. Minha Fila existe para o Supervisor e todos os atendentes. */
export function DemandasNav() {
  const { user } = useSession()
  const { pathname } = useLocation()
  const comFila = temFilaPessoal(user)
  const minhas = useDemandas({ responsavel: 'eu' })
  const ativas = minhas.data?.filter((d) => !estaEncerrada(d)).length
  // Soma das filas das equipes que o usuário consulta (mesmos status da página).
  const fila = useDemandas({ status: STATUS_FILA_EQUIPE })
  const equipes = useEquipes()
  const idsEquipes = equipes.data && equipesConsultadas(user, equipes.data).map((e) => e.id_equipe)
  const naEquipe =
    idsEquipes && fila.data?.filter((d) => idsEquipes.includes(d.equipe.id_equipe)).length

  return (
    <TabList label="Seções de Demandas">
      {comFila && (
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
        Fila da equipe{naEquipe != null && ` (${naEquipe})`}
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
        PILULA,
        'font-mono text-mono-sm leading-none',
        ['encerrada', 'cancelado'].includes(demanda.status.codigo)
          ? TOM_SLA['no-prazo']
          : TOM_SLA[demanda.sla.situacao],
        className,
      )}
    >
      <Icon name="schedule" size={13} />
      {textoSla(demanda)}
    </span>
  )
}

/**
 * Painel da Demanda selecionada da Minha Fila (proposta v2: meus_tickets e
 * atendimento_em_equipe). Sem caixas internas:
 * - cabeçalho em 3 níveis: chevron DM + status + título e ações compactas;
 *   faixa única de metadados entre divisórias finas; descrição integrada;
 * - corpo em dois cards: abas "Atividade | Detalhes" à esquerda e, à direita,
 *   "Serviços realizados" e o resumo de SLA, alinhados ao card de resumo da fila.
 * Mesmas consultas, ações e permissões de antes (AcoesDemanda, Checklist,
 * assentamentos da Demanda).
 */
export function PainelSelecionada({ demanda }) {
  const statusId = useId()
  const detalhe = useDemanda(demanda.id_demanda)
  const referencias = useReferencias()
  const registros = detalhe.data
  const statusDemanda = referencias.data?.status_demanda ?? []

  return (
    <section aria-label="Demanda selecionada" className="flex flex-col gap-section">
      <Card
        as="div"
        className="flex flex-col [&>section:last-child]:border-b-0 [&>section:last-child]:pb-0"
      >
        {/* Nível 1 */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pb-[14px]">
          <div className="flex min-w-[min(100%,20rem)] flex-1 [zoom:1.05] flex-wrap items-center gap-x-[14px] gap-y-2">
            <h2 className="flex">
              <EtiquetaProtocolo
                tipo="demanda"
                protocolo={demanda.codigo}
                status={demanda.status.nome}
                descricaoId={statusId}
              />
            </h2>
            <span id={statusId}>
              <StatusBadge type="demanda" value={demanda.status.nome} />
            </span>
            <p className="min-w-0 font-headline text-headline-compact break-words text-light-on-surface">
              {demanda.titulo}
            </p>
          </div>
          <AcoesDemanda demanda={demanda}>
            <Button
              as={Link}
              to={caminhoDemanda(demanda.id_demanda)}
              variant="secondary"
              icon="open_in_new"
            >
              Abrir demanda
            </Button>
          </AcoesDemanda>
        </div>

        {/* Nível 2: metadados em linha única */}
        <MetadadosDemanda demanda={demanda} />
        {/* Nível 3: descrição integrada */}
        <FaixaDescricao
          rotulo="Descrição"
          titulo="Descrição"
          conteudo={demanda.descricao ?? 'Sem descrição registrada.'}
        />
      </Card>

      {/* Corpo: mesma grade da faixa superior (fila + resumo) */}
      <AreaTrabalho>
        {registros ? (
          <AbasAtendimento
            rotulo="Abas da demanda selecionada"
            atividade={
              <section
                aria-label="Assentamentos da demanda"
                className="flex flex-col gap-gutter-md"
              >
                <FormAssentamento demanda={registros} />
                <div className="flex flex-col gap-gutter-md border-t border-[#eae4ee] pt-gutter-md">
                  <h3 className="font-title text-title-md text-light-on-surface">Histórico</h3>
                  <div className="max-h-96 overflow-y-auto pr-1">
                    <ListaAssentamentos assentamentos={registros.assentamentos} recentesPrimeiro />
                  </div>
                </div>
              </section>
            }
            detalhes={
              <section aria-label="Histórico da demanda" className="flex flex-col gap-gutter-sm">
                <AbasHistorico demanda={registros} statusDemanda={statusDemanda} />
              </section>
            }
          />
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {detalhe.isError
              ? 'Não foi possível carregar os registros da demanda.'
              : 'Carregando os registros da demanda...'}
          </p>
        )}
        <div className="flex min-w-0 flex-col gap-gutter-lg">
          {registros && <ChecklistDemanda key={registros.id_demanda} demanda={registros} />}
          <dl className="divide-y divide-[#eae4ee] border-t border-[#eae4ee] pt-1">
            <LinhaResumo label="Criação">{textoIdade('Criada', demanda.data_criacao)}</LinhaResumo>
            <LinhaResumo label="SLA">
              <Sla demanda={demanda} />
            </LinhaResumo>
          </dl>
        </div>
      </AreaTrabalho>
    </section>
  )
}

/** Faixa de metadados da Demanda (painel da Minha Fila e modal de detalhes). */
export function MetadadosDemanda({ demanda }) {
  return (
    <FaixaMetadados
      rotulo="Informações da demanda"
      itens={[
        { rotulo: 'Ticket', mono: true, valor: <LinkTicket ticket={demanda.ticket} /> },
        {
          rotulo: 'Prioridade',
          valor: <StatusBadge type="prioridade" value={demanda.prioridade.nome} />,
        },
        { rotulo: 'Equipe', valor: demanda.equipe.nome },
        { rotulo: 'Atendente', valor: demanda.responsavel?.nome_completo ?? 'Sem responsável' },
        { rotulo: 'Vencimento', mono: true, valor: dataHora(demanda.sla.vencimento) },
      ]}
    />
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
 * Mini-card das filas (proposta v2 atendimento_em_equipe: grade 3 × 2).
 * Três linhas: código + status | título (2 linhas) | Ticket + SLA, com
 * filete fino na base. Atendente, idade e o texto completo do SLA ficam para
 * leitores de tela (o painel da demanda selecionada mostra os detalhes).
 * Um clique seleciona; o duplo clique (`onAbrir`) abre o modal de detalhes.
 */
export function CardDemandaCompacto({ demanda, selecionada, onSelecionar, onAbrir }) {
  const atendente = demanda.responsavel?.nome_completo
  const { sla } = demanda
  const encerrada = ['encerrada', 'cancelado'].includes(demanda.status.codigo)
  const slaCurto = encerrada
    ? 'Encerrado'
    : sla.minutos_restantes >= 0
      ? duracao(sla.minutos_restantes)
      : `Vencido ${duracao(sla.minutos_restantes)}`
  const tomSla = encerrada
    ? 'text-light-on-surface-variant'
    : sla.situacao === 'vencido'
      ? 'text-light-error'
      : sla.situacao === 'proximo'
        ? 'text-light-warning'
        : 'text-light-on-surface-variant'

  return (
    <li className="flex h-full flex-col gap-1.5">
      <button
        type="button"
        aria-pressed={selecionada}
        aria-label={`${demanda.codigo} — ${demanda.titulo}`}
        title="Clique para selecionar; duplo clique para ver os detalhes"
        onClick={onSelecionar}
        onDoubleClick={onAbrir}
        className={cn(
          'flex w-full flex-1 flex-col gap-2 rounded-md border bg-light-surface-container-lowest px-[14px] py-3 text-left shadow-sm',
          'transition-colors duration-state-change hover:bg-light-surface-container-low',
          'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
          selecionada ? 'border-light-primary ring-1 ring-light-primary' : 'border-[#eae4ee]',
        )}
      >
        <span className="flex w-full items-center justify-between gap-2">
          <span className="font-mono text-mono-sm font-bold whitespace-nowrap text-light-on-surface">
            {demanda.codigo}
          </span>
          <StatusBadge type="demanda" value={demanda.status.nome} className="whitespace-nowrap" />
        </span>
        <span className="line-clamp-2 flex-1 font-title text-title-md leading-snug text-light-on-surface">
          {demanda.titulo}
        </span>
        <span className="sr-only">
          {atendente ?? 'Sem atendente'} · {textoIdade('Criada', demanda.data_criacao)} · Prioridade{' '}
          {demanda.prioridade.nome}
        </span>
        <span className="flex w-full items-center justify-between gap-2 border-t border-[#eae4ee] pt-2">
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            {demanda.ticket.codigo}
          </span>
          <span className="sr-only">{textoSla(demanda)}</span>
          <span aria-hidden="true" className={cn('font-mono text-mono-sm tabular-nums', tomSla)}>
            {slaCurto}
          </span>
        </span>
      </button>
      {/* Atalhos do Supervisor, fora do card (o card é um botão de seleção). */}
      <AcoesRapidasSupervisor demanda={demanda} />
    </li>
  )
}

/**
 * Painel "Em atendimento" da Fila da equipe, na mesma estrutura da Minha Fila:
 * - card do cabeçalho: nome da Demanda, identificação (Demanda e Ticket),
 *   status, prioridade, ações e descrição na mesma linha do rótulo;
 * - abaixo, dois cards alinhados à fila e ao resumo: à esquerda, assentamentos
 *   e histórico; à direita, "Serviços realizados" e as informações.
 * O ícone de expandir abre os Detalhes da Demanda (mesma rota de "Abrir demanda").
 */
export function PainelEmAtendimento({ demanda }) {
  return (
    <section aria-label="Demanda selecionada" className="flex min-w-0 flex-col gap-section">
      <Card as="div" className="flex flex-col gap-gutter-lg">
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
          <CabecalhoEmAtendimento demanda={demanda} />
        ) : (
          <EmptyState
            icon="touch_app"
            title="Nenhuma demanda selecionada"
            description="Selecione uma demanda na fila para ver os detalhes e as ações."
          />
        )}
      </Card>
      {demanda && <CorpoEmAtendimento demanda={demanda} />}
    </section>
  )
}

function CabecalhoEmAtendimento({ demanda }) {
  return (
    <div className="flex flex-col">
      <header className="flex flex-col gap-gutter-sm pb-gutter-lg">
        <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-lg gap-y-1">
          <h3 className="min-w-0 flex-1 font-headline text-[calc(17px*var(--escala-texto))] leading-snug font-bold text-light-on-surface">
            {demanda.titulo}
          </h3>
          <p
            aria-label="Identificação da demanda"
            className="shrink-0 font-mono text-[calc(13.1px*var(--escala-texto))] font-semibold text-light-on-surface"
          >
            <span className="text-light-primary">{demanda.codigo}</span> ·{' '}
            <LinkTicket ticket={demanda.ticket} />
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex [zoom:1.05] flex-wrap items-center gap-2">
            <StatusBadge type="demanda" value={demanda.status.nome} />
            <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
          </div>
          <AcoesDemanda demanda={demanda} />
        </div>
      </header>
      <div className="border-t border-[#eae4ee] [&>section]:border-b-0 [&>section]:pb-0">
        <FaixaDescricao
          rotulo="Descrição"
          titulo="Descrição"
          conteudo={demanda.descricao ?? 'Sem descrição registrada.'}
        />
      </div>
    </div>
  )
}

function CorpoEmAtendimento({ demanda }) {
  // Detalhe da Demanda (assentamentos e histórico), a mesma consulta dos Detalhes.
  const detalhe = useDemanda(demanda.id_demanda)
  const referencias = useReferencias()
  const registros = detalhe.data
  const statusDemanda = referencias.data?.status_demanda ?? []

  return (
    <AreaTrabalho>
      <section aria-label="Atendimento e histórico" className="flex flex-col gap-gutter-md">
        <h3 className="border-b border-[#eae4ee] pb-3 font-title text-title-lg text-light-on-surface">
          Atendimento e histórico
        </h3>
        {registros ? (
          <>
            <FormAssentamento demanda={registros} />
            <div className="max-h-80 overflow-y-auto pr-1">
              <ListaAssentamentos assentamentos={registros.assentamentos} recentesPrimeiro />
            </div>
            <section
              aria-label="Histórico da demanda"
              className="flex flex-col gap-gutter-sm border-t border-[#eae4ee] pt-gutter-md"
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
      </section>
      <div className="flex flex-col gap-gutter-lg">
        {registros && <ChecklistDemanda key={registros.id_demanda} demanda={registros} />}
        <section
          aria-label="Informações da demanda"
          className="border-t border-[#eae4ee] pt-gutter-md"
        >
          <h3 className="font-title text-title-md text-light-on-surface">Informações da demanda</h3>
          <dl className="divide-y divide-[#eae4ee]">
            <LinhaResumo label="Ticket" mono>
              <LinkTicket ticket={demanda.ticket} />
            </LinhaResumo>
            <LinhaResumo label="Solicitante">{demanda.ticket.nome_solicitante}</LinhaResumo>
            <LinhaResumo label="Atendente">
              {demanda.responsavel?.nome_completo ?? 'Sem responsável'}
            </LinhaResumo>
            <LinhaResumo label="Serviço">
              {demanda.servico?.nome ?? demanda.subcategoria.nome}
            </LinhaResumo>
            <LinhaResumo label="Criação">{textoIdade('Criada', demanda.data_criacao)}</LinhaResumo>
            <LinhaResumo label="SLA">
              <Sla demanda={demanda} />
            </LinhaResumo>
            <LinhaResumo label="Vencimento" data>
              {dataHora(demanda.sla.vencimento)}
            </LinhaResumo>
          </dl>
        </section>
      </div>
    </AreaTrabalho>
  )
}
