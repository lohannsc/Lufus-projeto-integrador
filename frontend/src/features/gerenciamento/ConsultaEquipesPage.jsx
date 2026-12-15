import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '@/components/ui/Button'
import { canAccessArea } from '@/app/access'
import { caminhoEquipeGerencia } from '@/app/paths'
import Badge from '@/components/ui/Badge'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useSession } from '@/app/session/session-context'
import { useDemandas, useDepartamentos, useEquipes, useReferencias } from '@/services/queries'
import { SEM_DADOS, codigosFinalizadores, resumoPorGrupo } from '@/features/visao-geral/indicadores'
import { SlaBadge } from '@/features/visao-geral/componentes'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { BarraLista, Busca, Nota } from './componentes'
import { contem, equipesComIndicadores, nomes, veIndicadoresDaEquipe } from './regras'

/*
 * Gerenciamento — Consulta de Equipes (gerenciamento_consulta_de_equipes).
 * Capacidade, supervisão e volume de Demandas por Equipe. `?departamento=<id>`
 * filtra as Equipes de um Departamento (link "Ver equipes do departamento").
 * Demandas ativas e SLA aparecem apenas para as Equipes do escopo (RN §9.2).
 */

const TODOS = ''

/** Aba da Consulta unificada (Sitemap v1.1). */
export function ConsultaEquipesConteudo() {
  const equipes = useEquipes()
  const departamentos = useDepartamentos()
  const demandas = useDemandas()
  const referencias = useReferencias()
  return (
    <>
      <AguardarConsultas
        queries={[equipes, departamentos, demandas, referencias]}
        titulo="Não foi possível carregar as equipes"
        carregando="Carregando as equipes"
      >
        {() => (
          <Consulta
            equipes={equipes.data}
            departamentos={departamentos.data}
            resumos={resumoPorGrupo(
              equipes.data,
              demandas.data,
              codigosFinalizadores(referencias.data.status_demanda),
              'equipe',
            )}
          />
        )}
      </AguardarConsultas>
    </>
  )
}

function Consulta({ equipes, departamentos, resumos }) {
  const { user } = useSession()
  const [params, setParams] = useSearchParams()
  const [busca, setBusca] = useState('')
  const departamento = params.get('departamento') ?? TODOS
  const escopo = equipesComIndicadores(user, equipes)
  const gestao = canAccessArea(user, 'gerenciamento')

  const visiveis = equipes
    .filter((e) => departamento === TODOS || String(e.id_departamento) === departamento)
    .filter((e) =>
      contem(busca, e.nome, e.departamento.nome, ...e.supervisores.map((s) => s.nome_completo)),
    )

  return (
    <Card as="section" aria-label="Equipes" padding="none" className="flex flex-col">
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
                setParams(
                  (atual) => {
                    // Preserva os demais parâmetros (ex.: a aba da Consulta).
                    const proximo = new URLSearchParams(atual)
                    if (event.target.value) proximo.set('departamento', event.target.value)
                    else proximo.delete('departamento')
                    return proximo
                  },
                  { replace: true },
                )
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
              <TH>Demandas ativas</TH>
              <TH>SLA</TH>
              <TH>Limite simultâneo</TH>
              {gestao && <TH align="right">Ações</TH>}
            </tr>
          </THead>
          <TBody>
            {visiveis.map((equipe) => {
              const resumo = resumos.find((r) => r.id === equipe.id_equipe)
              const indicadores = !equipe.padrao && veIndicadoresDaEquipe(escopo, equipe.id_equipe)
              return (
                <TR key={equipe.id_equipe}>
                  <TD className="text-body-md">
                    <span className="inline-flex flex-wrap items-center gap-2">
                      {equipe.nome}
                      {equipe.padrao && (
                        <Badge tone="primary" icon="lock">
                          Padrão
                        </Badge>
                      )}
                    </span>
                  </TD>
                  <TD>{equipe.departamento.nome}</TD>
                  <TD>{nomes(equipe.supervisores, 'nome_completo')}</TD>
                  <TD variant="numero">{equipe.membros.length}</TD>
                  <TD variant="numero">{indicadores ? equipe.demandas_ativas : SEM_DADOS}</TD>
                  <TD>
                    {indicadores ? (
                      <SlaBadge
                        resumo={resumo.sla}
                        emAtraso={resumo.emAtraso}
                        emAlerta={resumo.emAlerta}
                      />
                    ) : (
                      SEM_DADOS
                    )}
                  </TD>
                  <TD variant="numero">
                    {equipe.padrao ? '—' : (equipe.limite_demandas_simultaneas ?? 'Sem limite')}
                  </TD>
                  {gestao && (
                    <TD align="right">
                      <Button
                        as={Link}
                        to={caminhoEquipeGerencia(equipe.id_equipe)}
                        variant="link"
                        aria-label={`Gerenciar equipe ${equipe.nome}`}
                      >
                        Gerenciar
                      </Button>
                    </TD>
                  )}
                </TR>
              )
            })}
          </TBody>
        </Table>
      ) : (
        <EmptyState
          title="Nenhuma equipe encontrada"
          description="Ajuste a busca ou o filtro de departamento."
        />
      )}
      {escopo != null && (
        <div className="px-gutter-xl pb-gutter-xl">
          <Nota>
            Indicadores operacionais aparecem apenas para as equipes do seu escopo. As equipes
            padrão da Central não recebem demandas.
          </Nota>
        </div>
      )}
    </Card>
  )
}
