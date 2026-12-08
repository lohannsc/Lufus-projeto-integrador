import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { caminhoDepartamentoAdmin, caminhoEquipeAdmin } from '@/app/paths'
import { useDepartamentos, useEquipes } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import {
  AcaoIndisponivel,
  BarraLista,
  Busca,
  Nota,
  Situacao,
} from '@/features/gerenciamento/componentes'
import { contem, nomes } from '@/features/gerenciamento/regras'
import { PaginaAdministracao } from './componentes'
import { usuariosVinculados } from './regras'

/*
 * Administração — Departamentos e Equipes (administra_o_departamentos e
 * administra_o_equipes; RN §9 e §10.2).
 *
 * Hierarquia Operação → Departamento → Equipe, com situação e vínculos
 * vigentes (GET /departamentos e /equipes). A Central de Atendimento e as Equipes
 * padrão são protegidas. Criar, editar e inativar ainda não têm operação na
 * camada de dados. Indicadores operacionais ficam no Gerenciamento (P-09).
 */

const TODOS = ''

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
  const visiveis = departamentos.filter((d) =>
    contem(busca, d.nome, ...d.equipes.map((e) => e.nome)),
  )
  return (
    <Card as="section" aria-label="Departamentos" padding="none" className="flex flex-col">
      <div className="p-gutter-xl">
        <BarraLista acao={<AcaoIndisponivel icon="add">Novo departamento</AcaoIndisponivel>}>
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
            {visiveis.map((departamento) => {
              const doDepartamento = equipes.filter(
                (e) => e.id_departamento === departamento.id_departamento,
              )
              return (
                <TR key={departamento.id_departamento}>
                  <TD className="text-body-md">{departamento.nome}</TD>
                  <TD>{nomes(doDepartamento)}</TD>
                  <TD variant="mono">
                    {usuariosVinculados(doDepartamento, departamento.supervisores).length}
                  </TD>
                  <TD>
                    <Situacao ativo={departamento.ativo} padrao={departamento.padrao} />
                  </TD>
                  <TD align="right">
                    <Button
                      as={Link}
                      to={caminhoDepartamentoAdmin(departamento.id_departamento)}
                      variant="link"
                      aria-label={`Detalhes de ${departamento.nome}`}
                    >
                      Detalhes
                    </Button>
                  </TD>
                </TR>
              )
            })}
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
          a Central de Atendimento não pode ser renomeada, inativada ou substituída. Criação, edição
          e inativação de departamentos ainda não estão disponíveis nesta versão.
        </Nota>
      </div>
    </Card>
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
  const departamento = params.get('departamento') ?? TODOS
  const visiveis = equipes
    .filter((e) => departamento === TODOS || String(e.id_departamento) === departamento)
    .filter((e) =>
      contem(busca, e.nome, e.departamento.nome, ...e.supervisores.map((s) => s.nome_completo)),
    )

  return (
    <Card as="section" aria-label="Equipes" padding="none" className="flex flex-col">
      <div className="p-gutter-xl">
        <BarraLista acao={<AcaoIndisponivel icon="add">Nova equipe</AcaoIndisponivel>}>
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
                <TD variant="mono">{equipe.membros.length}</TD>
                <TD>
                  <Situacao ativo={equipe.ativo} feminino padrao={equipe.padrao} />
                </TD>
                <TD align="right">
                  <Button
                    as={Link}
                    to={caminhoEquipeAdmin(equipe.id_equipe)}
                    variant="link"
                    aria-label={`Detalhes de ${equipe.nome}`}
                  >
                    Detalhes
                  </Button>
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
        <Nota>
          As equipes padrão Triagem e Validação são protegidas. A movimentação de atendentes entre
          equipes não é feita pela Administração.
        </Nota>
      </div>
    </Card>
  )
}
