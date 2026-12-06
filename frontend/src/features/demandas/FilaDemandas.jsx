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
import { CardDemanda, PainelSelecionada, Sla } from './componentes'
import { ORDENACOES, correspondeBusca, ordenar } from './regras'

/*
 * Fila de Demandas (Minha Fila e Fila Geral da Equipe): busca por Demanda,
 * Ticket, título ou responsável; filtro por status; ordenação; alternância
 * entre cards e lista (Fila da Equipe); painel da Demanda selecionada e
 * resumo lateral (`resumo`).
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

  return (
    <>
      <Card as="section" aria-label={titulo} className="flex flex-col gap-gutter-lg">
        <CardHeader icon={icon} title={`${titulo} (${demandas.length})`} />
        <div role="search" className="flex flex-wrap items-center gap-gutter-sm">
          {filtrosExtras}
          <div className="w-full sm:w-64">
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
          <div className="w-full sm:w-52">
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
          <div className="w-full sm:w-52">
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
              className="sm:ml-auto"
            />
          )}
        </div>

        {!visiveis.length ? (
          <EmptyState
            icon={demandas.length ? 'search_off' : 'inbox'}
            title={demandas.length ? 'Nenhuma demanda encontrada' : vazio.titulo}
            description={
              demandas.length
                ? 'Ajuste a busca ou o filtro de status para encontrar a demanda.'
                : vazio.descricao
            }
          />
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
              <TD variant="mono" className="text-light-primary">
                {d.codigo}
              </TD>
              <TD className="min-w-56">
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {d.ticket.codigo}
                </span>{' '}
                {d.titulo}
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
