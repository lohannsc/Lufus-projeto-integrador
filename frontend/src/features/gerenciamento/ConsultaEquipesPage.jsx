import { useState } from 'react'
import { useSearchParams } from 'react-router'
import Button from '@/components/ui/Button'
import { canAccessArea } from '@/app/access'
import Badge from '@/components/ui/Badge'
import Card, { DadoCard, ZonaCabecalho, ZonaCorpo, ZonaRodape } from '@/components/ui/Card'
import { CARD_TRES_ZONAS } from '@/components/ui/cardPadrao'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import { useSession } from '@/app/session/session-context'
import { useDemandas, useDepartamentos, useEquipes, useReferencias } from '@/services/queries'
import {
  codigosFinalizadores,
  estaAtiva,
  plural,
  resumoPorGrupo,
} from '@/features/visao-geral/indicadores'
import { cn } from '@/lib/cn'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { BarraLista, Busca } from './componentes'
import IntegrantesEquipeModal from './IntegrantesEquipeModal'
import { contem, equipesComIndicadores, nomes, veIndicadoresDaEquipe } from './regras'

/*
 * Gerenciamento — Consulta de Equipes (gerenciamento_consulta_de_equipes).
 * Cards no padrão dos Departamentos (supervisão, limite e membros); o card
 * abre o modal com os integrantes. `?departamento=<id>`
 * filtra as Equipes de um Departamento (link "Ver equipes do departamento").
 * Demandas ativas, SLA e carga ficam no modal, só para o escopo da gestão (RN §9.2).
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
            ativas={demandas.data.filter(
              estaAtiva(codigosFinalizadores(referencias.data.status_demanda)),
            )}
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

function Consulta({ equipes, departamentos, ativas, resumos }) {
  const { user } = useSession()
  const [params, setParams] = useSearchParams()
  const [busca, setBusca] = useState('')
  const [aberta, setAberta] = useState(null)
  const equipeAberta = equipes.find((e) => e.id_equipe === aberta)
  const departamento = params.get('departamento') ?? TODOS
  const escopo = equipesComIndicadores(user, equipes)
  const gestao = canAccessArea(user, 'gerenciamento')

  const visiveis = equipes
    .filter((e) => departamento === TODOS || String(e.id_departamento) === departamento)
    .filter((e) =>
      contem(busca, e.nome, e.departamento.nome, ...e.supervisores.map((s) => s.nome_completo)),
    )

  return (
    <Card aria-label="Equipes" padding="md" className="flex flex-col gap-gutter-lg">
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
      {visiveis.length ? (
        <ul
          aria-label="Equipes da operação"
          className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 xl:grid-cols-3"
        >
          {visiveis.map((equipe) => (
            <CardEquipe
              key={equipe.id_equipe}
              equipe={equipe}
              onAbrir={() => setAberta(equipe.id_equipe)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Nenhuma equipe encontrada"
          description="Ajuste a busca ou o filtro de departamento."
        />
      )}
      {equipeAberta && (
        <IntegrantesEquipeModal
          equipe={equipeAberta}
          indicadores={
            !equipeAberta.padrao && veIndicadoresDaEquipe(escopo, equipeAberta.id_equipe)
              ? resumos.find((r) => r.id === equipeAberta.id_equipe)
              : null
          }
          cargaPorPessoa={cargaPorPessoa(ativas, equipeAberta.id_equipe)}
          podeAbrir={gestao && veIndicadoresDaEquipe(escopo, equipeAberta.id_equipe)}
          onClose={() => setAberta(null)}
        />
      )}
    </Card>
  )
}

/** Demandas ativas da equipe por responsável. */
function cargaPorPessoa(ativas, idEquipe) {
  const carga = new Map()
  ativas
    .filter((d) => d.equipe.id_equipe === idEquipe && d.responsavel)
    .forEach(({ responsavel: { id_usuario } }) =>
      carga.set(id_usuario, (carga.get(id_usuario) ?? 0) + 1),
    )
  return carga
}

/** O clique em qualquer ponto do card abre os integrantes; o botão atende ao teclado. */
function CardEquipe({ equipe, onAbrir }) {
  return (
    <li>
      <Card
        as="article"
        aria-label={equipe.nome}
        onClick={onAbrir}
        className={cn(
          CARD_TRES_ZONAS,
          'cursor-pointer transition-shadow duration-state-change hover:shadow-md',
        )}
      >
        <ZonaCabecalho>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="font-title text-title-lg text-light-on-surface">{equipe.nome}</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {equipe.departamento.nome}
            </p>
          </div>
          {equipe.padrao && (
            <Badge tone="primary" icon="lock">
              Padrão
            </Badge>
          )}
        </ZonaCabecalho>
        <ZonaCorpo as="dl" className="grid grid-cols-1 content-start gap-gutter-md sm:grid-cols-2">
          <DadoCard rotulo="Supervisor">{nomes(equipe.supervisores, 'nome_completo')}</DadoCard>
          <DadoCard rotulo="Limite simultâneo">
            {equipe.padrao ? '—' : (equipe.limite_demandas_simultaneas ?? 'Sem limite')}
          </DadoCard>
        </ZonaCorpo>
        <ZonaRodape>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            {plural(equipe.membros.length, 'membro')}
          </span>
          <Button variant="link" aria-label={`Ver integrantes de ${equipe.nome}`}>
            Ver integrantes
          </Button>
        </ZonaRodape>
      </Card>
    </li>
  )
}
