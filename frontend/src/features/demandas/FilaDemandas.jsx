import { useState } from 'react'
import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Input from '@/components/ui/Input'
import SegmentedControl from '@/components/ui/SegmentedControl'
import Select from '@/components/ui/Select'
import StatusBadge from '@/components/ui/StatusBadge'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { caminhoDemanda } from '@/app/paths'
import { cn } from '@/lib/cn'
import {
  CardDemanda,
  CardDemandaCompacto,
  PainelEmAtendimento,
  PainelSelecionada,
  Sla,
} from './componentes'
import { textoIdade } from '@/features/visao-geral/indicadores'
import { ORDENACOES, correspondeBusca, ordenar } from './regras'

/*
 * Fila de Demandas (Minha Fila e Fila Geral da Equipe): busca por Demanda,
 * Ticket, título ou responsável; filtro por status; ordenação; alternância
 * entre cards e lista (Fila da Equipe); painel da Demanda selecionada e
 * resumo lateral (`resumo`).
 *
 * `layout="paineis"` (Atendimento em equipe): painel da fila e painel "Em
 * atendimento" lado a lado quando há largura (container query); abaixo disso,
 * uma coluna na ordem: cabeçalho e filtros, resumo, cards e "Em atendimento".
 * Os cards passam de três para duas e uma coluna conforme a largura da fila.
 * Só a lista de cards rola: cabeçalho, filtros e resumo ficam visíveis. Com os
 * painéis lado a lado, a coluna da fila ocupa a altura da tela; empilhada, a
 * lista tem altura máxima (no celular, sem rolagem interna).
 * `rotulo` é o nome acessível da região quando o título visível é mais curto.
 */

const TODOS = ''

export default function FilaDemandas({
  titulo,
  icon,
  demandas,
  resumo,
  filtrosExtras,
  mostrarAtendente = false,
  permitirLista = false,
  vazio,
  layout = 'empilhado',
  rotulo = titulo,
}) {
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState(TODOS)
  const [ordem, setOrdem] = useState(ORDENACOES[0].value)
  const [visualizacao, setVisualizacao] = useState('cards')
  const [idSelecionada, setIdSelecionada] = useState(null)

  const statusPresentes = [...new Map(demandas.map((d) => [d.status.codigo, d.status])).values()]
  const visiveis = ordenar(
    demandas
      .filter((d) => correspondeBusca(d, busca))
      .filter((d) => status === TODOS || d.status.codigo === status),
    ordem,
  )
  const selecionada = visiveis.find((d) => d.id_demanda === idSelecionada) ?? visiveis[0] ?? null
  const paineis = layout === 'paineis'

  const filtros = (
    <div role="search" className="flex flex-wrap items-center gap-gutter-sm">
      {filtrosExtras}
      <div className={paineis ? 'min-w-56 flex-[2]' : 'w-full sm:w-64'}>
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
      <div className={paineis ? 'min-w-40 flex-1' : 'w-full sm:w-52'}>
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
      <div className={paineis ? 'min-w-40 flex-1' : 'w-full sm:w-52'}>
        <Select
          size="sm"
          aria-label="Ordenar demandas"
          value={ordem}
          onChange={(event) => setOrdem(event.target.value)}
          options={ORDENACOES}
        />
      </div>
      {permitirLista && (
        <SegmentedControl
          label="Visualização"
          value={visualizacao}
          onChange={setVisualizacao}
          items={[
            { value: 'cards', icon: 'grid_view', label: 'Cards' },
            { value: 'lista', icon: 'list', label: 'Lista' },
          ]}
          className={paineis ? 'shrink-0' : 'sm:ml-auto'}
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

  if (paineis) {
    const lista = visualizacao === 'lista'
    return (
      <section aria-label={rotulo} className="@container/atendimento">
        <div
          className={cn(
            'grid grid-cols-1 items-start gap-section',
            !lista && '@6xl/atendimento:grid-cols-2',
          )}
        >
          {/* Painel da fila: cabeçalho e filtros, resumo e cards. */}
          <div
            className={cn(
              '@container/fila flex min-w-0 flex-col gap-section',
              !lista && '@6xl/atendimento:h-[calc(100dvh-3.5rem)] @6xl/atendimento:min-h-[40rem]',
            )}
          >
            <Card className="flex shrink-0 flex-col gap-gutter-md">
              <h2 className="font-title text-title-lg text-light-on-surface">
                {titulo} ({demandas.length})
              </h2>
              {filtros}
            </Card>
            <div className="shrink-0">{resumo}</div>
            {!visiveis.length ? (
              <Card padding="none">{nenhuma}</Card>
            ) : lista ? (
              <ListaDemandas demandas={visiveis} />
            ) : (
              <ul
                aria-label={`Cards: ${rotulo}`}
                className={cn(
                  // Rolagem interna; o recuo evita cortar o destaque do card selecionado.
                  '-m-1 grid grid-cols-1 content-start gap-gutter-md p-1',
                  '@xl/fila:max-h-[36rem] @xl/fila:grid-cols-2 @xl/fila:overflow-y-auto @5xl/fila:grid-cols-3',
                  '@6xl/atendimento:max-h-none @6xl/atendimento:min-h-0 @6xl/atendimento:flex-1',
                )}
              >
                {visiveis.map((demanda) => (
                  <CardDemandaCompacto
                    key={demanda.id_demanda}
                    demanda={demanda}
                    selecionada={demanda.id_demanda === selecionada?.id_demanda}
                    onSelecionar={() => setIdSelecionada(demanda.id_demanda)}
                  />
                ))}
              </ul>
            )}
          </div>
          {!lista && <PainelEmAtendimento demanda={selecionada} />}
        </div>
      </section>
    )
  }

  return (
    <>
      <Card as="section" aria-label={titulo} className="flex flex-col gap-gutter-lg">
        <CardHeader icon={icon} title={`${titulo} (${demandas.length})`} />
        {filtros}

        {!visiveis.length ? (
          nenhuma
        ) : visualizacao === 'lista' ? (
          <ListaDemandas demandas={visiveis} />
        ) : (
          <ul
            aria-label={`Cards: ${titulo}`}
            className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 xl:grid-cols-3"
          >
            {visiveis.map((demanda) => (
              <CardDemanda
                key={demanda.id_demanda}
                demanda={demanda}
                mostrarAtendente={mostrarAtendente}
                selecionada={demanda.id_demanda === selecionada?.id_demanda}
                onSelecionar={() => setIdSelecionada(demanda.id_demanda)}
              />
            ))}
          </ul>
        )}
      </Card>

      <div className="grid grid-cols-1 items-start gap-section xl:grid-cols-12">
        <div className="xl:col-span-8">
          {selecionada && visualizacao === 'cards' ? (
            <PainelSelecionada demanda={selecionada} />
          ) : null}
        </div>
        <div className="xl:col-span-4">{resumo}</div>
      </div>
    </>
  )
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
