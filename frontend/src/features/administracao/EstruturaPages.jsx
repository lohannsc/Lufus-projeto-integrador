import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import StatCard from '@/components/ui/StatCard'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { caminhoDepartamentoAdmin, caminhoEquipeAdmin } from '@/app/paths'
import { useDepartamentos, useEquipes } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { Destaque } from '@/features/visao-geral/componentes'
import { plural } from '@/features/visao-geral/indicadores'
import { BarraLista, Busca, Nota, Situacao } from '@/features/gerenciamento/componentes'
import { contem, nomes } from '@/features/gerenciamento/regras'
import { CabecalhoLista, PaginaAdministracao } from './componentes'
import {
  DepartamentoModal,
  DepartamentoSituacao,
  EquipeModal,
  EquipeSituacao,
} from './EstruturaModais'
import { usuariosVinculados } from './regras'

/*
 * Administração — Departamentos e Equipes (RN §9 e §10.2).
 *
 * Cadastro estrutural: nome e, na equipe, o departamento. Função operacional e
 * supervisão são definidas na Alocação (Gerente). A Central de Triagem e suas
 * equipes padrão são protegidas; a inativação exige que não haja dependências.
 * Indicadores operacionais ficam no Gerenciamento (P-09).
 */

const TODOS = ''
const ativosDe = (lista) => lista.filter((item) => item.ativo).length

export function DepartamentosPage() {
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  return (
    <PaginaAdministracao>
      <AguardarConsultas
        queries={[departamentos, equipes]}
        titulo="Não foi possível carregar os departamentos"
        carregando="Carregando os departamentos"
      >
        {() => <Departamentos departamentos={departamentos.data} equipes={equipes.data} />}
      </AguardarConsultas>
    </PaginaAdministracao>
  )
}

function Departamentos({ departamentos, equipes }) {
  const [busca, setBusca] = useState('')
  const [novo, setNovo] = useState(false)
  const [situacaoDe, setSituacaoDe] = useState(null)
  const visiveis = departamentos.filter((d) =>
    contem(busca, d.nome, ...d.equipes.map((e) => e.nome)),
  )
  const equipesDo = (d) => equipes.filter((e) => e.id_departamento === d.id_departamento)
  const ativos = ativosDe(departamentos)
  return (
    <div className="flex flex-col gap-section">
      <Destaque
        titulo="Departamentos"
        descricao="Áreas da empresa atendidas pelo Lufus e suas equipes."
        label="Indicadores de departamentos"
      >
        <StatCard label="Departamentos cadastrados" value={departamentos.length} />
        <StatCard
          label="Departamentos ativos"
          value={ativos}
          helper={plural(departamentos.length - ativos, 'inativo')}
        />
        <StatCard label="Equipes ativas" value={ativosDe(equipes)} />
        <StatCard
          label="Sem equipe ativa"
          value={departamentos.filter((d) => d.ativo && !ativosDe(equipesDo(d))).length}
        />
      </Destaque>
      <Card as="section" aria-label="Departamentos" padding="none" className="overflow-hidden">
        <CabecalhoLista
          titulo="Lista de departamentos"
          acao={
            <Button icon="add" onClick={() => setNovo(true)}>
              Novo departamento
            </Button>
          }
        />
        <div className="p-gutter-xl">
          <BarraLista>
            <Busca
              label="Buscar departamentos"
              placeholder="Buscar departamento ou equipe..."
              value={busca}
              onChange={setBusca}
            />
          </BarraLista>
        </div>
        {visiveis.length ? (
          <Table>
            <THead>
              <tr>
                <TH>Departamento</TH>
                <TH>Equipes</TH>
                <TH>Usuários vinculados</TH>
                <TH>Situação</TH>
                <TH align="right">Ações</TH>
              </tr>
            </THead>
            <TBody>
              {visiveis.map((departamento) => (
                <TR key={departamento.id_departamento}>
                  <TD className="text-body-md">{departamento.nome}</TD>
                  <TD>{nomes(equipesDo(departamento))}</TD>
                  <TD variant="numero">
                    {usuariosVinculados(equipesDo(departamento), departamento.supervisores).length}
                  </TD>
                  <TD>
                    <Situacao ativo={departamento.ativo} padrao={departamento.padrao} />
                  </TD>
                  <TD align="right">
                    <Acoes
                      registro={departamento}
                      to={caminhoDepartamentoAdmin(departamento.id_departamento)}
                      onSituacao={() => setSituacaoDe(departamento)}
                    />
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : (
          <EmptyState
            title="Nenhum departamento encontrado"
            description="Ajuste a busca para encontrar o departamento."
          />
        )}
        <div className="p-gutter-xl">
          <Nota titulo="Estrutura protegida:">
            a Central de Triagem não pode ser renomeada, inativada ou excluída. Os demais
            departamentos só podem ser inativados sem equipes ativas, supervisores ou Demandas
            ativas.
          </Nota>
        </div>
      </Card>
      {novo && <DepartamentoModal onClose={() => setNovo(false)} />}
      {situacaoDe && (
        <DepartamentoSituacao departamento={situacaoDe} onClose={() => setSituacaoDe(null)} />
      )}
    </div>
  )
}

/** Ações da linha; estruturas padrão oferecem só os detalhes. */
function Acoes({ registro, to, onSituacao }) {
  return (
    <span className="inline-flex flex-wrap justify-end gap-2">
      <Button as={Link} to={to} variant="link" aria-label={`Detalhes de ${registro.nome}`}>
        Detalhes
      </Button>
      {!registro.padrao && (
        <Button
          variant="link"
          aria-label={`${registro.ativo ? 'Inativar' : 'Reativar'} ${registro.nome}`}
          onClick={onSituacao}
        >
          {registro.ativo ? 'Inativar' : 'Reativar'}
        </Button>
      )}
    </span>
  )
}

export function EquipesPage() {
  const equipes = useEquipes()
  const departamentos = useDepartamentos()
  return (
    <PaginaAdministracao>
      <AguardarConsultas
        queries={[equipes, departamentos]}
        titulo="Não foi possível carregar as equipes"
        carregando="Carregando as equipes"
      >
        {() => <Equipes equipes={equipes.data} departamentos={departamentos.data} />}
      </AguardarConsultas>
    </PaginaAdministracao>
  )
}

function Equipes({ equipes, departamentos }) {
  const [params, setParams] = useSearchParams()
  const [busca, setBusca] = useState('')
  const [nova, setNova] = useState(false)
  const [situacaoDe, setSituacaoDe] = useState(null)
  const departamento = params.get('departamento') ?? TODOS
  const visiveis = equipes
    .filter((e) => departamento === TODOS || String(e.id_departamento) === departamento)
    .filter((e) =>
      contem(busca, e.nome, e.departamento.nome, ...e.supervisores.map((s) => s.nome_completo)),
    )
  const ativas = ativosDe(equipes)

  return (
    <div className="flex flex-col gap-section">
      <Destaque
        titulo="Equipes"
        descricao="Equipes técnicas de cada departamento e equipes padrão da Central."
        label="Indicadores de equipes"
      >
        <StatCard label="Equipes cadastradas" value={equipes.length} />
        <StatCard
          label="Equipes ativas"
          value={ativas}
          helper={plural(equipes.length - ativas, 'inativa')}
        />
        <StatCard
          label="Equipes padrão"
          value={equipes.filter((e) => e.padrao).length}
          helper="Central de Triagem"
        />
        <StatCard
          label="Equipes sem membros"
          value={equipes.filter((e) => e.ativo && !e.membros.length).length}
        />
      </Destaque>
      <Card as="section" aria-label="Equipes" padding="none" className="overflow-hidden">
        <CabecalhoLista
          titulo="Lista de equipes"
          acao={
            <Button icon="add" onClick={() => setNova(true)}>
              Nova equipe
            </Button>
          }
        />
        <div className="p-gutter-xl">
          <BarraLista>
            <Busca
              label="Buscar equipes"
              placeholder="Buscar equipe, departamento ou supervisor..."
              value={busca}
              onChange={setBusca}
            />
            <div className="w-full sm:w-64">
              <Select
                size="sm"
                aria-label="Departamento"
                value={departamento}
                onChange={(event) =>
                  setParams(event.target.value ? { departamento: event.target.value } : {}, {
                    replace: true,
                  })
                }
              >
                <option value={TODOS}>Todos os departamentos</option>
                {departamentos.map((d) => (
                  <option key={d.id_departamento} value={String(d.id_departamento)}>
                    {d.nome}
                  </option>
                ))}
              </Select>
            </div>
          </BarraLista>
        </div>
        {visiveis.length ? (
          <Table>
            <THead>
              <tr>
                <TH>Equipe</TH>
                <TH>Departamento</TH>
                <TH>Supervisor</TH>
                <TH>Membros</TH>
                <TH>Situação</TH>
                <TH align="right">Ações</TH>
              </tr>
            </THead>
            <TBody>
              {visiveis.map((equipe) => (
                <TR key={equipe.id_equipe}>
                  <TD className="text-body-md">{equipe.nome}</TD>
                  <TD>{equipe.departamento.nome}</TD>
                  <TD>{nomes(equipe.supervisores, 'nome_completo')}</TD>
                  <TD variant="numero">{equipe.membros.length}</TD>
                  <TD>
                    <Situacao ativo={equipe.ativo} feminino padrao={equipe.padrao} />
                  </TD>
                  <TD align="right">
                    <Acoes
                      registro={equipe}
                      to={caminhoEquipeAdmin(equipe.id_equipe)}
                      onSituacao={() => setSituacaoDe(equipe)}
                    />
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : (
          <EmptyState
            title="Nenhuma equipe encontrada"
            description="Ajuste a busca ou o filtro de departamento."
          />
        )}
        <div className="p-gutter-xl">
          <Nota titulo="Equipes protegidas:">
            Triagem, Validação e Vencimento são padrão da Central de Triagem. Membros e supervisores
            são definidos na Alocação, pelo Gerente.
          </Nota>
        </div>
      </Card>
      {nova && <EquipeModal departamentos={departamentos} onClose={() => setNova(false)} />}
      {situacaoDe && <EquipeSituacao equipe={situacaoDe} onClose={() => setSituacaoDe(null)} />}
    </div>
  )
}
