import { useSearchParams } from 'react-router'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Icon from '@/components/ui/Icon'
import ProgressBar from '@/components/ui/ProgressBar'
import Select from '@/components/ui/Select'
import { useSession } from '@/app/session/session-context'
import { useDemandas, useEquipes } from '@/services/queries'
import {
  comStatus,
  emAlertaDeSla,
  percentualNoPrazo,
  semResponsavel,
} from '@/features/visao-geral/indicadores'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { BotaoNovaDemanda } from '@/features/triagem/NovaDemandaModal'
import { DemandasNav, ItemResumo } from './componentes'
import FilaDemandas from './FilaDemandas'
import { STATUS_FILA_EQUIPE, equipesConsultadas } from './regras'

/*
 * Fila Geral da Equipe (demandas_fila_geral_da_equipe; RN §4.1, §5 e §12.1).
 * Demandas disponíveis (Pendente e Para retomada), devolvidas para
 * revisão e em execução, de uma Equipe do escopo do usuário:
 * - Atendente Técnico: as Equipes em que atua (sem Equipe, nenhuma consulta);
 * - Supervisor: Equipes supervisionadas ou dos Departamentos supervisionados;
 * - demais funções: consulta das Equipes operacionais.
 * `?equipe=<id>` escolhe a Equipe quando há mais de uma no escopo.
 *
 * Atendimento em equipe: painel da fila (nome da Equipe, filtros em uma
 * linha, resumo da fila e cards) e painel "Em atendimento" com a Demanda
 * selecionada. Apenas reorganização visual.
 */

export default function FilaEquipePage() {
  const equipes = useEquipes()
  return (
    <div className="flex flex-col gap-section">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <DemandasNav />
        {/* Criação pelas filas: exclusiva da Triagem (pré-seleção do Ticket). */}
        <BotaoNovaDemanda />
      </div>
      <AguardarConsultas
        queries={[equipes]}
        titulo="Não foi possível carregar as equipes"
        carregando="Carregando as equipes"
      >
        {() => <Escolha equipes={equipes.data} />}
      </AguardarConsultas>
    </div>
  )
}

function Escolha({ equipes }) {
  const { user } = useSession()
  const [params, setParams] = useSearchParams()
  const escopo = equipesConsultadas(user, equipes)
  const pedida = Number(params.get('equipe'))
  const equipe = escopo.find((e) => e.id_equipe === pedida) ?? escopo[0] ?? null

  if (!equipe) {
    return (
      <Card padding="none">
        <EmptyState
          icon="group_off"
          title="Nenhuma equipe disponível"
          description="Você ainda não está vinculado a uma equipe."
        />
      </Card>
    )
  }

  const seletor =
    escopo.length > 1 ? (
      <div className="min-w-44 flex-1">
        <Select
          size="sm"
          aria-label="Equipe"
          value={String(equipe.id_equipe)}
          onChange={(event) => setParams({ equipe: event.target.value }, { replace: true })}
          options={escopo.map((e) => ({ value: String(e.id_equipe), label: e.nome }))}
        />
      </div>
    ) : null

  return <FilaDaEquipe key={equipe.id_equipe} equipe={equipe} seletor={seletor} />
}

function FilaDaEquipe({ equipe, seletor }) {
  const fila = useDemandas({ equipe: equipe.id_equipe, status: STATUS_FILA_EQUIPE })
  return (
    <AguardarConsultas
      queries={[fila]}
      titulo="Não foi possível carregar a fila da equipe"
      carregando="Carregando a fila da equipe"
    >
      {() => (
        <FilaDemandas
          titulo={equipe.nome}
          rotulo={`Demandas da equipe ${equipe.nome}`}
          layout="paineis"
          icon="groups"
          demandas={fila.data}
          filtrosExtras={seletor}
          mostrarAtendente
          permitirLista
          vazio={{
            titulo: 'Nenhuma demanda na fila da equipe',
            descricao: 'As demandas encaminhadas pela Central aparecem aqui.',
          }}
          resumo={<ResumoFila equipe={equipe} demandas={fila.data} />}
        />
      )}
    </AguardarConsultas>
  )
}

function ResumoFila({ equipe, demandas }) {
  const sla = percentualNoPrazo(demandas)
  const limite = equipe.limite_demandas_simultaneas
  return (
    <Card aria-label="Resumo da fila" className="@container/resumo flex flex-col gap-gutter-md">
      <h2 className="flex items-center gap-2 font-title text-title-lg text-light-on-surface">
        <Icon name="monitoring" className="text-light-primary" />
        Resumo da fila
      </h2>
      <div className="grid grid-cols-1 gap-gutter-md @2xl/resumo:grid-cols-2 @2xl/resumo:gap-x-section">
        <dl>
          <ItemResumo
            icon="play_circle"
            label="Em atendimento"
            valor={comStatus(demandas, 'em-atendimento').length}
          />
          <ItemResumo
            icon="inbox"
            label="Pendente"
            valor={comStatus(demandas, 'pendente').length}
          />
          <ItemResumo
            icon="move_to_inbox"
            label="Para retomada"
            valor={comStatus(demandas, 'pendente-em-atendimento').length}
          />
          <ItemResumo
            icon="replay"
            label="Em revisão"
            valor={comStatus(demandas, 'em-revisao').length}
          />
          <ItemResumo
            icon="person_off"
            label="Não atribuídas"
            valor={semResponsavel(demandas).length}
          />
        </dl>
        <div className="flex flex-col gap-gutter-md">
          <p className="border-t border-light-outline-variant pt-gutter-md font-body text-body-sm text-light-on-surface-variant @2xl/resumo:border-t-0 @2xl/resumo:pt-0">
            {limite == null
              ? 'Equipe sem limite simultâneo configurado.'
              : `Limite simultâneo por atendente técnico: ${limite}. O supervisor não tem limite.`}
          </p>
          <div className="flex flex-col gap-2 border-t border-light-outline-variant pt-gutter-md">
            <h3 className="font-title text-title-md text-light-on-surface">SLA da fila</h3>
            {sla ? (
              <>
                <ProgressBar value={sla.percentual} label="SLA da fila" />
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-headline text-headline-md text-light-primary tabular-nums">
                    {sla.percentual}%
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Dentro do prazo
                  </span>
                </div>
                <div className="flex justify-between gap-2 font-label text-label-sm">
                  <span className="text-light-success">{sla.noPrazo} no prazo</span>
                  <span className="text-light-error">
                    {emAlertaDeSla(demandas).length} próximas do vencimento ou vencidas
                  </span>
                </div>
              </>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Sem demandas ativas na fila.
              </p>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}
