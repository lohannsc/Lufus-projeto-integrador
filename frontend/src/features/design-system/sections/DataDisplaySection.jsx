import { useState } from 'react'
import Avatar from '@/components/ui/Avatar'
import Breadcrumb from '@/components/ui/Breadcrumb'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import FilterChips from '@/components/ui/FilterChips'
import SegmentedControl from '@/components/ui/SegmentedControl'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import Tabs from '@/components/ui/Tabs'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import CatalogSection, { Specimen } from '../CatalogSection'

// Dados fictícios, apenas para demonstrar os componentes.
const rows = [
  {
    code: 'DM-0001',
    title: 'Exemplo de registro A',
    status: 'Em atendimento',
    prioridade: 'Alta',
    responsavel: 'Pessoa Exemplo',
  },
  {
    code: 'DM-0002',
    title: 'Exemplo de registro B',
    status: 'Pendente',
    prioridade: 'Média',
    responsavel: 'Outra Pessoa',
  },
  {
    code: 'DM-0003',
    title: 'Exemplo de registro C',
    status: 'Encerrada',
    prioridade: 'Baixa',
    responsavel: 'Pessoa Exemplo',
  },
]

export default function DataDisplaySection() {
  const [tab, setTab] = useState('a')
  const [filter, setFilter] = useState('todos')
  const [view, setView] = useState('grid')

  return (
    <CatalogSection
      id="dados"
      title="Cards, tabelas e navegação interna"
      description="Superfícies brancas com borda suave e elevação de card. Os conteúdos abaixo são fictícios e servem apenas para demonstrar os componentes."
    >
      <Specimen title="Cards" className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            icon="layers"
            title="Título do card"
            subtitle="Subtítulo descritivo do conteúdo"
            action={<Button variant="link">Ver todos</Button>}
          />
          <p className="mt-4 font-body text-body-sm text-light-on-surface-variant">
            Conteúdo do card com padding <code className="font-label text-label-sm">p-section</code>{' '}
            e raio <code className="font-label text-label-sm">rounded-md</code>.
          </p>
        </Card>
        <Card radius="lg">
          <CardHeader
            icon="insights"
            iconTone="secondary"
            title="Card de painel"
            subtitle="Raio rounded-lg (22px)"
          />
        </Card>
        <Card interactive tabIndex={0} padding="md">
          <p className="font-title text-title-md">Card interativo</p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Eleva ao passar o mouse.
          </p>
        </Card>
        <Card selected padding="md">
          <p className="font-title text-title-md">Card selecionado</p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Borda na cor primária.
          </p>
        </Card>
      </Specimen>

      <Specimen title="Cards de indicador" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Indicador" value="148" helper="Texto auxiliar" />
        <StatCard
          label="Indicador"
          value="136"
          valueTone="success"
          helper="Tom success"
          helperTone="success"
        />
        <StatCard
          label="Indicador"
          value="12"
          valueTone="warning"
          helper="Tom warning"
          helperTone="warning"
        />
        <StatCard label="Indicador" value="94%" valueTone="primary" helper="Tom primary" />
      </Specimen>

      <Specimen title="Tabela" className="block">
        <Card padding="none">
          <Table className="min-w-[760px]">
            <THead>
              <tr>
                <TH>Código</TH>
                <TH>Título</TH>
                <TH>Status</TH>
                <TH>Prioridade</TH>
                <TH>Responsável</TH>
                <TH align="right">Ações</TH>
              </tr>
            </THead>
            <TBody>
              {rows.map((row, index) => (
                <TR key={row.code} selected={index === 0}>
                  <TD variant="mono">{row.code}</TD>
                  <TD variant="title">{row.title}</TD>
                  <TD>
                    <StatusBadge type="demanda" value={row.status} />
                  </TD>
                  <TD>
                    <StatusBadge type="prioridade" value={row.prioridade} />
                  </TD>
                  <TD>
                    <span className="flex items-center gap-2">
                      <Avatar name={row.responsavel} />
                      {row.responsavel}
                    </span>
                  </TD>
                  <TD align="right">
                    <Button variant="link">Detalhes</Button>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      </Specimen>

      <Specimen title="Abas" className="block">
        <Tabs
          label="Exemplo de abas"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'a', label: 'Aba ativa', icon: 'person', count: 6 },
            { value: 'b', label: 'Outra aba', icon: 'groups', count: 14 },
            { value: 'c', label: 'Sem contagem' },
          ]}
        />
        <div className="mt-4">
          <Tabs
            label="Abas compactas"
            size="md"
            value={tab}
            onChange={setTab}
            items={[
              { value: 'a', label: 'Compacta A' },
              { value: 'b', label: 'Compacta B' },
              { value: 'c', label: 'Compacta C' },
            ]}
          />
        </div>
      </Specimen>

      <Specimen title="Filtros e alternância de visualização">
        <FilterChips
          label="Filtrar por situação"
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'todos', label: 'Todos', count: 148 },
            { value: 'ativos', label: 'Ativos', count: 136 },
            { value: 'inativos', label: 'Inativos', count: 12 },
          ]}
        />
        <SegmentedControl
          label="Modo de visualização"
          value={view}
          onChange={setView}
          items={[
            { value: 'grid', icon: 'grid_view', label: 'Cards' },
            { value: 'list', icon: 'format_list_bulleted', label: 'Lista' },
          ]}
        />
      </Specimen>

      <Specimen title="Avatar e trilha de retorno" className="flex flex-col items-start gap-4">
        <div className="flex items-center gap-3">
          <Avatar name="Pessoa Exemplo" size="sm" />
          <Avatar name="Pessoa Exemplo" size="md" />
          <Avatar name="Pessoa Exemplo" size="lg" />
        </div>
        <Breadcrumb
          back={{ label: 'Voltar à lista', onClick: () => {} }}
          current="Registro atual"
        />
        <Breadcrumb back={{ label: 'Demandas', onClick: () => {} }} current="DM-0001" mono />
      </Specimen>
    </CatalogSection>
  )
}
