import { Navigate } from 'react-router'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import ProgressBar from '@/components/ui/ProgressBar'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useDemandas, useEquipes } from '@/services/queries'
import { comStatus, nosUltimosDias, percentualNoPrazo } from '@/features/visao-geral/indicadores'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { DemandasNav, ItemResumo } from './componentes'
import FilaDemandas from './FilaDemandas'
import { atendeDemandas, estaEncerrada, temFilaPessoal } from './regras'

/*
 * Minha Fila de Demandas (demandas_minha_fila_de_demandas; RN §4.1 e §12.1).
 * Demandas sob responsabilidade do usuário que ainda não foram encerradas,
 * inclusive as que aguardam validação da Central. Disponível para o Supervisor
 * e todos os atendentes (Técnico e Triagem); as demais funções são levadas à
 * Fila da equipe.
 *
 * Resumo lateral com os mesmos critérios da Visão Geral do técnico: limite
 * simultâneo da Equipe (o Supervisor não tem limite; RN §7) e "Meu SLA",
 * calculado sobre as Demandas encerradas nos últimos 30 dias.
 */

export default function MinhaFilaDemandasPage() {
  const { user } = useSession()
  if (!temFilaPessoal(user)) return <Navigate to={PATHS.demandasEquipe} replace />
  return <MinhaFila user={user} />
}

function MinhaFila({ user }) {
  const minhas = useDemandas({ responsavel: 'eu' })
  const equipes = useEquipes()

  return (
    <div className="flex flex-col gap-section">
      <DemandasNav />
      <AguardarConsultas
        queries={[minhas, equipes]}
        titulo="Não foi possível carregar a sua fila"
        carregando="Carregando a sua fila de demandas"
      >
        {() => {
          const ativas = minhas.data.filter((d) => !estaEncerrada(d))
          const encerradas = minhas.data.filter(estaEncerrada)
          return (
            <FilaDemandas
              titulo="Minhas demandas"
              painel="selecionada"
              rotuloContador="Minhas demandas"
              demandas={ativas}
              vazio={{
                titulo: 'Nenhuma demanda na sua fila',
                descricao: atendeDemandas(user)
                  ? 'Assuma uma demanda disponível na fila da equipe para iniciar o atendimento.'
                  : 'As demandas técnicas são assumidas pelas equipes. Consulte-as na Fila da equipe.',
              }}
              resumo={
                <ResumoMinhaFila
                  user={user}
                  ativas={ativas}
                  encerradas={encerradas}
                  equipes={equipes.data}
                />
              }
            />
          )
        }}
      </AguardarConsultas>
    </div>
  )
}

function textoLimite(user, total, limite) {
  if (user.funcao === 'supervisor') {
    return 'Como supervisor, você pode assumir demandas sem limite simultâneo.'
  }
  if (user.funcao === 'triagem') {
    return 'Atendentes de Triagem acompanham as demandas; quem as assume é a equipe técnica.'
  }
  return limite == null
    ? 'Sua equipe não possui limite simultâneo configurado.'
    : `Limite simultâneo da equipe: ${total} / ${limite}`
}

function ResumoMinhaFila({ user, ativas, encerradas, equipes }) {
  const sla = percentualNoPrazo(nosUltimosDias(encerradas, 'data_encerramento', 30))
  const equipe = equipes.find((e) => e.id_equipe === user.equipes[0]?.id_equipe)
  const limite = equipe?.limite_demandas_simultaneas
  const tratamento = ativas.filter((d) => d.status.codigo !== 'aguardando-validacao')

  return (
    <Card aria-label="Resumo da minha fila" className="flex flex-col gap-gutter-md">
      <h2 className="flex items-center gap-2 border-b border-[#eae4ee] pb-3 font-title text-title-lg text-light-on-surface">
        <Icon name="monitoring" className="text-light-primary" />
        Resumo da minha fila
      </h2>
      <dl>
        <ItemResumo
          icon="play_circle"
          label="Em atendimento"
          valor={comStatus(ativas, 'em-atendimento').length}
        />
        <ItemResumo
          icon="replay"
          label="Em revisão"
          valor={comStatus(ativas, 'em-revisao').length}
        />
        <ItemResumo
          icon="fact_check"
          label="Em validação"
          valor={comStatus(ativas, 'aguardando-validacao').length}
        />
        <ItemResumo
          icon="schedule"
          label="Próximo do vencimento"
          valor={tratamento.filter((d) => d.sla.situacao === 'proximo').length}
        />
        <ItemResumo
          icon="warning"
          label="SLA vencido"
          valor={tratamento.filter((d) => d.sla.situacao === 'vencido').length}
          tone="error"
        />
      </dl>
      <p className="border-t border-light-outline-variant pt-gutter-md font-body text-body-sm text-light-on-surface-variant">
        {textoLimite(user, ativas.length, limite)}
      </p>
      <div className="flex flex-col gap-2 border-t border-light-outline-variant pt-gutter-md">
        <h3 className="font-title text-title-md text-light-on-surface">Meu SLA</h3>
        {sla ? (
          <>
            <ProgressBar value={sla.percentual} label="Meu SLA" />
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-kpi-sm text-light-primary tabular-nums">
                {sla.percentual}%
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {sla.noPrazo} de {sla.total} no prazo (30 dias)
              </span>
            </div>
          </>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Nenhuma demanda validada nos últimos 30 dias.
          </p>
        )}
      </div>
    </Card>
  )
}
