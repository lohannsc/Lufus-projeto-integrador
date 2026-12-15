import { Link, useParams } from 'react-router'
import { AbasAtendimento, AreaTrabalho, PainelAtendimento } from '@/components/layout/AreaTrabalho'
import CabecalhoDetalhes from '@/components/layout/CabecalhoDetalhes'
import ProgressBar from '@/components/ui/ProgressBar'
import StatusBadge from '@/components/ui/StatusBadge'
import { rotuloStatus } from '@/components/ui/statusApresentacao'
import { PATHS } from '@/app/paths'
import { useDemanda, useReferencias } from '@/services/queries'
import { duracao } from '@/features/visao-geral/indicadores'
import { AguardarConsultas, LinhaResumo } from '@/features/triagem/componentes'
import LinkTicket from '@/features/triagem/LinkTicket'
import { dataHora } from '@/features/triagem/regras'
import { cn } from '@/lib/cn'
import AcoesDemanda from './AcoesDemanda'
import ChecklistDemanda from './ChecklistDemanda'
import { estaEncerrada } from './regras'
import { AbasHistorico, FormAssentamento, ListaAssentamentos } from './RegistrosDemanda'

/*
 * Detalhes da Demanda (demandas_detalhes_da_demanda; RN §4, §5 e §6).
 * - Checklist (coluna "Serviços realizados", um registro por responsável;
 *   Documento Mestre §12) e assentamentos da Demanda, separados do Checklist e
 *   dos assentamentos do Ticket (RN §4.2).
 * - Histórico do fluxo e atribuições: preservados após retiradas e novas
 *   assunções, e visíveis ao novo responsável (RN §5.2 e §5.3).
 * - SLA em horas úteis, calculado pela API desde a criação da Demanda; não é
 *   reiniciado por redistribuição ou revisão (RN §6).
 * - Ticket de origem com acesso aos Detalhes do Ticket.
 * Título, status, ações, metadados e descrição ficam no cabeçalho em três
 * níveis (DemandaCabecalho, com as ações de DemandaAcoes no nível 1).
 */

const TOM_TEXTO = {
  primary: 'text-light-primary',
  warning: 'text-light-warning',
  error: 'text-light-error',
}

const idDaRota = (params) => Number(params.idDemanda)

// Cabeçalho -----------------------------------------------------------------

/*
 * Cabeçalho em três níveis (CabecalhoDetalhes): chevron DM, título, status e
 * ações (nível 1); Ticket de origem, solicitante, prioridade, responsável,
 * departamento, equipe e classificação (nível 2); descrição do trabalho
 * solicitado (nível 3). Cada informação aparece uma única vez na página.
 */
/** Código da Demanda na localização da barra superior. */
export function DemandaLocalizacao() {
  const demanda = useDemanda(idDaRota(useParams())).data
  if (!demanda) return 'Demanda'
  return <span className="font-mono text-mono-sm font-semibold">{demanda.codigo}</span>
}

export function DemandaCabecalho({ acoes }) {
  const demanda = useDemanda(idDaRota(useParams())).data
  const voltar = { label: 'Demandas', to: PATHS.demandas }
  if (!demanda) {
    return <CabecalhoDetalhes voltar={voltar} atual="Demanda" titulo="Detalhes da Demanda" />
  }
  return (
    <CabecalhoDetalhes
      voltar={voltar}
      atual={demanda.codigo}
      atualMono
      contexto={
        <>
          <span>Criação:</span>
          <span className="font-mono text-mono-sm text-light-on-surface">
            {dataHora(demanda.data_criacao)}
          </span>
        </>
      }
      protocolo={{ tipo: 'demanda', codigo: demanda.codigo, status: demanda.status.nome }}
      titulo={demanda.titulo}
      status={{ tipo: 'demanda', nome: demanda.status.nome }}
      acoes={acoes}
      metadados={{
        rotulo: 'Informações da demanda',
        itens: [
          {
            rotulo: 'Ticket de origem',
            mono: true,
            valor: <LinkTicket ticket={demanda.ticket} />,
          },
          { rotulo: 'Solicitante', valor: demanda.ticket.nome_solicitante },
          {
            rotulo: 'Prioridade',
            valor: <StatusBadge type="prioridade" value={demanda.prioridade.nome} />,
          },
          { rotulo: 'Responsável', valor: demanda.responsavel?.nome_completo ?? 'Sem responsável' },
          { rotulo: 'Departamento', valor: demanda.departamento.nome },
          { rotulo: 'Equipe', valor: demanda.equipe.nome },
          { rotulo: 'Classificação', valor: classificacaoDa(demanda), largo: true },
        ],
      }}
      descricao={{
        rotulo: 'Descrição do trabalho solicitado',
        titulo: 'Descrição do trabalho solicitado',
        conteudo: demanda.descricao ?? 'Sem descrição registrada.',
      }}
    />
  )
}
DemandaCabecalho.integraAcoes = true

const classificacaoDa = (demanda) =>
  [demanda.categoria, demanda.subcategoria, demanda.tipo_servico, demanda.servico]
    .filter(Boolean)
    .map((item) => item.nome)
    .join(' › ')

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

/*
 * Área de trabalho inferior (proposta v2 atual), simétrica aos Detalhes do
 * Ticket e separada só por uma divisória vertical fina:
 * - esquerda: abas "Atividade" (registro do atendimento + histórico de
 *   assentamentos em balões) e "Detalhes" (movimentações e atribuições);
 * - direita: coluna integrada "Serviços realizados" (Checklist, com
 *   "+ Adicionar serviço" no topo e progresso na base) e o resumo do SLA.
 */
function Conteudo({ demanda, statusDemanda }) {
  return (
    <AreaTrabalho>
      <AbasAtendimento
        rotulo="Abas da demanda"
        atividade={<Assentamentos demanda={demanda} />}
        detalhes={<Historico demanda={demanda} statusDemanda={statusDemanda} />}
      />
      <div className="flex min-w-0 flex-col gap-gutter-lg">
        <ChecklistDemanda demanda={demanda} />
        <PainelSla demanda={demanda} />
      </div>
    </AreaTrabalho>
  )
}

function Assentamentos({ demanda }) {
  return (
    <PainelAtendimento rotulo="Assentamentos da demanda">
      <FormAssentamento demanda={demanda} />
      <div className="flex flex-col gap-gutter-md border-t border-[#eae4ee] pt-gutter-md">
        <h3 className="font-title text-title-md text-light-on-surface">Histórico</h3>
        <ListaAssentamentos assentamentos={demanda.assentamentos} recentesPrimeiro />
      </div>
    </PainelAtendimento>
  )
}

function Historico({ demanda, statusDemanda }) {
  return (
    <PainelAtendimento rotulo="Histórico da demanda">
      <AbasHistorico demanda={demanda} statusDemanda={statusDemanda} />
    </PainelAtendimento>
  )
}

function PainelSla({ demanda }) {
  const { sla } = demanda
  const encerrada = estaEncerrada(demanda)
  const tone =
    sla.situacao === 'vencido' ? 'error' : sla.situacao === 'proximo' ? 'warning' : 'primary'
  const destaque = encerrada
    ? rotuloStatus('demanda', demanda.status.nome)
    : sla.minutos_restantes >= 0
      ? duracao(sla.minutos_restantes)
      : `Vencido há ${duracao(sla.minutos_restantes)}`

  return (
    <section
      aria-label="SLA em horas úteis"
      className="flex flex-col gap-gutter-sm border-t border-[#eae4ee] pt-gutter-md"
    >
      <h2 className="font-title text-title-md text-light-on-surface">SLA em horas úteis</h2>
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={cn(
            // Duração do SLA em Red Hat Mono; status final (encerrada) em Radio Canada Big.
            encerrada
              ? 'font-headline text-headline-sm text-light-primary'
              : cn('font-mono text-kpi-sm font-semibold tabular-nums', TOM_TEXTO[tone]),
          )}
        >
          {destaque}
        </span>
        <span className="font-label text-label-md text-light-on-surface-variant">
          {sla.percentual_consumido}% consumido
        </span>
      </div>
      <ProgressBar value={sla.percentual_consumido} tone={tone} size="sm" label="Consumo do SLA" />
      <dl className="divide-y divide-light-outline-variant">
        <LinhaResumo label="Prazo">{sla.prazo_horas}h úteis</LinhaResumo>
        <LinhaResumo label="Início" data>
          {dataHora(sla.inicio)}
        </LinhaResumo>
        <LinhaResumo label="Vencimento" data>
          {dataHora(sla.vencimento)}
        </LinhaResumo>
      </dl>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        O prazo começa na criação da demanda e não é reiniciado por redistribuição ou revisão.
      </p>
    </section>
  )
}
