import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import { rotuloStatus } from '@/components/ui/statusApresentacao'
import { PATHS, caminhoDemanda } from '@/app/paths'
import { useDemandas, useEquipes, useLimites, useReferencias } from '@/services/queries'
import {
  AcessoRapido,
  AguardarDados,
  BlocoAcesso,
  ColunaGestao,
  Destaque,
  GraficoDistribuicao,
  GraficoRosca,
  Indicador,
  ItemGestao,
  LayoutV2,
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
  contarPor,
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
/** Cor fixa de cada status na rosca (posição em CORES_ROSCA), sem repetir. */
const COR_STATUS = {
  'Em atendimento': 0,
  'Para retomada': 1,
  Pendente: 2,
  'Em revisão': 3,
  Vencida: 4,
  'Em validação': 5,
}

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

  const vencidas = ativas.filter((d) => d.sla?.situacao === 'vencido')
  const membros = ocupacaoDosMembros(limites, idsEscopo, doEscopo)
  const nomeEscopo = (porDepartamento ? user.supervisao.departamentos : escopo)
    .map((x) => x.nome)
    .filter(Boolean)
    .join(', ')

  return (
    <LayoutV2
      destaque={
        <Destaque
          titulo={nomeEscopo || (porDepartamento ? 'Departamento' : 'Equipe')}
          descricao={
            porDepartamento
              ? `Consolidado das ${plural(escopo.length, 'equipe')} sob sua supervisão.`
              : 'Resumo operacional da equipe e da sua fila pessoal.'
          }
          etiqueta={porDepartamento ? 'Supervisor de Departamento' : 'Supervisor de Equipe'}
          contador={`${plural(ativas.length, 'demanda ativa', 'demandas ativas')} · ${plural(urgentes.length, 'urgente')}`}
          label={porDepartamento ? 'Indicadores do departamento' : 'Indicadores da equipe'}
        >
          <Indicador
            label={porDepartamento ? 'Demandas do departamento' : 'Demandas da equipe'}
            value={ativas.length}
            helper={`${semResponsavel(ativas).length} não atribuídas`}
            tone={semResponsavel(ativas).length ? 'warning' : 'neutral'}
          />
          <Indicador
            label="Em atendimento"
            value={emAtendimento.length}
            helper={`Distribuídas entre ${plural(
              distintos(emAtendimento, (d) => d.responsavel?.id_usuario),
              'técnico',
            )}`}
            tone="info"
          />
          <Indicador
            label="Atenção urgente (SLA)"
            value={urgentes.length}
            helper="Próximas do vencimento ou vencidas"
            tone={urgentes.length ? 'error' : 'neutral'}
          />
          <Indicador
            label={porDepartamento ? 'SLA do departamento' : 'SLA da equipe'}
            value={textoPercentual(sla)}
            helper={sla ? `${sla.noPrazo} de ${plural(sla.total, 'demanda')} no prazo` : undefined}
            tone="limite"
          />
        </Destaque>
      }
      acesso={
        <AcessoRapido titulo="Acompanhamento & SLA" label="Acompanhamento e SLA">
          <BlocoAcesso
            to={PATHS.demandasEquipe}
            icon="warning"
            rotulo="SLA vencido"
            valor={vencidas.length}
            tone={vencidas.length ? 'error' : 'neutral'}
          />
          <BlocoAcesso
            to={PATHS.demandasEquipe}
            icon="hourglass_empty"
            rotulo="Sem responsável"
            valor={semResponsavel(ativas).length}
            tone={semResponsavel(ativas).length ? 'warning' : 'neutral'}
          />
          <BlocoAcesso
            to={PATHS.demandas}
            icon="assignment_ind"
            rotulo="Minhas demandas"
            valor={minhas.filter(estaAtiva(finalizadoras)).length}
            tone="info"
          />
          <BlocoAcesso
            to={PATHS.gerenciamentoRelatorios}
            icon="assessment"
            rotulo="Relatórios"
            tone="turquoise"
          />
        </AcessoRapido>
      }
      graficos={
        <>
          <GraficoRosca
            titulo="Distribuição de demandas por status"
            descricao="Status das demandas ativas no escopo."
            itens={contarPor(ativas, (d) => rotuloStatus('demanda', d.status?.nome), 6).map(
              (item) => ({
                ...item,
                cor: COR_STATUS[item.rotulo],
                neutro: !(item.rotulo in COR_STATUS),
              }),
            )}
            vazio="Nenhuma demanda ativa no escopo."
          />
          {porDepartamento ? (
            <GraficoDistribuicao
              titulo="Carga por equipe"
              descricao="Demandas ativas em cada equipe do departamento."
              itens={contarPor(ativas, (d) => d.equipe?.nome)}
              vazio="Nenhuma demanda ativa no escopo."
            />
          ) : (
            <GraficoDistribuicao
              titulo="Distribuição na equipe"
              descricao="Demandas ativas por responsável , inclusive as sem responsável."
              itens={contarPor(ativas, (d) => d.responsavel?.nome_completo ?? 'Sem responsável')}
              vazio="Nenhuma demanda ativa na equipe."
            />
          )}
        </>
      }
      gestao={
        <ColunaGestao
          titulo={porDepartamento ? 'Gestão do departamento' : 'Gestão da equipe'}
          apoio={porDepartamento ? 'Departamento' : 'Equipe'}
          rodape={plural(membros.length, 'atendente técnico', 'atendentes técnicos')}
        >
          <ItemGestao
            to={PATHS.demandasEquipe}
            icon="forward_to_inbox"
            titulo="Atendimento em equipe"
            detalhe="Distribuir demandas"
          />
          <ItemGestao
            to={PATHS.gerenciamentoAlocacoes}
            icon="person_add"
            titulo="Alocação de usuários"
            detalhe="Membros e funções"
          />
          <ItemGestao
            to={PATHS.consultaEquipes}
            icon="groups"
            titulo="Consulta de equipes"
            detalhe="Carga e composição"
          />
          <ItemGestao
            to={PATHS.gerenciamentoRelatorios}
            icon="bar_chart"
            titulo="Relatórios"
            detalhe="Indicadores do escopo"
          />
        </ColunaGestao>
      }
      lateral={
        <>
          <PainelDesempenho
            title="Meu desempenho"
            etiqueta="Supervisor"
            descricao="Como supervisor, você pode assumir demandas sem restrição de limite simultâneo."
          >
            <Metrica
              label="Demandas assumidas"
              value={minhas.filter(estaAtiva(finalizadoras)).length}
            />
            <Metrica label="SLA pessoal" value={slaPessoal && `${slaPessoal.percentual}%`} />
          </PainelDesempenho>
          <PainelLateral title="Requerem atenção" icon="priority_high" iconTone="warning">
            {atencao.length ? (
              <ul className="flex flex-col gap-gutter-sm">
                {atencao.map((d) => (
                  <ItemCompacto
                    key={d.id_demanda}
                    codigo={d.codigo}
                    titulo={`${d.titulo} · ${d.responsavel?.nome_completo ?? 'Sem responsável'}`}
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
    >
      {porDepartamento && (
        <Painel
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
        membros={membros}
        limites={escopo.map((e) => e.limite_demandas_simultaneas).filter((l) => l != null)}
        variasEquipes={escopo.length > 1}
      />
    </LayoutV2>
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
        <Button as={Link} to={PATHS.demandasEquipe} variant="link">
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
                  <TD variant="numero" rotulo="Ativas">
                    {m.limite == null ? m.ativas : `${m.ativas} / ${m.limite}`}
                  </TD>
                  <TD variant="numero" rotulo="Em revisão">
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
