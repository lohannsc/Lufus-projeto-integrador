import { useState } from 'react'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { Tab, TabList } from '@/components/ui/Tabs'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useCatalogoServicos } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { BarraLista, Busca, Nota, PaginaGerenciamento, Situacao } from './componentes'
import { contem } from './regras'

/*
 * Gerenciamento — Catálogo de Serviços (Sitemap v1.1, Configurações gerenciais).
 * Catálogo dos serviços do Checklist ("Serviços realizados"), independente da
 * classificação da Demanda (Documento Mestre §12.7), em três abas:
 * - Grupos de Serviços;
 * - Serviços (com o grupo e a disponibilidade para inclusão no Checklist);
 * - Pendentes de classificação (serviços cadastrados sem grupo).
 * Consulta (GET /catalogo-servicos): a manutenção do catálogo ainda não tem
 * operação na camada de dados.
 */

const ABAS = [
  { valor: 'grupos', rotulo: 'Grupos de Serviços', icone: 'folder' },
  { valor: 'servicos', rotulo: 'Serviços', icone: 'build' },
  { valor: 'pendentes', rotulo: 'Pendentes de classificação', icone: 'pending_actions' },
]

export default function CatalogoServicosPage() {
  const catalogo = useCatalogoServicos()
  return (
    <PaginaGerenciamento>
      <AguardarConsultas
        queries={[catalogo]}
        titulo="Não foi possível carregar o catálogo de serviços"
        carregando="Carregando o catálogo de serviços"
      >
        {() => <Catalogo catalogo={catalogo.data} />}
      </AguardarConsultas>
    </PaginaGerenciamento>
  )
}

function Catalogo({ catalogo }) {
  const [aba, setAba] = useState('grupos')
  const [busca, setBusca] = useState('')
  const pendentes = catalogo.servicos.filter((s) => s.pendente_classificacao)
  const contagem = {
    grupos: catalogo.grupos_servicos.length,
    servicos: catalogo.servicos.length,
    pendentes: pendentes.length,
  }

  return (
    <Card as="section" aria-label="Catálogo de Serviços" padding="none" className="flex flex-col">
      <div className="flex flex-col gap-gutter-md p-gutter-xl">
        <TabList label="Abas do catálogo" size="sm">
          {ABAS.map((a) => (
            <Tab
              key={a.valor}
              size="sm"
              icon={a.icone}
              active={aba === a.valor}
              onClick={() => setAba(a.valor)}
            >
              {a.rotulo} <span className="tabular-nums">({contagem[a.valor]})</span>
            </Tab>
          ))}
        </TabList>
        <BarraLista>
          <Busca
            label="Buscar no catálogo"
            placeholder="Buscar por nome..."
            value={busca}
            onChange={setBusca}
          />
        </BarraLista>
      </div>
      {aba === 'grupos' ? (
        <Grupos catalogo={catalogo} busca={busca} />
      ) : (
        <Servicos servicos={aba === 'pendentes' ? pendentes : catalogo.servicos} busca={busca} />
      )}
      <div className="px-gutter-xl pb-gutter-xl">
        <Nota>
          Este catálogo alimenta a busca de &quot;Serviços realizados&quot; nas demandas. Serviços
          pendentes de classificação continuam disponíveis até receberem um grupo.
        </Nota>
      </div>
    </Card>
  )
}

function Grupos({ catalogo, busca }) {
  const grupos = catalogo.grupos_servicos.filter((g) => contem(busca, g.nome))
  if (!grupos.length) return <Vazio />
  return (
    <Table aria-label="Grupos de Serviços">
      <THead>
        <tr>
          <TH>Grupo</TH>
          <TH>Serviços</TH>
          <TH>Situação</TH>
        </tr>
      </THead>
      <TBody>
        {grupos.map((grupo) => (
          <TR key={grupo.id_grupo_servico}>
            <TD className="text-body-md">{grupo.nome}</TD>
            <TD variant="numero">
              {
                catalogo.servicos.filter(
                  (s) => s.grupo?.id_grupo_servico === grupo.id_grupo_servico,
                ).length
              }
            </TD>
            <TD>
              <Situacao ativo={grupo.ativo} />
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  )
}

function Servicos({ servicos, busca }) {
  const visiveis = servicos.filter((s) => contem(busca, s.nome, s.grupo?.nome))
  if (!visiveis.length) return <Vazio />
  return (
    <Table aria-label="Serviços do catálogo">
      <THead>
        <tr>
          <TH>Serviço</TH>
          <TH>Grupo</TH>
          <TH>Disponível no Checklist</TH>
          <TH>Situação</TH>
        </tr>
      </THead>
      <TBody>
        {visiveis.map((servico) => (
          <TR key={servico.id_servico_catalogo}>
            <TD className="text-body-md">{servico.nome}</TD>
            <TD>
              {servico.grupo?.nome ?? (
                <span className="text-light-on-surface-variant">Pendente de classificação</span>
              )}
            </TD>
            <TD>{servico.disponivel ? 'Sim' : 'Não'}</TD>
            <TD>
              <Situacao ativo={servico.ativo} />
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  )
}

function Vazio() {
  return (
    <EmptyState
      icon="search_off"
      title="Nenhum item encontrado"
      description="Ajuste a busca ou escolha outra aba."
    />
  )
}
