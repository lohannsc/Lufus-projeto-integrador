import { Link, useParams } from 'react-router'
import Breadcrumb from '@/components/ui/Breadcrumb'
import Card, { CardHeader } from '@/components/ui/Card'
import ProgressBar from '@/components/ui/ProgressBar'
import StatusBadge from '@/components/ui/StatusBadge'
import { PATHS, caminhoTicket } from '@/app/paths'
import { useDemanda, useReferencias } from '@/services/queries'
import { duracao } from '@/features/visao-geral/indicadores'
import { AguardarConsultas, LinhaResumo } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { cn } from '@/lib/cn'
import AcoesDemanda from './AcoesDemanda'
import ChecklistDemanda from './ChecklistDemanda'
import { estaEncerrada } from './regras'
import { AbasHistorico, FormAssentamento, ListaAssentamentos } from './RegistrosDemanda'

/*
 * Detalhes da Demanda (demandas_detalhes_da_demanda; RN §4, §5 e §6).
 * - Descrição, Checklist (Serviços realizados, um registro por responsável;
 *   Documento Mestre §12) e assentamentos da Demanda, separados do Checklist e
 *   dos assentamentos do Ticket (RN §4.2).
 * - Histórico do fluxo e atribuições: preservados após retiradas e novas
 *   assunções, e visíveis ao novo responsável (RN §5.2 e §5.3).
 * - SLA em horas úteis, calculado pela API desde a criação da Demanda; não é
 *   reiniciado por redistribuição ou revisão (RN §6).
 * - Ticket de origem com acesso aos Detalhes do Ticket.
 * Título, status e ações ficam no cabeçalho (DemandaCabecalho e DemandaAcoes).
 */

const TOM_TEXTO = {
  primary: 'text-light-primary',
  warning: 'text-light-warning',
  error: 'text-light-error',
}

const idDaRota = (params) => Number(params.idDemanda)

// Cabeçalho -----------------------------------------------------------------

export function DemandaCabecalho() {
  const demanda = useDemanda(idDaRota(useParams())).data
  return (
    <div className="flex flex-col gap-1">
      <Breadcrumb
        back={{ label: 'Demandas', to: PATHS.demandas, as: Link }}
        current={demanda?.codigo ?? 'Demanda'}
        mono
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="font-headline text-headline-md text-light-on-surface">
          {demanda ? `${demanda.codigo} — ${demanda.titulo}` : 'Detalhes da Demanda'}
        </h1>
        {demanda && (
          <span className="flex gap-1.5">
            <StatusBadge type="demanda" value={demanda.status.nome} />
            <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
          </span>
        )}
      </div>
    </div>
  )
}

export function DemandaAcoes() {
  const demanda = useDemanda(idDaRota(useParams())).data
  return demanda ? <AcoesDemanda demanda={demanda} /> : null
}

// Página ------------------------------------------------------------------

export default function DemandaDetalhesPage() {
  const demanda = useDemanda(idDaRota(useParams()))
  const referencias = useReferencias()
  return (
    <AguardarConsultas
      queries={[demanda, referencias]}
      titulo="Não foi possível abrir a demanda"
      carregando="Carregando a demanda"
    >
      {() => <Conteudo demanda={demanda.data} statusDemanda={referencias.data.status_demanda} />}
    </AguardarConsultas>
  )
}

function Conteudo({ demanda, statusDemanda }) {
  return (
    <div className="grid grid-cols-1 items-start gap-section xl:grid-cols-12">
      <div className="flex flex-col gap-section xl:col-span-8">
        <Card aria-label="Descrição do trabalho solicitado" className="flex flex-col gap-2">
          <h2 className="font-title text-title-lg text-light-on-surface">
            Descrição do trabalho solicitado
          </h2>
          <p className="font-body text-body-md whitespace-pre-line text-light-on-surface">
            {demanda.descricao ?? 'Sem descrição registrada.'}
          </p>
        </Card>
        <ChecklistDemanda demanda={demanda} />
        <Assentamentos demanda={demanda} />
        <Historico demanda={demanda} statusDemanda={statusDemanda} />
      </div>
      <div className="flex flex-col gap-section xl:col-span-4">
        <PainelSla demanda={demanda} />
        <Informacoes demanda={demanda} />
      </div>
    </div>
  )
}

function Assentamentos({ demanda }) {
  return (
    <Card aria-label="Assentamentos da demanda" className="flex flex-col gap-gutter-md">
      <CardHeader
        title="Assentamentos da demanda (imutáveis)"
        subtitle={`Observações de andamento e ocorrências exclusivas da demanda ${demanda.codigo}.`}
      />
      <ListaAssentamentos assentamentos={demanda.assentamentos} />
      <FormAssentamento demanda={demanda} />
    </Card>
  )
}

function Historico({ demanda, statusDemanda }) {
  return (
    <Card aria-label="Histórico da demanda" className="flex flex-col gap-gutter-md">
      <h2 className="font-title text-title-lg text-light-on-surface">Histórico da demanda</h2>
      <AbasHistorico demanda={demanda} statusDemanda={statusDemanda} />
    </Card>
  )
}

function PainelSla({ demanda }) {
  const { sla } = demanda
  const encerrada = estaEncerrada(demanda)
  const tone =
    sla.situacao === 'vencido' ? 'error' : sla.situacao === 'proximo' ? 'warning' : 'primary'
  const destaque = encerrada
    ? 'Encerrada'
    : sla.minutos_restantes >= 0
      ? duracao(sla.minutos_restantes)
      : `Vencido há ${duracao(sla.minutos_restantes)}`

  return (
    <Card aria-label="SLA em horas úteis" className="flex flex-col gap-gutter-sm">
      <h2 className="font-title text-title-lg text-light-on-surface">SLA em horas úteis</h2>
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={cn(
            'font-headline text-headline-md',
            encerrada ? 'text-light-primary' : TOM_TEXTO[tone],
          )}
        >
          {destaque}
        </span>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          {sla.percentual_consumido}% consumido
        </span>
      </div>
      <ProgressBar value={sla.percentual_consumido} tone={tone} size="sm" label="Consumo do SLA" />
      <dl className="divide-y divide-light-outline-variant">
        <LinhaResumo label="Prazo">{sla.prazo_horas}h úteis</LinhaResumo>
        <LinhaResumo label="Início">{dataHora(sla.inicio)}</LinhaResumo>
        <LinhaResumo label="Vencimento">{dataHora(sla.vencimento)}</LinhaResumo>
      </dl>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        O prazo começa na criação da demanda e não é reiniciado por redistribuição ou revisão.
      </p>
    </Card>
  )
}

function Informacoes({ demanda }) {
  const classificacao = [
    demanda.categoria,
    demanda.subcategoria,
    demanda.tipo_servico,
    demanda.servico,
  ]
    .filter(Boolean)
    .map((item) => item.nome)
    .join(' › ')
  return (
    <Card aria-label="Informações da demanda" className="flex flex-col gap-gutter-sm">
      <h2 className="font-title text-title-lg text-light-on-surface">Informações da demanda</h2>
      <dl className="divide-y divide-light-outline-variant">
        <LinhaResumo label="Ticket de origem" mono>
          <Link to={caminhoTicket(demanda.ticket.id_ticket)} className="hover:underline">
            {demanda.ticket.codigo}
          </Link>
        </LinhaResumo>
        <LinhaResumo label="Solicitante">{demanda.ticket.nome_solicitante}</LinhaResumo>
        <LinhaResumo label="Departamento">{demanda.departamento.nome}</LinhaResumo>
        <LinhaResumo label="Equipe">{demanda.equipe.nome}</LinhaResumo>
        <LinhaResumo label="Responsável">
          {demanda.responsavel?.nome_completo ?? 'Não atribuído'}
        </LinhaResumo>
        <LinhaResumo label="Classificação">{classificacao}</LinhaResumo>
        <LinhaResumo label="Criação">{dataHora(demanda.data_criacao)}</LinhaResumo>
      </dl>
    </Card>
  )
}
