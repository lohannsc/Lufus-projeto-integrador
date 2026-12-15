import { useState } from 'react'
import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card, { DadoCard, ZonaCabecalho, ZonaCorpo, ZonaRodape } from '@/components/ui/Card'
import { CARD_TRES_ZONAS } from '@/components/ui/cardPadrao'
import EmptyState from '@/components/ui/EmptyState'
import { canAccessArea } from '@/app/access'
import {
  PATHS,
  caminhoConsultaEquipesDoDepartamento,
  caminhoDepartamentoGerencia,
} from '@/app/paths'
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
import { Busca } from './componentes'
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

/** Aba da Consulta unificada (Sitemap v1.1). */
export function ConsultaDepartamentosConteudo() {
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  const demandas = useDemandas()
  const referencias = useReferencias()
  return (
    <>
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
    </>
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
    <Card aria-label="Departamentos" padding="md" className="flex flex-col gap-gutter-lg">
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
    </Card>
  )
}

function CardDepartamento({ departamento, equipes, demandas, finalizadoras, comIndicadores }) {
  const { user } = useSession()
  const gestao = canAccessArea(user, 'gerenciamento')
  const ativas = demandas.filter(estaAtiva(finalizadoras))
  const atrasadas = emAtraso(ativas).length
  const alocados = usuariosAlocados(equipes, departamento.supervisores)

  return (
    <li>
      <Card as="article" aria-label={departamento.nome} className={CARD_TRES_ZONAS}>
        {/* Zona 1: nome e resumo à esquerda; badge (Padrão ou SLA) à direita. */}
        <ZonaCabecalho>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="font-title text-title-lg text-light-on-surface">{departamento.nome}</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {departamento.padrao
                ? 'Departamento obrigatório para Atendentes de Triagem'
                : comIndicadores
                  ? `${plural(equipes.length, 'equipe')} · ${plural(ativas.length, 'demanda ativa', 'demandas ativas')} · ${plural(atrasadas, 'vencida')}`
                  : plural(equipes.length, 'equipe')}
            </p>
          </div>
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
        </ZonaCabecalho>
        {/* Zona 2: grade de dados (rótulo acima, valor abaixo). */}
        <ZonaCorpo as="dl" className="grid grid-cols-1 content-start gap-gutter-md sm:grid-cols-2">
          <DadoCard rotulo="Equipes">{nomes(equipes)}</DadoCard>
          <DadoCard rotulo="Supervisor de departamento">
            {nomes(departamento.supervisores, 'nome_completo')}
          </DadoCard>
        </ZonaCorpo>
        {/* Zona 3: metadado à esquerda e ação compacta à direita. */}
        <ZonaRodape>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            {departamento.padrao
              ? plural(alocados, 'membro')
              : plural(alocados, 'usuário alocado', 'usuários alocados')}
          </span>
          <span className="flex flex-wrap items-center gap-gutter-md">
            {gestao && (
              <Button
                as={Link}
                to={caminhoDepartamentoGerencia(departamento.id_departamento)}
                variant="link"
                aria-label={`Gerenciar departamento ${departamento.nome}`}
              >
                Gerenciar
              </Button>
            )}
            {departamento.padrao ? (
              canAccessArea(user, 'triagem') && (
                <Button as={Link} to={PATHS.triagem} variant="link">
                  Acessar Triagem
                </Button>
              )
            ) : (
              <Button
                as={Link}
                to={caminhoConsultaEquipesDoDepartamento(departamento.id_departamento)}
                variant="link"
                aria-label={`Ver equipes do departamento ${departamento.nome}`}
              >
                Ver equipes do departamento
              </Button>
            )}
          </span>
        </ZonaRodape>
      </Card>
    </li>
  )
}
