import { useState } from 'react'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import StatCard from '@/components/ui/StatCard'
import Tabs from '@/components/ui/Tabs'
import { PATHS } from '@/app/paths'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useSession } from '@/app/session/session-context'
import { useDemandas, useDepartamentos, useEquipes, useTickets } from '@/services/queries'
import {
  SEM_DADOS,
  contarPor,
  duracao,
  emAtraso,
  nosUltimosDias,
  percentualNoPrazo,
  plural,
  textoPercentual,
} from '@/features/visao-geral/indicadores'
import {
  AcessoRapido,
  BlocoAcesso,
  ColunaGestao,
  Destaque,
  GraficoDistribuicao,
  ItemGestao,
  LayoutV2,
  SlaBadge,
} from '@/features/visao-geral/componentes'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { AcaoIndisponivel, Nota, PaginaGerenciamento, Restrito } from './componentes'
import ProdutividadeServicos from './ProdutividadeServicos'
import { PERIODOS, ehGerente, equipesComIndicadores, tempoMedioUtil, veRelatorios } from './regras'

/*
 * Gerenciamento — Relatórios Operacionais (gerenciamento_relat_rios_operacionais).
 *
 * Indicadores calculados no cliente a partir de GET /tickets e GET /demandas,
 * sem valores estimados (RN §11):
 * - Tickets recebidos: abertos no período. Com filtro de Departamento ou para
 *   o Supervisor, apenas os Tickets que geraram Demandas no escopo;
 * - Demandas geradas: criadas no período, no escopo;
 * - Cumprimento de SLA: Demandas geradas no período que não venceram;
 * - Tempo médio útil: das Demandas encerradas no período, o tempo em horas
 *   úteis consumido até o encerramento, segundo o SLA calculado pela API.
 *
 * Escopo: o Gerente vê toda a organização; o Supervisor, as Equipes do seu
 * escopo (RN §9.2 e §11). Atendentes não têm acesso aos relatórios.
 * A exportação em PDF e Excel dos relatórios gerais continua indisponível: foi
 * aprovada somente para o relatório de produtividade de Serviços realizados
 * (ProdutividadeServicos.jsx; Documento Mestre §12.7).
 */

const TODOS = ''

// Abas sublinhadas abaixo da faixa de KPIs (proposta Stitch de Relatórios):
// cada relatório longo fica na sua aba, sem empilhar seções na mesma página.
const ABAS = [
  { value: 'categorias', label: 'Desempenho por categoria', icon: 'category' },
  { value: 'servicos', label: 'Serviços realizados', icon: 'build' },
]

export default function RelatoriosPage() {
  const { user } = useSession()
  return (
    <PaginaGerenciamento>
      {veRelatorios(user) ? (
        <Relatorios user={user} />
      ) : (
        <Restrito
          titulo="Relatórios indisponíveis para a sua função"
          descricao="Os relatórios operacionais são exclusivos do Gerente e do Supervisor, no escopo de cada um."
        />
      )}
    </PaginaGerenciamento>
  )
}

function Relatorios({ user }) {
  const tickets = useTickets()
  const demandas = useDemandas()
  const equipes = useEquipes()
  const departamentos = useDepartamentos()
  const consultas = [tickets, demandas, equipes, departamentos]
  const [aba, setAba] = useState(ABAS[0].value)
  const abas = <Tabs label="Relatórios" items={ABAS} value={aba} onChange={setAba} />

  return (
    <>
      <AguardarConsultas
        queries={consultas}
        titulo="Não foi possível carregar os relatórios"
        carregando="Carregando os indicadores"
      >
        {() => (
          <Indicadores
            user={user}
            tickets={tickets.data}
            demandas={demandas.data}
            equipes={equipes.data}
            departamentos={departamentos.data}
            atualizando={consultas.some((q) => q.isFetching)}
            onAtualizar={() => consultas.forEach((q) => q.refetch())}
            abas={abas}
            mostrarCategorias={aba === 'categorias'}
          />
        )}
      </AguardarConsultas>
      {aba === 'servicos' && (
        <ProdutividadeServicos supervisor={!ehGerente(user) && user.funcao === 'supervisor'} />
      )}
    </>
  )
}

function Indicadores({
  user,
  tickets,
  demandas,
  equipes,
  departamentos,
  atualizando,
  onAtualizar,
  abas,
  mostrarCategorias,
}) {
  const [periodo, setPeriodo] = useState(PERIODOS[1].value)
  const [departamento, setDepartamento] = useState(TODOS)

  const escopo = equipesComIndicadores(user, equipes)
  const doEscopo = demandas.filter((d) => escopo == null || escopo.has(d.equipe.id_equipe))
  const opcoes = departamentos.filter(
    (dep) =>
      !dep.padrao && doEscopo.some((d) => d.departamento.id_departamento === dep.id_departamento),
  )
  const filtradas = doEscopo.filter(
    (d) => departamento === TODOS || String(d.departamento.id_departamento) === departamento,
  )

  const dias = Number(periodo)
  const ticketsBase =
    escopo == null && departamento === TODOS
      ? tickets
      : tickets.filter((t) => filtradas.some((d) => d.ticket.id_ticket === t.id_ticket))
  const recebidos = nosUltimosDias(ticketsBase, 'data_abertura', dias)
  const geradas = nosUltimosDias(filtradas, 'data_criacao', dias)
  const encerradas = nosUltimosDias(filtradas, 'data_encerramento', dias)
  const sla = percentualNoPrazo(geradas)
  const tempo = tempoMedioUtil(encerradas)

  return (
    <>
      {/* Proposta v2 "Relatórios gerais": destaque com KPIs do período. */}
      <Destaque
        titulo="Relatórios gerais da operação"
        descricao={
          escopo == null
            ? 'Indicadores consolidados de toda a operação.'
            : 'Indicadores consolidados das equipes do seu escopo.'
        }
        label="Indicadores do período"
      >
        <StatCard label="Tickets recebidos" value={recebidos.length} />
        <StatCard label="Demandas geradas" value={geradas.length} />
        <StatCard
          label="Cumprimento de SLA"
          value={textoPercentual(sla)}
          helper={
            sla
              ? `${sla.noPrazo} de ${plural(sla.total, 'demanda')} no prazo`
              : 'Sem demandas no período'
          }
        />
        <StatCard
          label="Tempo médio útil"
          value={tempo == null ? SEM_DADOS : duracao(tempo)}
          helper={
            tempo == null
              ? 'Sem demandas encerradas no período'
              : `${plural(encerradas.length, 'demanda encerrada', 'demandas encerradas')}`
          }
        />
      </Destaque>

      <Card
        as="section"
        aria-label="Filtros dos relatórios"
        padding="md"
        className="flex flex-wrap items-center gap-gutter-sm"
      >
        <div className="w-full sm:w-48">
          <Select
            size="sm"
            aria-label="Período"
            value={periodo}
            onChange={(event) => setPeriodo(event.target.value)}
            options={PERIODOS}
          />
        </div>
        <div className="w-full sm:w-64">
          <Select
            size="sm"
            aria-label="Departamento"
            value={departamento}
            onChange={(event) => setDepartamento(event.target.value)}
          >
            <option value={TODOS}>
              {escopo == null ? 'Todos os departamentos' : 'Todo o meu escopo'}
            </option>
            {opcoes.map((d) => (
              <option key={d.id_departamento} value={String(d.id_departamento)}>
                {d.nome}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <AcaoIndisponivel size="sm" icon="picture_as_pdf">
            Exportar PDF
          </AcaoIndisponivel>
          <AcaoIndisponivel size="sm" icon="table_view">
            Exportar Excel
          </AcaoIndisponivel>
          <Button size="sm" icon="refresh" loading={atualizando} onClick={onAtualizar}>
            Atualizar indicadores
          </Button>
        </div>
      </Card>

      <LayoutV2
        acesso={
          <AcessoRapido titulo="Relatórios por visão" label="Relatórios por visão">
            <BlocoAcesso
              to={PATHS.consultaTickets}
              icon="confirmation_number"
              rotulo="Tickets"
              valor={recebidos.length}
            />
            <BlocoAcesso
              to={PATHS.consultaDepartamentos}
              icon="corporate_fare"
              rotulo="Por departamento"
              valor={opcoes.length}
            />
            <BlocoAcesso to={PATHS.consultaEquipes} icon="groups" rotulo="Por equipe" />
            <BlocoAcesso
              to={PATHS.gerenciamentoSla}
              icon="schedule"
              rotulo="SLA"
              valor={textoPercentual(sla)}
            />
          </AcessoRapido>
        }
        graficos={
          <>
            <GraficoDistribuicao
              titulo="Demandas geradas por departamento"
              descricao="Distribuição das demandas do período."
              itens={contarPor(geradas, (d) => d.departamento?.nome)}
              vazio="Sem demandas no período."
            />
            <GraficoDistribuicao
              titulo="Demandas geradas por prioridade"
              descricao="Prioridade das demandas do período."
              itens={contarPor(geradas, (d) => d.prioridade?.nome)}
              vazio="Sem demandas no período."
            />
          </>
        }
        gestao={
          <ColunaGestao titulo="Painéis & consultas" apoio="Atalhos">
            <ItemGestao
              to={PATHS.visaoGeral}
              icon="space_dashboard"
              titulo="Visão Geral"
              detalhe="Painel da sua função"
            />
            <ItemGestao
              to={PATHS.consultaTickets}
              icon="search"
              titulo="Consulta de tickets"
              detalhe="Todos os tickets"
            />
            <ItemGestao
              to={PATHS.consultaEquipes}
              icon="groups"
              titulo="Consulta de equipes"
              detalhe="Composição e carga"
            />
          </ColunaGestao>
        }
      />

      {abas}

      {mostrarCategorias && (
        <Card
          as="section"
          aria-label="Desempenho por categoria de serviço"
          className="flex flex-col gap-gutter-lg"
        >
          <CardHeader
            icon="category"
            title="Desempenho por categoria de serviço"
            subtitle="Demandas geradas no período, agrupadas pela categoria da classificação."
          />
          <TabelaCategorias geradas={geradas} encerradas={encerradas} />
          {escopo != null && (
            <Nota>Indicadores restritos às equipes do seu escopo de supervisão.</Nota>
          )}
        </Card>
      )}
    </>
  )
}

function TabelaCategorias({ geradas, encerradas }) {
  const categorias = [
    ...new Map(geradas.map((d) => [d.categoria.id_categoria, d.categoria])).values(),
  ]
  if (!categorias.length) {
    return (
      <EmptyState
        icon="insights"
        title="Sem demandas no período"
        description="Altere o período ou o departamento para consultar outros indicadores."
      />
    )
  }
  const daCategoria = (lista, id) => lista.filter((d) => d.categoria.id_categoria === id)

  return (
    <div className="overflow-hidden rounded-sm border border-light-outline-variant">
      <Table>
        <THead>
          <tr>
            <TH>Categoria</TH>
            <TH>Volume</TH>
            <TH>Encerradas</TH>
            <TH>Tempo médio útil</TH>
            <TH>SLA</TH>
          </tr>
        </THead>
        <TBody>
          {categorias.map((categoria) => {
            const volume = daCategoria(geradas, categoria.id_categoria)
            const fechadas = daCategoria(encerradas, categoria.id_categoria)
            const tempo = tempoMedioUtil(fechadas)
            const abertas = volume.filter((d) => !d.data_encerramento)
            return (
              <TR key={categoria.id_categoria}>
                <TD className="text-body-md">{categoria.nome}</TD>
                <TD variant="numero">{volume.length}</TD>
                <TD variant="numero">{fechadas.length}</TD>
                <TD variant="mono">{tempo == null ? SEM_DADOS : duracao(tempo)}</TD>
                <TD>
                  <SlaBadge
                    resumo={percentualNoPrazo(volume)}
                    emAtraso={emAtraso(abertas).length}
                    emAlerta={abertas.filter((d) => d.sla.situacao === 'proximo').length}
                  />
                </TD>
              </TR>
            )
          })}
        </TBody>
      </Table>
    </div>
  )
}
