import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import StatCard from '@/components/ui/StatCard'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import { PATHS, caminhoDemanda } from '@/app/paths'
import { useDemandas, useEquipes, useLimites, useReferencias } from '@/services/queries'
import {
  AguardarDados,
  DashboardGrid,
  Indicadores,
  ItemCompacto,
  ListaVazia,
  Metrica,
  Painel,
  PainelDesempenho,
  PainelLateral,
  TabelaDistribuicao,
} from './componentes'
import {
  codigosFinalizadores,
  comStatus,
  distintos,
  emAlertaDeSla,
  equipesDoEscopo,
  estaAtiva,
  ocupacaoDosMembros,
  percentualNoPrazo,
  plural,
  textoPercentual,
  resumoPorGrupo,
  semResponsavel,
} from './indicadores'

/*
 * Tela 12 — Visão Geral do Supervisor (dashboard_supervisor), nas duas
 * variações de escopo (RN §9.1 e §9.2):
 * - Supervisor de Equipe: indicadores das próprias Equipes;
 * - Supervisor de Departamento: indicadores do Departamento e de todas as suas
 *   Equipes, com a distribuição por Equipe.
 *
 * O escopo repete a regra da API (equipes supervisionadas diretamente ou por
 * meio do Departamento). O Supervisor também pode atender Demandas, sem
 * limite simultâneo (RN §7): daí o painel "Meu desempenho".
 */
export default function SupervisorDashboard({ user }) {
  const demandas = useDemandas()
  const equipes = useEquipes()
  const limites = useLimites()
  const referencias = useReferencias()

  return (
    <AguardarDados queries={[demandas, equipes, limites, referencias]}>
      {() => (
        <Conteudo
          user={user}
          demandas={demandas.data}
          equipes={equipes.data}
          limites={limites.data}
          referencias={referencias.data}
        />
      )}
    </AguardarDados>
  )
}

function Conteudo({ user, demandas, equipes, limites, referencias }) {
  const porDepartamento = user.supervisao.departamentos.length > 0
  const escopo = equipesDoEscopo(user.supervisao, equipes)
  const idsEscopo = escopo.map((e) => e.id_equipe)
  const doEscopo = demandas.filter((d) => idsEscopo.includes(d.equipe?.id_equipe))

  const finalizadoras = codigosFinalizadores(referencias.status_demanda)
  const ativas = doEscopo.filter(estaAtiva(finalizadoras))
  const emAtendimento = comStatus(ativas, 'em-atendimento')
  const urgentes = emAlertaDeSla(ativas)
  const sla = percentualNoPrazo(doEscopo)

  const minhas = demandas.filter((d) => d.responsavel?.id_usuario === user.id)
  const slaPessoal = percentualNoPrazo(minhas.filter((d) => finalizadoras.has(d.status.codigo)))

  // Requerem atenção: prazo em alerta ou vencido, ou aguardando responsável.
  const atencao = ativas.filter((d) => urgentes.includes(d) || d.responsavel == null)

  return (
    <DashboardGrid
      topo={
        <Indicadores
          label={porDepartamento ? 'Indicadores do departamento' : 'Indicadores da equipe'}
        >
          <StatCard
            label={porDepartamento ? 'Demandas do departamento' : 'Demandas da equipe'}
            value={ativas.length}
            helper={`${semResponsavel(ativas).length} não atribuídas`}
          />
          <StatCard
            label="Em atendimento"
            value={emAtendimento.length}
            helper={`Distribuídas entre ${plural(
              distintos(emAtendimento, (d) => d.responsavel?.id_usuario),
              'técnico',
            )}`}
            helperTone="info"
          />
          <StatCard
            label="Atenção urgente (SLA)"
            value={urgentes.length}
            valueTone={urgentes.length ? 'error' : 'default'}
            helper="Próximas do vencimento ou vencidas"
            helperTone={urgentes.length ? 'error' : 'default'}
          />
          <StatCard
            label={porDepartamento ? 'SLA do departamento' : 'SLA da equipe'}
            value={textoPercentual(sla)}
            valueTone={sla ? 'success' : 'default'}
            helper={sla ? `${sla.noPrazo} de ${plural(sla.total, 'demanda')} no prazo` : undefined}
          />
        </Indicadores>
      }
      main={
        <>
          {porDepartamento && (
            <Painel
              icon="domain"
              title="Distribuição por equipe"
              subtitle="Demandas ativas, cumprimento de SLA e pendências das equipes do departamento."
            >
              <TabelaDistribuicao
                grupo="Equipe"
                linhas={resumoPorGrupo(escopo, doEscopo, finalizadoras, 'equipe')}
              />
            </Painel>
          )}

          <DistribuicaoMembros
            membros={ocupacaoDosMembros(limites, idsEscopo, doEscopo)}
            limites={escopo.map((e) => e.limite_demandas_simultaneas).filter((l) => l != null)}
            variasEquipes={escopo.length > 1}
          />
        </>
      }
      aside={
        <>
          <PainelDesempenho
            title="Meu desempenho"
            icon="insights"
            iconTone="primary"
            descricao="Como supervisor, você pode assumir demandas sem restrição de limite simultâneo."
          >
            <Metrica
              label="Demandas assumidas"
              value={minhas.filter(estaAtiva(finalizadoras)).length}
            />
            <Metrica
              label="SLA pessoal"
              value={slaPessoal && `${slaPessoal.percentual}%`}
              tone="success"
            />
          </PainelDesempenho>

          <PainelLateral title="Requerem atenção" icon="priority_high" iconTone="warning">
            {atencao.length ? (
              <ul className="flex flex-col gap-gutter-sm">
                {atencao.map((d) => (
                  <ItemCompacto
                    key={d.id_demanda}
                    codigo={d.codigo}
                    titulo={`${d.titulo} · ${d.responsavel?.nome_completo ?? 'Não atribuído'}`}
                    action={
                      <Button
                        as={Link}
                        to={caminhoDemanda(d.id_demanda)}
                        variant="link"
                        aria-label={`${d.responsavel ? 'Abrir' : 'Alocar'} ${d.codigo}`}
                      >
                        {d.responsavel ? 'Abrir' : 'Alocar'}
                      </Button>
                    }
                  />
                ))}
              </ul>
            ) : (
              <ListaVazia>Nenhuma demanda requer atenção no momento.</ListaVazia>
            )}
          </PainelLateral>
        </>
      }
    />
  )
}

function DistribuicaoMembros({ membros, limites, variasEquipes }) {
  const unicos = [...new Set(limites)]
  const limiteTexto =
    unicos.length === 1
      ? ` (limite configurado: ${plural(unicos[0], 'demanda')})`
      : unicos.length > 1
        ? ' (limite configurado por equipe)'
        : ''

  return (
    <Painel
      icon="groups"
      iconTone="secondary"
      title="Distribuição entre membros"
      subtitle={`Carga simultânea por atendente técnico${limiteTexto}.`}
      action={
        <Button as={Link} to={PATHS.demandasEquipe} size="sm">
          Fila da equipe
        </Button>
      }
    >
      {membros.length ? (
        <Table empilhar>
          <THead>
            <tr>
              <TH>Atendente</TH>
              {variasEquipes && <TH>Equipe</TH>}
              <TH>Ativas</TH>
              <TH>Em revisão</TH>
              <TH>Capacidade</TH>
            </tr>
          </THead>
          <TBody>
            {membros.map((m) => {
              const lotado = m.limite != null && m.ativas >= m.limite
              return (
                <TR key={m.id}>
                  <TD className="text-body-md">{m.nome}</TD>
                  {variasEquipes && <TD rotulo="Equipe">{m.equipe}</TD>}
                  <TD variant="mono" rotulo="Ativas">
                    {m.limite == null ? m.ativas : `${m.ativas} / ${m.limite}`}
                  </TD>
                  <TD variant="mono" rotulo="Em revisão">
                    {m.emRevisao}
                  </TD>
                  <TD rotulo="Capacidade">
                    <Badge tone={lotado ? 'warning' : 'success'}>
                      {lotado ? 'Limite atingido' : 'Disponível'}
                    </Badge>
                  </TD>
                </TR>
              )
            })}
          </TBody>
        </Table>
      ) : (
        <ListaVazia>Nenhum atendente técnico vinculado às equipes do seu escopo.</ListaVazia>
      )}
    </Painel>
  )
}
