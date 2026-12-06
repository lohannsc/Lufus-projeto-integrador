import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useCatalogo, useDepartamentos, useEquipes } from '@/services/queries'
import { plural } from '@/features/visao-geral/indicadores'
import { AguardarConsultas } from '@/features/triagem/componentes'
import {
  AcaoIndisponivel,
  BarraLista,
  Busca,
  Nota,
  PaginaGerenciamento,
  Situacao,
} from './componentes'
import { contem, ehGerente } from './regras'

/*
 * Gerenciamento — Categorias, Subcategorias, Tipos de Serviço e Serviços
 * (gerenciamento_categorias, _subcategorias, _tipos_de_servi_o e _servi_os).
 *
 * Catálogo de classificação (GET /catalogo), na hierarquia Categoria →
 * Subcategoria → Tipo de Serviço → Serviço (RN §3.2 e §10.1). Cada contagem
 * leva ao nível seguinte já filtrado (`?categoria`, `?subcategoria`, `?tipo`).
 * A Subcategoria mostra a Equipe vinculada, do mesmo Departamento da Categoria.
 *
 * Criar, editar e inativar ainda não têm operação na camada de dados: o
 * catálogo é somente leitura e a ação "Nova" aparece desabilitada ao Gerente.
 */

const TODOS = ''

function Catalogo({ children }) {
  const catalogo = useCatalogo()
  const equipes = useEquipes()
  const departamentos = useDepartamentos()
  return (
    <PaginaGerenciamento>
      <AguardarConsultas
        queries={[catalogo, equipes, departamentos]}
        titulo="Não foi possível carregar o catálogo"
        carregando="Carregando o catálogo"
      >
        {() => {
          const { categorias, subcategorias, tipos_servico: tipos, servicos } = catalogo.data
          const nome = (lista, campo) => (id) => lista.find((item) => item[campo] === id)?.nome
          const subcategoriaDe = (idTipo) =>
            subcategorias.find(
              (s) =>
                s.id_subcategoria ===
                tipos.find((t) => t.id_tipo_servico === idTipo)?.id_subcategoria,
            )
          return children({
            categorias,
            subcategorias,
            tipos,
            servicos,
            nomeCategoria: nome(categorias, 'id_categoria'),
            nomeSubcategoria: nome(subcategorias, 'id_subcategoria'),
            nomeEquipe: nome(equipes.data, 'id_equipe'),
            nomeDepartamento: nome(departamentos.data, 'id_departamento'),
            subcategoriaDe,
          })
        }}
      </AguardarConsultas>
    </PaginaGerenciamento>
  )
}

/** Lista do catálogo: busca, filtro do nível superior e ação "Nova" (indisponível). */
function ListaCatalogo({ titulo, nova, busca, filtro, colunas, linhas, vazio }) {
  const { user } = useSession()
  return (
    <Card as="section" aria-label={titulo} padding="none" className="flex flex-col">
      <div className="p-gutter-xl">
        <BarraLista
          acao={ehGerente(user) && <AcaoIndisponivel icon="add">{nova}</AcaoIndisponivel>}
        >
          {busca}
          {filtro}
        </BarraLista>
      </div>
      {linhas.length ? (
        <Table>
          <THead>
            <tr>
              {colunas.map((coluna) => (
                <TH key={coluna}>{coluna}</TH>
              ))}
            </tr>
          </THead>
          <TBody>{linhas}</TBody>
        </Table>
      ) : (
        <EmptyState title={vazio} description="Ajuste a busca ou o filtro." />
      )}
      <div className="p-gutter-xl">
        <Nota>
          Catálogo somente leitura nesta versão: criação, edição e inativação ainda não estão
          disponíveis. Registros inativados preservam o histórico.
        </Nota>
      </div>
    </Card>
  )
}

/** Filtro por nível superior guardado na URL (`?categoria=1`). */
function useFiltroUrl(parametro) {
  const [params, setParams] = useSearchParams()
  const valor = params.get(parametro) ?? TODOS
  const alterar = (novo) => setParams(novo ? { [parametro]: novo } : {}, { replace: true })
  return [valor, alterar]
}

function FiltroSelect({ label, todos, value, onChange, opcoes }) {
  return (
    <div className="w-full sm:w-64">
      <Select
        size="sm"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value={TODOS}>{todos}</option>
        {opcoes.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </div>
  )
}

function LinkContagem({ to, n, singular, pluralForma, rotulo }) {
  return (
    <Button as={Link} to={to} variant="link" aria-label={rotulo}>
      {plural(n, singular, pluralForma)}
    </Button>
  )
}

export function CategoriasPage() {
  return <Catalogo>{(dados) => <Categorias {...dados} />}</Catalogo>
}

function Categorias({ categorias, subcategorias, nomeDepartamento }) {
  const [busca, setBusca] = useState('')
  const visiveis = categorias.filter((c) =>
    contem(busca, c.nome, nomeDepartamento(c.id_departamento)),
  )
  return (
    <ListaCatalogo
      titulo="Categorias"
      nova="Nova categoria"
      vazio="Nenhuma categoria encontrada"
      busca={
        <Busca
          label="Buscar categorias"
          placeholder="Buscar categoria ou departamento..."
          value={busca}
          onChange={setBusca}
        />
      }
      colunas={['Categoria', 'Departamento', 'Subcategorias', 'Status']}
      linhas={visiveis.map((categoria) => {
        const n = subcategorias.filter((s) => s.id_categoria === categoria.id_categoria).length
        return (
          <TR key={categoria.id_categoria}>
            <TD className="text-body-md">{categoria.nome}</TD>
            <TD>{nomeDepartamento(categoria.id_departamento)}</TD>
            <TD>
              <LinkContagem
                to={`${PATHS.gerenciamentoSubcategorias}?categoria=${categoria.id_categoria}`}
                n={n}
                singular="subcategoria"
                rotulo={`Subcategorias de ${categoria.nome}`}
              />
            </TD>
            <TD>
              <Situacao ativo={categoria.ativo} feminino />
            </TD>
          </TR>
        )
      })}
    />
  )
}

export function SubcategoriasPage() {
  return <Catalogo>{(dados) => <Subcategorias {...dados} />}</Catalogo>
}

function Subcategorias({ categorias, subcategorias, tipos, nomeCategoria, nomeEquipe }) {
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useFiltroUrl('categoria')
  const visiveis = subcategorias
    .filter((s) => categoria === TODOS || String(s.id_categoria) === categoria)
    .filter((s) => contem(busca, s.nome, nomeCategoria(s.id_categoria), nomeEquipe(s.id_equipe)))
  return (
    <ListaCatalogo
      titulo="Subcategorias"
      nova="Nova subcategoria"
      vazio="Nenhuma subcategoria encontrada"
      busca={
        <Busca
          label="Buscar subcategorias"
          placeholder="Buscar subcategoria, categoria ou equipe..."
          value={busca}
          onChange={setBusca}
        />
      }
      filtro={
        <FiltroSelect
          label="Categoria"
          todos="Todas as categorias"
          value={categoria}
          onChange={setCategoria}
          opcoes={categorias.map((c) => ({ value: String(c.id_categoria), label: c.nome }))}
        />
      }
      colunas={['Subcategoria', 'Categoria', 'Equipe vinculada', 'Tipos de serviço', 'Status']}
      linhas={visiveis.map((sub) => {
        const n = tipos.filter((t) => t.id_subcategoria === sub.id_subcategoria).length
        return (
          <TR key={sub.id_subcategoria}>
            <TD className="text-body-md">{sub.nome}</TD>
            <TD>{nomeCategoria(sub.id_categoria)}</TD>
            <TD>{nomeEquipe(sub.id_equipe)}</TD>
            <TD>
              <LinkContagem
                to={`${PATHS.gerenciamentoTiposServico}?subcategoria=${sub.id_subcategoria}`}
                n={n}
                singular="tipo"
                rotulo={`Tipos de serviço de ${sub.nome}`}
              />
            </TD>
            <TD>
              <Situacao ativo={sub.ativo} feminino />
            </TD>
          </TR>
        )
      })}
    />
  )
}

export function TiposServicoPage() {
  return <Catalogo>{(dados) => <TiposServico {...dados} />}</Catalogo>
}

function TiposServico({ subcategorias, tipos, servicos, nomeCategoria, nomeSubcategoria }) {
  const [busca, setBusca] = useState('')
  const [subcategoria, setSubcategoria] = useFiltroUrl('subcategoria')
  const categoriaDe = (idSub) =>
    nomeCategoria(subcategorias.find((s) => s.id_subcategoria === idSub)?.id_categoria)
  const visiveis = tipos
    .filter((t) => subcategoria === TODOS || String(t.id_subcategoria) === subcategoria)
    .filter((t) =>
      contem(busca, t.nome, nomeSubcategoria(t.id_subcategoria), categoriaDe(t.id_subcategoria)),
    )
  return (
    <ListaCatalogo
      titulo="Tipos de Serviço"
      nova="Novo tipo de serviço"
      vazio="Nenhum tipo de serviço encontrado"
      busca={
        <Busca
          label="Buscar tipos de serviço"
          placeholder="Buscar tipo, subcategoria ou categoria..."
          value={busca}
          onChange={setBusca}
        />
      }
      filtro={
        <FiltroSelect
          label="Subcategoria"
          todos="Todas as subcategorias"
          value={subcategoria}
          onChange={setSubcategoria}
          opcoes={subcategorias.map((s) => ({ value: String(s.id_subcategoria), label: s.nome }))}
        />
      }
      colunas={['Tipo de serviço', 'Subcategoria', 'Categoria', 'Serviços', 'Status']}
      linhas={visiveis.map((tipo) => {
        const n = servicos.filter((s) => s.id_tipo_servico === tipo.id_tipo_servico).length
        const sub = nomeSubcategoria(tipo.id_subcategoria)
        return (
          <TR key={tipo.id_tipo_servico}>
            <TD className="text-body-md">{tipo.nome}</TD>
            <TD>{sub}</TD>
            <TD>{categoriaDe(tipo.id_subcategoria)}</TD>
            <TD>
              <LinkContagem
                to={`${PATHS.gerenciamentoServicos}?tipo=${tipo.id_tipo_servico}`}
                n={n}
                singular="serviço"
                rotulo={`Serviços de ${sub} — ${tipo.nome}`}
              />
            </TD>
            <TD>
              <Situacao ativo={tipo.ativo} />
            </TD>
          </TR>
        )
      })}
    />
  )
}

export function ServicosPage() {
  return <Catalogo>{(dados) => <Servicos {...dados} />}</Catalogo>
}

function Servicos({ tipos, servicos, subcategoriaDe }) {
  const [busca, setBusca] = useState('')
  const [tipo, setTipo] = useFiltroUrl('tipo')
  const nomeTipo = (id) => {
    const t = tipos.find((item) => item.id_tipo_servico === id)
    return t ? `${subcategoriaDe(id)?.nome} — ${t.nome}` : '—'
  }
  const visiveis = servicos
    .filter((s) => tipo === TODOS || String(s.id_tipo_servico) === tipo)
    .filter((s) => contem(busca, s.nome, nomeTipo(s.id_tipo_servico)))
  return (
    <ListaCatalogo
      titulo="Serviços"
      nova="Novo serviço"
      vazio="Nenhum serviço encontrado"
      busca={
        <Busca
          label="Buscar serviços"
          placeholder="Buscar serviço, subcategoria ou tipo..."
          value={busca}
          onChange={setBusca}
        />
      }
      filtro={
        <FiltroSelect
          label="Tipo de serviço"
          todos="Todos os tipos de serviço"
          value={tipo}
          onChange={setTipo}
          opcoes={tipos.map((t) => ({
            value: String(t.id_tipo_servico),
            label: nomeTipo(t.id_tipo_servico),
          }))}
        />
      }
      colunas={['Serviço', 'Subcategoria', 'Tipo de serviço', 'Status']}
      linhas={visiveis.map((servico) => (
        <TR key={servico.id_servico}>
          <TD className="text-body-md">{servico.nome}</TD>
          <TD>{subcategoriaDe(servico.id_tipo_servico)?.nome}</TD>
          <TD>{tipos.find((t) => t.id_tipo_servico === servico.id_tipo_servico)?.nome}</TD>
          <TD>
            <Situacao ativo={servico.ativo} />
          </TD>
        </TR>
      ))}
    />
  )
}
