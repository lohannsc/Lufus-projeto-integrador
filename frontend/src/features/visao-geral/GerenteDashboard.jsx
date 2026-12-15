import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import { PATHS } from '@/app/paths'
import { useDemandas, useDepartamentos, useReferencias, useTickets } from '@/services/queries'
import {
  AcessoRapido,
  AguardarDados,
  BlocoAcesso,
  ColunaGestao,
  Destaque,
  GraficoDistribuicao,
  GraficoSla,
  Indicador,
  ItemGestao,
  LayoutV2,
  Painel,
  TabelaDistribuicao,
} from './componentes'
import {
  codigosFinalizadores,
  comStatus,
  contarPor,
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
  // Departamentos que recebem Demandas (a Central de Triagem só recebe Tickets).
  const operacionais = departamentos.filter((d) => !d.padrao)

  const naFila = comStatus(ticketsAbertos, 'na-fila').length
  return (
    <LayoutV2
      destaque={
        <Destaque
          titulo="Operação consolidada"
          descricao="Tickets, demandas e SLA de todos os departamentos."
          etiqueta="Gerente"
          contador={`${plural(ativas.length, 'demanda ativa', 'demandas ativas')} · ${plural(atrasadas, 'vencida')}`}
          label="Indicadores globais"
        >
          <Indicador
            label="Tickets abertos"
            value={ticketsAbertos.length}
            helper={`${naFila} na fila`}
            tone="warning"
          />
          <Indicador
            label="Demandas em andamento"
            value={ativas.length}
            helper={`Em ${plural(
              distintos(ativas, (d) => d.departamento?.id_departamento),
              'departamento',
            )}`}
            tone="info"
          />
          <Indicador
            label="Demandas vencidas"
            value={atrasadas}
            helper={atrasadas ? 'Requer priorização' : 'Nenhuma demanda vencida'}
            tone={atrasadas ? 'error' : 'success'}
          />
          <Indicador
            label="SLA global"
            value={textoPercentual(sla)}
            helper={sla ? `${sla.noPrazo} de ${plural(sla.total, 'demanda')} no prazo` : undefined}
            tone="limite"
          />
        </Destaque>
      }
      acesso={
        <AcessoRapido titulo="Acompanhamento & SLA" label="Acompanhamento e SLA">
          <BlocoAcesso
            to={PATHS.consultaTickets}
            icon="inbox"
            rotulo="Tickets na fila"
            valor={naFila}
            tone={naFila ? 'warning' : 'neutral'}
          />
          <BlocoAcesso
            to={PATHS.consultaDepartamentos}
            icon="warning"
            rotulo="SLA vencido"
            valor={atrasadas}
            tone={atrasadas ? 'error' : 'neutral'}
          />
          <BlocoAcesso
            to={PATHS.gerenciamentoRelatorios}
            icon="assessment"
            rotulo="Relatórios"
            tone="turquoise"
          />
          <BlocoAcesso to={PATHS.gerenciamentoSla} icon="schedule" rotulo="Políticas de SLA" />
        </AcessoRapido>
      }
      graficos={
        <>
          <GraficoSla
            titulo="Cumprimento de SLA por departamento"
            descricao="Percentual de demandas no prazo em cada área."
            linhas={resumoPorGrupo(operacionais, demandas, finalizadoras, 'departamento')}
            vazio="Nenhuma demanda registrada nos departamentos."
          />
          <GraficoDistribuicao
            titulo="Demandas ativas por departamento"
            descricao="Onde está a carga em aberto."
            itens={contarPor(ativas, (d) => d.departamento?.nome)}
            vazio="Nenhuma demanda ativa."
          />
        </>
      }
      gestao={
        <ColunaGestao
          titulo="Gestão"
          apoio="Todos os departamentos"
          label="Atalhos de gerenciamento"
          rodape={plural(
            operacionais.length,
            'departamento operacional',
            'departamentos operacionais',
          )}
        >
          <ItemGestao
            to={PATHS.gerenciamentoRelatorios}
            icon="bar_chart"
            titulo="Relatórios Operacionais"
            detalhe="Indicadores consolidados"
          />
          <ItemGestao
            to={PATHS.gerenciamentoSla}
            icon="schedule"
            titulo="Configuração de SLA"
            detalhe="Prazos por prioridade"
          />
          <ItemGestao
            to={PATHS.gerenciamentoLimites}
            icon="tune"
            titulo="Limite de Demandas Simultâneas"
            detalhe="Capacidade por equipe"
          />
          <ItemGestao
            to={PATHS.gerenciamentoAlocacoes}
            icon="person_add"
            titulo="Alocação de usuários"
            detalhe="Funções e equipes"
          />
        </ColunaGestao>
      }
    >
      <Painel
        title="Distribuição operacional por departamento"
        subtitle="Demandas ativas, cumprimento de SLA e pendências por área."
        action={
          <Button as={Link} to={PATHS.consultaDepartamentos} variant="link">
            Consultar departamentos
          </Button>
        }
      >
        <TabelaDistribuicao
          grupo="Departamento"
          linhas={resumoPorGrupo(operacionais, demandas, finalizadoras, 'departamento')}
        />
      </Painel>
    </LayoutV2>
  )
}
