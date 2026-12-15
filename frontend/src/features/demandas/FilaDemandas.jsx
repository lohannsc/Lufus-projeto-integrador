import { useState } from 'react'
import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { IconBubble } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Input from '@/components/ui/Input'
import SegmentedControl from '@/components/ui/SegmentedControl'
import Select from '@/components/ui/Select'
import StatusBadge from '@/components/ui/StatusBadge'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { caminhoDemanda } from '@/app/paths'
import { GRADE_LATERAL } from '@/components/layout/grade'
import { cn } from '@/lib/cn'
import { CardDemandaCompacto, PainelEmAtendimento, PainelSelecionada, Sla } from './componentes'
import DetalhesDemandaModal from './DetalhesDemandaModal'
import { textoIdade } from '@/features/visao-geral/indicadores'
import { ORDENACOES, correspondeBusca, ordenar } from './regras'

/*
 * Fila de Demandas (Minha Fila e Fila Geral da Equipe): busca por Demanda,
 * Ticket, título ou responsável; filtro por status; ordenação; alternância
 * entre cards e lista (Fila da Equipe); painel da Demanda selecionada e
 * resumo lateral (`resumo`).
 *
 * Layout (proposta v2 atendimento_em_equipe): grade GRADE_LATERAL — título, filtros e
 * mini-cards 3 × 2 com paginação à esquerda; resumo à direita. Abaixo, o
 * painel da Demanda escolhida: `painel="em-atendimento"` (Fila da equipe) ou
 * `painel="selecionada"` (Minha Fila, cabeçalho em 3 níveis).
 * `rotuloContador`: texto do contador no rodapé da caixa de cards.
 * `rotulo` é o nome acessível da região quando o título visível é mais curto.
 */

const TODOS = ''
const SEM_RESPONSAVEL = 'sem-responsavel'
/** Mini-cards por página (proposta v2: grade 3 × 2 com paginação). */
const POR_PAGINA = 6

const situacaoSla = (d) =>
  d.sla.situacao === 'vencido' || d.sla.situacao === 'proximo' ? d.sla.situacao : 'no-prazo'

export default function FilaDemandas({
  titulo,
  demandas,
  resumo,
  filtrosExtras,
  mostrarAtendente = false,
  permitirLista = false,
  vazio,
  painel = 'em-atendimento',
  rotuloContador = 'Caixa das demandas',
  rotulo = titulo,
}) {
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState(TODOS)
  const [ordem, setOrdem] = useState(ORDENACOES[0].value)
  const [visualizacao, setVisualizacao] = useState('cards')
  const [idSelecionada, setIdSelecionada] = useState(null)
  // Filtros extras do Atendimento em equipe (proposta v2).
  const [prioridade, setPrioridade] = useState(TODOS)
  const [responsavel, setResponsavel] = useState(TODOS)
  const [sla, setSla] = useState(TODOS)
  const [pagina, setPagina] = useState(1)
  // Demanda aberta no modal (duplo clique no card).
  const [aberta, setAberta] = useState(null)

  const statusPresentes = [...new Map(demandas.map((d) => [d.status.codigo, d.status])).values()]
  const visiveis = ordenar(
    demandas
      .filter((d) => correspondeBusca(d, busca))
      .filter((d) => status === TODOS || d.status.codigo === status)
      .filter((d) => prioridade === TODOS || d.prioridade.codigo === prioridade)
      .filter(
        (d) =>
          responsavel === TODOS ||
          (responsavel === SEM_RESPONSAVEL
            ? !d.responsavel
            : String(d.responsavel?.id_usuario) === responsavel),
      )
      .filter((d) => sla === TODOS || situacaoSla(d) === sla),
    ordem,
  )
  const prioridadesPresentes = [
    ...new Map(demandas.map((d) => [d.prioridade.codigo, d.prioridade])).values(),
  ]
  const responsaveisPresentes = [
    ...new Map(
      demandas.filter((d) => d.responsavel).map((d) => [d.responsavel.id_usuario, d.responsavel]),
    ).values(),
  ].sort((a, b) => a.nome_completo.localeCompare(b.nome_completo))
  const selecionada = visiveis.find((d) => d.id_demanda === idSelecionada) ?? visiveis[0] ?? null
  // Filtros de prioridade, responsável e SLA: só na fila da equipe.
  const filtrosEquipe = mostrarAtendente

  const filtros = (
    <div role="search" className="flex flex-wrap items-center gap-gutter-sm">
      {filtrosExtras}
      <div className="min-w-56 flex-[2]">
        <Input
          type="search"
          icon="search"
          size="sm"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Buscar por demanda ou ticket..."
          aria-label="Buscar demandas"
        />
      </div>
      <div className="min-w-40 flex-1">
        <Select
          size="sm"
          aria-label="Filtrar por status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value={TODOS}>Todos os status</option>
          {statusPresentes.map((s) => (
            <option key={s.codigo} value={s.codigo}>
              {s.nome}
            </option>
          ))}
        </Select>
      </div>
      <div className="min-w-40 flex-1">
        <Select
          size="sm"
          aria-label="Ordenar demandas"
          value={ordem}
          onChange={(event) => setOrdem(event.target.value)}
          options={ORDENACOES}
        />
      </div>
      {filtrosEquipe && (
        <>
          <div className="min-w-40 flex-1">
            <Select
              size="sm"
              aria-label="Filtrar por prioridade"
              value={prioridade}
              onChange={(event) => setPrioridade(event.target.value)}
            >
              <option value={TODOS}>Todas as prioridades</option>
              {prioridadesPresentes.map((p) => (
                <option key={p.codigo} value={p.codigo}>
                  {p.nome}
                </option>
              ))}
            </Select>
          </div>
          <div className="min-w-40 flex-1">
            <Select
              size="sm"
              aria-label="Filtrar por responsável"
              value={responsavel}
              onChange={(event) => setResponsavel(event.target.value)}
            >
              <option value={TODOS}>Todos os responsáveis</option>
              <option value={SEM_RESPONSAVEL}>Sem responsável</option>
              {responsaveisPresentes.map((r) => (
                <option key={r.id_usuario} value={String(r.id_usuario)}>
                  {r.nome_completo}
                </option>
              ))}
            </Select>
          </div>
          <div className="min-w-40 flex-1">
            <Select
              size="sm"
              aria-label="Filtrar por situação do SLA"
              value={sla}
              onChange={(event) => setSla(event.target.value)}
            >
              <option value={TODOS}>Todas as situações de SLA</option>
              <option value="vencido">Vencido</option>
              <option value="proximo">Próximo do vencimento</option>
              <option value="no-prazo">No prazo</option>
            </Select>
          </div>
        </>
      )}
      {permitirLista && (
        <SegmentedControl
          label="Visualização"
          value={visualizacao}
          onChange={setVisualizacao}
          items={[
            { value: 'cards', icon: 'grid_view', label: 'Cards' },
            { value: 'lista', icon: 'list', label: 'Lista' },
          ]}
          className="shrink-0"
        />
      )}
    </div>
  )

  const nenhuma = (
    <EmptyState
      icon={demandas.length ? 'search_off' : 'inbox'}
      title={demandas.length ? 'Nenhuma demanda encontrada' : vazio.titulo}
      description={
        demandas.length
          ? 'Ajuste a busca ou o filtro de status para encontrar a demanda.'
          : vazio.descricao
      }
    />
  )

  {
    const lista = visualizacao === 'lista'
    const totalPaginas = Math.max(1, Math.ceil(visiveis.length / POR_PAGINA))
    const paginaAtual = Math.min(pagina, totalPaginas)
    const daPagina = visiveis.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA)
    return (
      <div className="flex flex-col gap-section">
        {/* Card único (título, filtros e lista) e resumo na coluna da direita. */}
        <section aria-label={rotulo} className={GRADE_LATERAL}>
          <Card as="div" padding="md" className="flex min-w-0 flex-col gap-gutter-lg">
            <div className="flex items-center gap-3">
              <IconBubble icon="assignment_ind" />
              <h2 className="font-headline text-headline-sm text-light-on-surface">{titulo}</h2>
            </div>
            {filtros}
            {!visiveis.length ? (
              nenhuma
            ) : lista ? (
              <ListaDemandas demandas={visiveis} />
            ) : (
              <>
                <ul
                  aria-label={`Cards: ${rotulo}`}
                  className="grid grid-cols-1 items-stretch gap-[14px] sm:grid-cols-2 lg:grid-cols-3"
                >
                  {daPagina.map((demanda) => (
                    <CardDemandaCompacto
                      key={demanda.id_demanda}
                      demanda={demanda}
                      selecionada={demanda.id_demanda === selecionada?.id_demanda}
                      onSelecionar={() => setIdSelecionada(demanda.id_demanda)}
                      onAbrir={() => setAberta(demanda)}
                    />
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {rotuloContador} ·{' '}
                    {visiveis.length === 1 ? '1 item' : `${visiveis.length} itens`}
                  </span>
                  {totalPaginas > 1 && (
                    <nav aria-label="Paginação da fila" className="flex items-center gap-1.5">
                      {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
                        <button
                          key={n}
                          type="button"
                          aria-label={`Página ${n}`}
                          aria-current={n === paginaAtual ? 'page' : undefined}
                          onClick={() => setPagina(n)}
                          className={cn(
                            'flex h-7 w-7 items-center justify-center rounded-full font-label text-label-sm tabular-nums',
                            n === paginaAtual
                              ? 'bg-light-on-surface text-light-surface-container-lowest'
                              : 'border border-[#eae4ee] bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low',
                          )}
                        >
                          {n}
                        </button>
                      ))}
                    </nav>
                  )}
                </div>
              </>
            )}
          </Card>
          <div className="flex min-w-0 flex-col [&>*]:flex-1">{resumo}</div>
        </section>
        {!lista &&
          (painel === 'selecionada' ? (
            selecionada && <PainelSelecionada demanda={selecionada} />
          ) : (
            <PainelEmAtendimento demanda={selecionada} />
          ))}
        {aberta && <DetalhesDemandaModal demanda={aberta} onClose={() => setAberta(null)} />}
      </div>
    )
  }
}

function ListaDemandas({ demandas }) {
  return (
    <div className="overflow-hidden rounded-md border border-light-outline-variant">
      <Table>
        <THead>
          <tr>
            <TH>Demanda</TH>
            <TH>Ticket e título</TH>
            <TH>Atendente</TH>
            <TH>Status</TH>
            <TH>Prioridade</TH>
            <TH>SLA</TH>
            <TH align="right">Ações</TH>
          </tr>
        </THead>
        <TBody>
          {demandas.map((d) => (
            <TR key={d.id_demanda}>
              <TD variant="mono" className="font-semibold text-light-primary">
                {d.codigo}
              </TD>
              <TD className="min-w-56">
                <span className="font-mono text-mono-sm font-semibold text-light-on-surface-variant">
                  {d.ticket.codigo}
                </span>{' '}
                {d.titulo}
                <span className="block text-light-on-surface-variant">
                  {textoIdade('Criada', d.data_criacao)}
                </span>
              </TD>
              <TD className="whitespace-nowrap">{d.responsavel?.nome_completo ?? '—'}</TD>
              <TD>
                <StatusBadge type="demanda" value={d.status.nome} className="whitespace-nowrap" />
              </TD>
              <TD>
                <StatusBadge type="prioridade" value={d.prioridade.nome} />
              </TD>
              <TD className="whitespace-nowrap">
                <Sla demanda={d} />
              </TD>
              <TD align="right">
                <Button
                  as={Link}
                  to={caminhoDemanda(d.id_demanda)}
                  variant="secondary"
                  size="sm"
                  aria-label={`Abrir ${d.codigo}`}
                >
                  Abrir
                </Button>
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
    </div>
  )
}
