import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import StatCard from '@/components/ui/StatCard'
import { PATHS } from '@/app/paths'
import { useDemandas, useDepartamentos, useReferencias, useTickets } from '@/services/queries'
import {
  AguardarDados,
  Atalho,
  DashboardGrid,
  Indicadores,
  Painel,
  PainelLateral,
  TabelaDistribuicao,
} from './componentes'
import {
  codigosFinalizadores,
  comStatus,
  distintos,
  emAtraso,
  estaAtiva,
  percentualNoPrazo,
  plural,
  textoPercentual,
  resumoPorGrupo,
} from './indicadores'

/*
 * Tela 11 — Visão Geral do Gerente (dashboard_gerente).
 * Visão consolidada da operação em todos os Departamentos (RN §9.2 e §11),
 * na grade 8 + 4. Sem o bloco "Meu desempenho", exclusivo de Supervisor,
 * Atendente de Triagem e Atendente Técnico (decisão de 13/12/2026).
 * Os atalhos levam às telas correspondentes do Gerenciamento.
 */
export default function GerenteDashboard() {
  const tickets = useTickets()
  const demandas = useDemandas()
  const departamentos = useDepartamentos()
  const referencias = useReferencias()

  return (
    <AguardarDados queries={[tickets, demandas, departamentos, referencias]}>
      {() => (
        <Conteudo
          tickets={tickets.data}
          demandas={demandas.data}
          departamentos={departamentos.data}
          referencias={referencias.data}
        />
      )}
    </AguardarDados>
  )
}

function Conteudo({ tickets, demandas, departamentos, referencias }) {
  const ticketsAbertos = tickets.filter(estaAtiva(codigosFinalizadores(referencias.status_ticket)))
  const finalizadoras = codigosFinalizadores(referencias.status_demanda)
  const ativas = demandas.filter(estaAtiva(finalizadoras))
  const atrasadas = emAtraso(ativas).length
  const sla = percentualNoPrazo(demandas)
  // Departamentos que recebem Demandas (a Central de Atendimento só recebe Tickets).
  const operacionais = departamentos.filter((d) => !d.padrao)

  return (
    <DashboardGrid
      topo={
        <Indicadores label="Indicadores globais">
          <StatCard
            label="Tickets abertos"
            value={ticketsAbertos.length}
            helper={`${comStatus(ticketsAbertos, 'na-fila').length} na fila`}
            helperVariant="pill"
            helperTone="warning"
          />
          <StatCard
            label="Demandas em andamento"
            value={ativas.length}
            helper={`Em ${plural(
              distintos(ativas, (d) => d.departamento?.id_departamento),
              'departamento',
            )}`}
            helperTone="info"
          />
          <StatCard
            label="Demandas vencidas"
            value={atrasadas}
            helper={atrasadas ? 'Requer priorização' : 'Nenhuma demanda vencida'}
            helperVariant="pill"
            helperTone={atrasadas ? 'error' : 'success'}
          />
          <StatCard
            label="SLA global"
            value={textoPercentual(sla)}
            helper={sla ? `${sla.noPrazo} de ${plural(sla.total, 'demanda')} no prazo` : undefined}
          />
        </Indicadores>
      }
      main={
        <>
          <Painel
            icon="domain"
            title="Distribuição operacional por departamento"
            subtitle="Demandas ativas, cumprimento de SLA e pendências por área."
            action={
              <Button as={Link} to={PATHS.gerenciamentoConsultaDepartamentos} variant="link">
                Consultar departamentos
              </Button>
            }
          >
            <TabelaDistribuicao
              grupo="Departamento"
              linhas={resumoPorGrupo(operacionais, demandas, finalizadoras, 'departamento')}
            />
          </Painel>
        </>
      }
      aside={
        <>
          <PainelLateral title="Atalhos rápidos" icon="bolt">
            <nav aria-label="Atalhos de gerenciamento" className="flex flex-col gap-gutter-sm">
              <Atalho to={PATHS.gerenciamentoRelatorios}>Relatórios Operacionais</Atalho>
              <Atalho to={PATHS.gerenciamentoSla}>Configuração de SLA</Atalho>
              <Atalho to={PATHS.gerenciamentoLimites}>Limite de Demandas Simultâneas</Atalho>
            </nav>
          </PainelLateral>
        </>
      }
    />
  )
}
