import { useState } from 'react'
import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useDemandas, useDepartamentos, useEquipes, useReferencias } from '@/services/queries'
import {
  codigosFinalizadores,
  estaAtiva,
  emAtraso,
  percentualNoPrazo,
  plural,
} from '@/features/visao-geral/indicadores'
import { SlaBadge } from '@/features/visao-geral/componentes'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { Busca, PaginaGerenciamento } from './componentes'
import {
  contem,
  equipesComIndicadores,
  nomes,
  usuariosAlocados,
  veIndicadoresDoDepartamento,
} from './regras'

/*
 * Gerenciamento — Consulta de Departamentos (gerenciamento_consulta_de_departamentos).
 * Estrutura Operação → Departamento → Equipe (RN §9) com os indicadores
 * operacionais de cada Departamento: Equipes, Demandas ativas, vencidas e
 * percentual no prazo. Os indicadores respeitam o escopo do perfil (RN §9.2);
 * fora dele, o card mostra apenas a estrutura.
 */

export default function ConsultaDepartamentosPage() {
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  const demandas = useDemandas()
  const referencias = useReferencias()
  return (
    <PaginaGerenciamento>
      <AguardarConsultas
        queries={[departamentos, equipes, demandas, referencias]}
        titulo="Não foi possível carregar os departamentos"
        carregando="Carregando os departamentos"
      >
        {() => (
          <Consulta
            departamentos={departamentos.data}
            equipes={equipes.data}
            demandas={demandas.data}
            finalizadoras={codigosFinalizadores(referencias.data.status_demanda)}
          />
        )}
      </AguardarConsultas>
    </PaginaGerenciamento>
  )
}

function Consulta({ departamentos, equipes, demandas, finalizadoras }) {
  const { user } = useSession()
  const [busca, setBusca] = useState('')
  const escopo = equipesComIndicadores(user, equipes)
  const visiveis = departamentos.filter((d) =>
    contem(
      busca,
      d.nome,
      ...d.equipes.map((e) => e.nome),
      ...d.supervisores.map((s) => s.nome_completo),
    ),
  )

  return (
    <section aria-label="Departamentos" className="flex flex-col gap-gutter-lg">
      <div role="search">
        <Busca
          label="Buscar departamentos"
          placeholder="Buscar departamento, equipe ou supervisor..."
          value={busca}
          onChange={setBusca}
        />
      </div>
      {visiveis.length ? (
        <ul
          aria-label="Departamentos da operação"
          className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 xl:grid-cols-3"
        >
          {visiveis.map((departamento) => (
            <CardDepartamento
              key={departamento.id_departamento}
              departamento={departamento}
              equipes={equipes.filter((e) => e.id_departamento === departamento.id_departamento)}
              demandas={demandas.filter(
                (d) => d.departamento?.id_departamento === departamento.id_departamento,
              )}
              finalizadoras={finalizadoras}
              comIndicadores={veIndicadoresDoDepartamento(escopo, departamento, equipes)}
            />
          ))}
        </ul>
      ) : (
        <Card padding="none">
          <EmptyState
            title="Nenhum departamento encontrado"
            description="Ajuste a busca para encontrar o departamento."
          />
        </Card>
      )}
    </section>
  )
}

function CardDepartamento({ departamento, equipes, demandas, finalizadoras, comIndicadores }) {
  const ativas = demandas.filter(estaAtiva(finalizadoras))
  const atrasadas = emAtraso(ativas).length
  const alocados = usuariosAlocados(equipes, departamento.supervisores)

  return (
    <li>
      <Card
        as="article"
        aria-label={departamento.nome}
        className="flex h-full flex-col gap-gutter-md"
      >
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-title text-title-lg text-light-on-surface">{departamento.nome}</h2>
          {departamento.padrao ? (
            <Badge tone="primary" icon="lock">
              Padrão
            </Badge>
          ) : (
            comIndicadores && (
              <SlaBadge
                resumo={percentualNoPrazo(demandas)}
                emAtraso={atrasadas}
                emAlerta={ativas.filter((d) => d.sla.situacao === 'proximo').length}
              />
            )
          )}
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          {departamento.padrao
            ? `Departamento obrigatório para Atendentes de Triagem · ${plural(alocados, 'membro')}`
            : comIndicadores
              ? `${plural(equipes.length, 'equipe')} · ${plural(ativas.length, 'demanda ativa', 'demandas ativas')} · ${plural(atrasadas, 'vencida')}`
              : `${plural(equipes.length, 'equipe')} · ${plural(alocados, 'usuário alocado', 'usuários alocados')}`}
        </p>
        <dl className="flex flex-col gap-1 font-body text-body-sm">
          <div className="flex gap-1.5">
            <dt className="text-light-on-surface-variant">Equipes:</dt>
            <dd className="text-light-on-surface">{nomes(equipes)}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="text-light-on-surface-variant">Supervisão do departamento:</dt>
            <dd className="text-light-on-surface">
              {nomes(departamento.supervisores, 'nome_completo')}
            </dd>
          </div>
        </dl>
        <div className="mt-auto">
          {departamento.padrao ? (
            <Button as={Link} to={PATHS.triagem} variant="link">
              Acessar Triagem
            </Button>
          ) : (
            <Button
              as={Link}
              to={`${PATHS.gerenciamentoConsultaEquipes}?departamento=${departamento.id_departamento}`}
              variant="link"
              aria-label={`Ver equipes do departamento ${departamento.nome}`}
            >
              Ver equipes do departamento
            </Button>
          )}
        </div>
      </Card>
    </li>
  )
}
