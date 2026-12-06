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
  Metrica,
  Painel,
  PainelDesempenho,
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
 * Visão consolidada da operação em todos os Departamentos (RN §9.2 e §11)
 * e painel de desempenho pessoal.
 *
 * O desempenho pessoal do Gerente (aprovações e SLA pessoal) não tem fonte
 * de dados nos mocks da Etapa 4: as métricas aparecem sem valor.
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
  // Departamentos que recebem Demandas (a Triagem Central só recebe Tickets).
  const operacionais = departamentos.filter((d) => !d.padrao)

  return (
    <DashboardGrid
      main={
        <>
          <Indicadores label="Indicadores globais">
            <StatCard
              label="Tickets abertos"
              value={ticketsAbertos.length}
              helper={`${comStatus(ticketsAbertos, 'em-analise').length} em análise inicial`}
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
              label="Demandas em atraso"
              value={atrasadas}
              valueTone={atrasadas ? 'error' : 'default'}
              helper={atrasadas ? 'Requer priorização' : 'Nenhuma demanda em atraso'}
              helperTone={atrasadas ? 'error' : 'default'}
            />
            <StatCard
              label="SLA global"
              value={textoPercentual(sla)}
              valueTone={sla ? 'success' : 'default'}
              helper={
                sla ? `${sla.noPrazo} de ${plural(sla.total, 'demanda')} no prazo` : undefined
              }
            />
          </Indicadores>

          <Painel
            icon="domain"
            title="Distribuição operacional por departamento"
            subtitle="Demandas ativas, cumprimento de SLA e pendências por área."
            action={
              <Button
                as={Link}
                to={PATHS.gerenciamentoConsultaDepartamentos}
                variant="secondary"
                size="sm"
              >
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
          <PainelDesempenho>
            <Metrica label="Aprovações no mês" value={null} />
            <Metrica label="SLA pessoal" value={null} />
          </PainelDesempenho>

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
