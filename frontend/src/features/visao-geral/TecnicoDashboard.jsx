import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import StatCard from '@/components/ui/StatCard'
import { PATHS, caminhoDemanda, caminhoFilaEquipe } from '@/app/paths'
import { useDemandas, useEquipes, useReferencias } from '@/services/queries'
import {
  AguardarDados,
  DashboardGrid,
  Indicadores,
  ItemRegistro,
  ListaVazia,
  Metrica,
  Painel,
  PainelDesempenho,
  PainelLateral,
} from './componentes'
import {
  codigosFinalizadores,
  comStatus,
  estaAtiva,
  noMesCorrente,
  nosUltimosDias,
  percentualNoPrazo,
  plural,
  textoPercentual,
  textoPrazo,
} from './indicadores'

/*
 * Tela 14 — Visão Geral do Atendente Técnico (dashboard_atendente_t_cnico).
 * Demandas próprias e informações autorizadas da Equipe (RN §7 e §11).
 *
 * "Aprovadas 1ª vez" depende do histórico de validação de cada Demanda, que a
 * listagem não traz: a métrica aparece sem valor.
 * As ações levam à área de Demandas até a Etapa 8.
 *
 * Sem Equipe vinculada, a fila da Equipe não é consultada (sem o filtro de
 * Equipe, GET /demandas devolveria Demandas de outras Equipes): o painel
 * mostra apenas as Demandas próprias e o aviso de ausência de Equipe.
 */
export default function TecnicoDashboard({ user }) {
  const equipe = user.equipes[0] ?? null
  return equipe ? <ComEquipe idEquipe={equipe.id_equipe} /> : <Dashboard />
}

function ComEquipe({ idEquipe }) {
  // Campos lidos aqui: o TanStack Query só renderiza de novo o componente que
  // usa o hook quando ele próprio acessa as propriedades do resultado.
  const { data, error, isError, isPending } = useDemandas({ equipe: idEquipe })
  return <Dashboard idEquipe={idEquipe} daEquipe={{ data, error, isError, isPending }} />
}

function Dashboard({ idEquipe = null, daEquipe = null }) {
  const minhas = useDemandas({ responsavel: 'eu' })
  const equipes = useEquipes()
  const referencias = useReferencias()
  const consultas = [minhas, equipes, referencias, daEquipe].filter(Boolean)

  return (
    <AguardarDados queries={consultas}>
      {() => (
        <Conteudo
          equipe={idEquipe == null ? null : equipes.data.find((e) => e.id_equipe === idEquipe)}
          minhas={minhas.data}
          daEquipe={daEquipe?.data ?? []}
          finalizadoras={codigosFinalizadores(referencias.data.status_demanda)}
        />
      )}
    </AguardarDados>
  )
}

function Conteudo({ equipe, minhas, daEquipe, finalizadoras }) {
  const agora = new Date()
  const ativas = minhas.filter(estaAtiva(finalizadoras))
  const emAtendimento = comStatus(ativas, 'em-atendimento')
  const aguardandoValidacao = comStatus(ativas, 'aguardando-validacao')
  const emRevisao = comStatus(ativas, 'em-revisao')
  const encerradas = minhas.filter((d) => finalizadoras.has(d.status.codigo))
  const meuSla = percentualNoPrazo(nosUltimosDias(encerradas, 'data_encerramento', 30, agora))
  const limite = equipe?.limite_demandas_simultaneas
  // Com a Central de Atendimento (em validação), a Demanda não depende do técnico.
  const prazos = ativas.filter((d) => d.status.codigo !== 'aguardando-validacao')
  const disponiveis = daEquipe.filter((d) => estaAtiva(finalizadoras)(d) && d.responsavel == null)

  return (
    <DashboardGrid
      topo={
        <Indicadores label="Minhas demandas">
          <StatCard
            label="Em atendimento"
            value={emAtendimento.length}
            helper={
              limite == null
                ? `${plural(ativas.length, 'demanda ativa', 'demandas ativas')}`
                : `Limite simultâneo: ${ativas.length} / ${limite}`
            }
            helperVariant="pill"
          />
          <StatCard
            label="Em validação"
            value={aguardandoValidacao.length}
            helper="Com a Central de Atendimento"
            helperVariant="pill"
            helperTone="info"
          />
          <StatCard
            label="Em revisão"
            value={emRevisao.length}
            helper={
              emRevisao.length ? 'Devolvidas pela Central de Atendimento' : 'Nenhuma devolvida'
            }
            helperVariant="pill"
            helperTone={emRevisao.length ? 'warning' : 'default'}
          />
          <StatCard
            label="Meu SLA"
            value={textoPercentual(meuSla)}
            helper="Encerradas nos últimos 30 dias"
            helperVariant="pill"
            helperTone="success"
          />
        </Indicadores>
      }
      main={
        <>
          <Painel
            icon="schedule"
            title="Próximos prazos"
            subtitle="Demandas ordenadas por urgência de SLA em horas úteis."
            action={
              <Button as={Link} to={PATHS.demandas} variant="link">
                Minha Fila
              </Button>
            }
          >
            {prazos.length ? (
              <ul className="flex flex-col gap-gutter-sm">
                {prazos.map((d) => (
                  <ItemRegistro
                    key={d.id_demanda}
                    codigo={`${d.codigo} · ${d.ticket.codigo}`}
                    titulo={d.titulo}
                    detalhe={`SLA: ${textoPrazo(d.sla)}`}
                    detalheTone={d.sla.situacao === 'no-prazo' ? 'default' : 'error'}
                    action={
                      <Button
                        as={Link}
                        to={caminhoDemanda(d.id_demanda)}
                        variant="secondary"
                        size="sm"
                        aria-label={`Executar ${d.codigo}`}
                      >
                        Executar
                      </Button>
                    }
                  />
                ))}
              </ul>
            ) : (
              <ListaVazia>
                Nenhuma demanda sob sua responsabilidade com prazo em andamento.
              </ListaVazia>
            )}
          </Painel>
        </>
      }
      aside={
        <>
          <PainelLateral title={equipe?.nome ?? 'Equipe'} icon="lan" iconTone="secondary">
            {equipe ? (
              <>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {disponiveis.length
                    ? `Há ${plural(disponiveis.length, 'demanda disponível', 'demandas disponíveis')} na fila da equipe aguardando técnico.`
                    : 'Nenhuma demanda aguardando técnico na fila da equipe.'}
                </p>
                <Button
                  as={Link}
                  to={caminhoFilaEquipe(equipe.id_equipe)}
                  variant="secondary"
                  className="w-full"
                >
                  Ver fila da equipe
                </Button>
              </>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Você ainda não está vinculado a uma equipe.
              </p>
            )}
          </PainelLateral>

          <PainelDesempenho etiqueta="Atendente Técnico">
            <Metrica
              label="Encerradas (mês)"
              value={noMesCorrente(encerradas, 'data_encerramento', agora).length}
            />
            <Metrica label="Aprovadas 1ª vez" value={null} />
          </PainelDesempenho>
        </>
      }
    />
  )
}
