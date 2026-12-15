import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import StatusBadge from '@/components/ui/StatusBadge'
import { Tab, TabList } from '@/components/ui/Tabs'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { rotuloStatus } from '@/components/ui/statusApresentacao'
import { caminhoDemanda } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import {
  useDemandas,
  useDepartamentos,
  useEquipes,
  useReferencias,
  useTickets,
} from '@/services/queries'
import { plural } from '@/features/visao-geral/indicadores'
import { Sla } from '@/features/demandas/componentes'
import { BarraLista, Busca } from '@/features/gerenciamento/componentes'
import { contem } from '@/features/gerenciamento/regras'
import { AguardarConsultas, PrioridadeTicket } from '@/features/triagem/componentes'
import { BotaoNovaDemanda } from '@/features/triagem/NovaDemandaModal'
import { ConsultaDepartamentosConteudo } from '@/features/gerenciamento/ConsultaDepartamentosPage'
import { ConsultaEquipesConteudo } from '@/features/gerenciamento/ConsultaEquipesPage'
import { ConsultaTicketsConteudo } from '@/features/gerenciamento/ConsultaTicketsPage'
import { FILTRO_SEM_STATUS, SEM_STATUS } from '@/features/triagem/regras'

/*
 * Consulta unificada (Sitemap v1.1; docs/ARQUITETURA_SITEMAP_V1_1.md): abas
 * "Tickets", "Demandas", "Departamentos" e "Equipes", somente leitura. Cada registro
 * abre os Detalhes do Ticket ou da Demanda, onde ficam as ações (com as
 * permissões de sempre).
 *
 * Escopo (só apresentação; a API continua validando cada operação):
 * - Gerente e Atendente de Triagem: todos os registros;
 * - Supervisor: demandas das equipes/departamentos supervisionados;
 * - Atendente Técnico: demandas das próprias equipes;
 * - Tickets, para Supervisor e Técnico: os que têm demanda no seu escopo.
 * "Nova demanda" só aparece para quem a API permite criar Demandas (Triagem e
 * Gerente em contingência). Tickets nascem apenas de e-mails recebidos
 * (PA-3.1); não há criação manual de Ticket.
 */

const TODOS = ''
const ESCOPO_TOTAL = ['gerente', 'triagem']

const SITUACOES_SLA = [
  { valor: 'vencido', rotulo: 'Vencido' },
  { valor: 'proximo', rotulo: 'Próximo do vencimento' },
  { valor: 'no-prazo', rotulo: 'No prazo' },
]

function situacaoSla(demanda) {
  const { situacao } = demanda.sla
  return situacao === 'vencido' || situacao === 'proximo' ? situacao : 'no-prazo'
}

/** Demandas visíveis ao usuário (escopo da sua função). */
function demandasNoEscopo(user, demandas) {
  if (ESCOPO_TOTAL.includes(user.visao)) return demandas
  const equipes = new Set(
    [...(user.equipes ?? []), ...(user.supervisao?.equipes ?? [])].map((e) => e.id_equipe),
  )
  const departamentos = new Set(
    (user.supervisao?.departamentos ?? []).map((d) => d.id_departamento),
  )
  return demandas.filter(
    (d) => equipes.has(d.equipe.id_equipe) || departamentos.has(d.departamento.id_departamento),
  )
}

export default function ConsultaPage() {
  const tickets = useTickets()
  const demandas = useDemandas()
  const referencias = useReferencias()
  return (
    <AguardarConsultas
      queries={[tickets, demandas, referencias]}
      titulo="Não foi possível carregar a consulta"
      carregando="Carregando a consulta"
    >
      {() => (
        <Consulta tickets={tickets.data} demandas={demandas.data} referencias={referencias.data} />
      )}
    </AguardarConsultas>
  )
}

const ABAS = [
  { valor: 'tickets', rotulo: 'Tickets', icone: 'confirmation_number' },
  { valor: 'demandas', rotulo: 'Demandas', icone: 'assignment' },
  { valor: 'departamentos', rotulo: 'Departamentos', icone: 'apartment' },
  { valor: 'equipes', rotulo: 'Equipes', icone: 'groups' },
]

function Consulta({ tickets, demandas, referencias }) {
  const { user } = useSession()
  // A aba vive na URL (?aba=…) para que links diretos abram a aba certa.
  const [params, setParams] = useSearchParams()
  const aba = ABAS.some((a) => a.valor === params.get('aba')) ? params.get('aba') : 'tickets'
  const demandasVisiveis = demandasNoEscopo(user, demandas)
  const ticketsVisiveis = ESCOPO_TOTAL.includes(user.visao)
    ? tickets
    : tickets.filter((t) => demandasVisiveis.some((d) => d.ticket.id_ticket === t.id_ticket))
  // Contadores complementares: a aba aparece sem número enquanto carregam.
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  const contagem = {
    tickets: ticketsVisiveis.length,
    demandas: demandasVisiveis.length,
    departamentos: departamentos.data?.length,
    equipes: equipes.data?.length,
  }

  return (
    <div className="flex flex-col gap-section">
      <TabList label="Tipo de registro">
        {ABAS.map((a) => (
          <Tab
            key={a.valor}
            icon={a.icone}
            active={aba === a.valor}
            onClick={() => setParams({ aba: a.valor }, { replace: true })}
          >
            {a.rotulo}
            {contagem[a.valor] != null && (
              <>
                {' '}
                <span className="tabular-nums">({contagem[a.valor]})</span>
              </>
            )}
          </Tab>
        ))}
      </TabList>
      {aba === 'tickets' && (
        <ConsultaTicketsConteudo
          tickets={ticketsVisiveis}
          status={referencias.status_ticket}
          prioridades={referencias.prioridades}
        />
      )}
      {aba === 'demandas' && (
        <Card as="section" aria-label="Demandas" padding="none" className="flex flex-col">
          <ConsultaDemandas
            demandas={demandasVisiveis}
            status={referencias.status_demanda.filter((s) => s.ativo)}
            prioridades={referencias.prioridades}
          />
        </Card>
      )}
      {aba === 'departamentos' && <ConsultaDepartamentosConteudo />}
      {aba === 'equipes' && <ConsultaEquipesConteudo />}
    </div>
  )
}

/** Filtro em Select compacto. */
function Filtro({ rotulo, value, onChange, todos, opcoes }) {
  return (
    <div className="w-full sm:w-48">
      <Select
        size="sm"
        aria-label={rotulo}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value={TODOS}>{todos}</option>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </Select>
    </div>
  )
}

const unicos = (itens, chave, nome) =>
  [...new Map(itens.map((i) => [String(i[chave]), i[nome]])).entries()]
    .map(([valor, rotulo]) => ({ valor, rotulo }))
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo))

function Rodape({ visiveis, total, nome }) {
  return (
    <p className="border-t border-[#eae4ee] px-gutter-xl py-gutter-md font-label text-label-sm text-light-on-surface-variant">
      Mostrando {visiveis} de {plural(total, nome)}
    </p>
  )
}

// Demandas -------------------------------------------------------------------

function ConsultaDemandas({ demandas, status, prioridades }) {
  const navigate = useNavigate()
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState(TODOS)
  const [filtroPrioridade, setFiltroPrioridade] = useState(TODOS)
  const [filtroDepartamento, setFiltroDepartamento] = useState(TODOS)
  const [filtroEquipe, setFiltroEquipe] = useState(TODOS)
  const [filtroSla, setFiltroSla] = useState(TODOS)

  const departamentos = unicos(
    demandas.map((d) => d.departamento),
    'id_departamento',
    'nome',
  )
  const equipes = unicos(
    demandas
      .filter(
        (d) =>
          filtroDepartamento === TODOS ||
          String(d.departamento.id_departamento) === filtroDepartamento,
      )
      .map((d) => d.equipe),
    'id_equipe',
    'nome',
  )

  const visiveis = demandas
    .filter((d) => filtroStatus === TODOS || d.status.codigo === filtroStatus)
    .filter((d) => filtroPrioridade === TODOS || d.prioridade.codigo === filtroPrioridade)
    .filter(
      (d) =>
        filtroDepartamento === TODOS ||
        String(d.departamento.id_departamento) === filtroDepartamento,
    )
    .filter((d) => filtroEquipe === TODOS || String(d.equipe.id_equipe) === filtroEquipe)
    .filter((d) => filtroSla === TODOS || situacaoSla(d) === filtroSla)
    .filter((d) =>
      contem(
        busca,
        d.codigo,
        d.ticket.codigo,
        d.titulo,
        d.ticket.nome_solicitante,
        d.responsavel?.nome_completo,
      ),
    )

  return (
    <>
      <div className="p-gutter-xl">
        <BarraLista acao={<BotaoNovaDemanda />}>
          <Busca
            label="Buscar demandas"
            placeholder="Buscar por código, título ou solicitante..."
            value={busca}
            onChange={setBusca}
          />
          <Filtro
            rotulo="Filtrar demandas por status"
            todos="Todos os status"
            value={filtroStatus}
            onChange={setFiltroStatus}
            opcoes={status.map((s) => ({
              valor: s.codigo,
              rotulo: rotuloStatus('demanda', s.nome),
            }))}
          />
          <Filtro
            rotulo="Filtrar demandas por prioridade"
            todos="Todas as prioridades"
            value={filtroPrioridade}
            onChange={setFiltroPrioridade}
            opcoes={prioridades.map((p) => ({ valor: p.codigo, rotulo: p.nome }))}
          />
          <Filtro
            rotulo="Filtrar por departamento"
            todos="Todos os departamentos"
            value={filtroDepartamento}
            onChange={(valor) => {
              setFiltroDepartamento(valor)
              setFiltroEquipe(TODOS)
            }}
            opcoes={departamentos}
          />
          <Filtro
            rotulo="Filtrar por equipe"
            todos="Todas as equipes"
            value={filtroEquipe}
            onChange={setFiltroEquipe}
            opcoes={equipes}
          />
          <Filtro
            rotulo="Filtrar por situação do SLA"
            todos="Todas as situações de SLA"
            value={filtroSla}
            onChange={setFiltroSla}
            opcoes={SITUACOES_SLA}
          />
        </BarraLista>
      </div>
      {visiveis.length ? (
        <>
          <Table aria-label="Demandas encontradas">
            <THead>
              <tr>
                <TH>Código</TH>
                <TH>Título</TH>
                <TH>Ticket</TH>
                <TH>Equipe</TH>
                <TH>Responsável</TH>
                <TH>Prioridade</TH>
                <TH>Status</TH>
                <TH>SLA</TH>
              </tr>
            </THead>
            <TBody>
              {visiveis.map((demanda) => (
                <TR
                  key={demanda.id_demanda}
                  className="cursor-pointer"
                  onClick={() => navigate(caminhoDemanda(demanda.id_demanda))}
                >
                  <TD variant="mono" className="font-semibold text-light-primary">
                    <Link
                      to={caminhoDemanda(demanda.id_demanda)}
                      aria-label={`Abrir ${demanda.codigo}`}
                      className="hover:underline"
                    >
                      {demanda.codigo}
                    </Link>
                  </TD>
                  <TD className="min-w-52">{demanda.titulo}</TD>
                  <TD variant="mono">{demanda.ticket.codigo}</TD>
                  <TD>
                    <span className="block">{demanda.equipe.nome}</span>
                    <span className="block text-body-sm text-light-on-surface-variant">
                      {demanda.departamento.nome}
                    </span>
                  </TD>
                  <TD className="whitespace-nowrap">
                    {demanda.responsavel?.nome_completo ?? (
                      <span className="text-light-on-surface-variant">Sem responsável</span>
                    )}
                  </TD>
                  <TD>
                    <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
                  </TD>
                  <TD>
                    <StatusBadge type="demanda" value={demanda.status.nome} />
                  </TD>
                  <TD className="whitespace-nowrap">
                    <Sla demanda={demanda} />
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <Rodape visiveis={visiveis.length} total={demandas.length} nome="demanda" />
        </>
      ) : (
        <EmptyState
          icon={demandas.length ? 'search_off' : 'inbox'}
          title={demandas.length ? 'Nenhuma demanda encontrada' : 'Nenhuma demanda no seu escopo'}
          description={
            demandas.length
              ? 'Ajuste a busca ou os filtros.'
              : 'As demandas das suas equipes aparecem aqui.'
          }
        />
      )}
    </>
  )
}
