import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { DadoCard, ZonaCabecalho, ZonaCorpo, ZonaRodape } from '@/components/ui/Card'
import { CARD_TRES_ZONAS } from '@/components/ui/cardPadrao'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import StatusBadge from '@/components/ui/StatusBadge'
import { Tab, TabList } from '@/components/ui/Tabs'
import { rotuloStatus } from '@/components/ui/statusApresentacao'
import { caminhoDemanda } from '@/app/paths'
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
import LinkTicket from '@/features/triagem/LinkTicket'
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
 * Visibilidade: quem acessa a Consulta vê todos os Tickets e Demandas da
 * operação; só os filtros da tela reduzem a lista.
 * "Nova demanda" só aparece para quem a API permite criar Demandas (Triagem e
 * Gerente em contingência). Tickets nascem apenas de e-mails recebidos
 * (PA-3.1); não há criação manual de Ticket.
 */

const TODOS = ''

const SITUACOES_SLA = [
  { valor: 'vencido', rotulo: 'Vencido' },
  { valor: 'proximo', rotulo: 'Próximo do vencimento' },
  { valor: 'no-prazo', rotulo: 'No prazo' },
]

function situacaoSla(demanda) {
  const { situacao } = demanda.sla
  return situacao === 'vencido' || situacao === 'proximo' ? situacao : 'no-prazo'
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
  // A aba vive na URL (?aba=…) para que links diretos abram a aba certa.
  const [params, setParams] = useSearchParams()
  const aba = ABAS.some((a) => a.valor === params.get('aba')) ? params.get('aba') : 'tickets'
  // Contadores complementares: a aba aparece sem número enquanto carregam.
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  const contagem = {
    tickets: tickets.length,
    demandas: demandas.length,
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
          tickets={tickets}
          status={referencias.status_ticket}
          prioridades={referencias.prioridades}
        />
      )}
      {aba === 'demandas' && (
        <ConsultaDemandas
          demandas={demandas}
          status={referencias.status_demanda.filter((s) => s.ativo)}
          prioridades={referencias.prioridades}
        />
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

// Demandas -------------------------------------------------------------------

function ConsultaDemandas({ demandas, status, prioridades }) {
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
    <Card aria-label="Demandas" padding="md" className="flex flex-col gap-gutter-lg">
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
      {visiveis.length ? (
        <>
          <ul
            aria-label="Demandas encontradas"
            className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 xl:grid-cols-3"
          >
            {visiveis.map((demanda) => (
              <CardDemanda key={demanda.id_demanda} demanda={demanda} />
            ))}
          </ul>
          <p className="font-label text-label-sm text-light-on-surface-variant">
            Mostrando {visiveis.length} de {plural(demandas.length, 'demanda')}
          </p>
        </>
      ) : (
        <EmptyState
          icon={demandas.length ? 'search_off' : 'inbox'}
          title={demandas.length ? 'Nenhuma demanda encontrada' : 'Nenhuma demanda registrada'}
          description={
            demandas.length
              ? 'Ajuste a busca ou os filtros.'
              : 'As demandas criadas pela Central aparecem aqui.'
          }
        />
      )}
    </Card>
  )
}

function CardDemanda({ demanda }) {
  return (
    <li>
      <Card as="article" aria-label={demanda.codigo} className={CARD_TRES_ZONAS}>
        <ZonaCabecalho>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-mono text-mono-sm font-semibold text-light-primary">
              {demanda.codigo}
            </span>
            <h2 className="font-title text-title-lg break-words text-light-on-surface">
              {demanda.titulo}
            </h2>
          </div>
          <StatusBadge type="demanda" value={demanda.status.nome} />
        </ZonaCabecalho>
        <ZonaCorpo as="dl" className="grid grid-cols-1 content-start gap-gutter-md sm:grid-cols-2">
          <DadoCard rotulo="Equipe">{demanda.equipe.nome}</DadoCard>
          <DadoCard rotulo="Ticket">
            <span className="font-mono text-mono-sm font-semibold">
              <LinkTicket ticket={demanda.ticket} />
            </span>
          </DadoCard>
          <DadoCard rotulo="Responsável">
            {demanda.responsavel?.nome_completo ?? 'Sem responsável'}
          </DadoCard>
          <DadoCard rotulo="Prioridade">
            <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
          </DadoCard>
        </ZonaCorpo>
        <ZonaRodape>
          <Sla demanda={demanda} />
          <Button
            as={Link}
            to={caminhoDemanda(demanda.id_demanda)}
            variant="link"
            iconEnd="arrow_forward"
            aria-label={`Ver detalhes de ${demanda.codigo}`}
          >
            Ver detalhes
          </Button>
        </ZonaRodape>
      </Card>
    </li>
  )
}
