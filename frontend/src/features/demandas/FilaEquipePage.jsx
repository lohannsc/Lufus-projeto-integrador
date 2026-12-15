import { useSearchParams } from 'react-router'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import ProgressBar from '@/components/ui/ProgressBar'
import Select from '@/components/ui/Select'
import { useSession } from '@/app/session/session-context'
import { useDemandas, useEquipes } from '@/services/queries'
import {
  comStatus,
  emAlertaDeSla,
  noMesCorrente,
  percentualNoPrazo,
  semResponsavel,
} from '@/features/visao-geral/indicadores'
import { cn } from '@/lib/cn'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { BotaoNovaDemanda } from '@/features/triagem/NovaDemandaModal'
import { DemandasNav } from './componentes'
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

/*
 * Coluna lateral (proposta v2): região "Resumo da fila" com dois cards no
 * padrão de 3 zonas — contadores da fila e "Indicadores SLA" (cumprimento,
 * validadas no mês e ocupação dos atendentes, com o limite simultâneo).
 */
function ResumoFila({ equipe, demandas }) {
  const validadas = useDemandas({ equipe: equipe.id_equipe, status: ['encerrada'] })
  const sla = percentualNoPrazo(demandas)
  const limite = equipe.limite_demandas_simultaneas
  const aguardando =
    comStatus(demandas, 'pendente').length + comStatus(demandas, 'pendente-em-atendimento').length
  const vencidas = demandas.filter((d) => d.sla.situacao === 'vencido').length

  return (
    <section aria-label="Resumo da fila" className="flex flex-col gap-gutter-lg">
      <Card className="flex flex-col gap-gutter-sm">
        <h2 className="border-b border-[#eae4ee] pb-3 font-title text-title-lg text-light-on-surface">
          Resumo da fila
        </h2>
        <dl className="flex flex-col divide-y divide-[#eae4ee]">
          <Contador rotulo="Aguardando na fila" valor={aguardando} />
          <Contador rotulo="Em atendimento" valor={comStatus(demandas, 'em-atendimento').length} />
          <Contador rotulo="Em revisão" valor={comStatus(demandas, 'em-revisao').length} />
          <Contador rotulo="Não atribuídas" valor={semResponsavel(demandas).length} />
          <Contador rotulo="SLA vencido" valor={vencidas} alerta={vencidas > 0} />
        </dl>
      </Card>

      <Card
        aria-label="Indicadores SLA"
        as="section"
        className="flex flex-1 flex-col gap-gutter-md"
      >
        <h2 className="border-b border-[#eae4ee] pb-3 font-title text-title-lg text-light-on-surface">
          Indicadores SLA
        </h2>
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-label text-label-md text-light-on-surface-variant">
              SLA da fila
            </span>
            <span className="font-headline text-kpi-sm text-light-on-surface tabular-nums">
              {sla ? `${sla.percentual}%` : '—'}
            </span>
          </div>
          {sla ? (
            <>
              <ProgressBar value={sla.percentual} label="SLA da fila" size="sm" />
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
        <dl className="flex flex-col divide-y divide-[#eae4ee] border-t border-[#eae4ee]">
          <Contador
            rotulo="Validadas no mês"
            valor={validadas.data ? noMesCorrente(validadas.data, 'data_encerramento').length : '—'}
          />
        </dl>
        <Ocupacao demandas={demandas} limite={limite} />
      </Card>
    </section>
  )
}

function Contador({ rotulo, valor, alerta = false }) {
  return (
    <div className="flex items-center justify-between gap-2 py-2">
      <dt className="font-body text-body-sm text-light-on-surface-variant">{rotulo}</dt>
      <dd
        className={cn(
          'font-label text-label-md font-semibold tabular-nums',
          alerta ? 'text-light-error' : 'text-light-on-surface',
        )}
      >
        {valor}
      </dd>
    </div>
  )
}

/** Ocupação dos atendentes: demandas da fila por responsável e o limite simultâneo. */
function Ocupacao({ demandas, limite }) {
  const contagem = new Map()
  demandas.forEach((d) => {
    const nome = d.responsavel?.nome_completo
    if (nome) contagem.set(nome, (contagem.get(nome) ?? 0) + 1)
  })
  const linhas = [...contagem.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  return (
    <div className="flex flex-col gap-2 border-t border-[#eae4ee] pt-gutter-md">
      <h3 className="font-title text-title-md text-light-on-surface">Ocupação dos atendentes</h3>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        {limite == null
          ? 'Equipe sem limite simultâneo configurado.'
          : `Limite simultâneo por atendente técnico: ${limite}. O supervisor não tem limite.`}
      </p>
      {linhas.length ? (
        <ul className="flex flex-col divide-y divide-[#eae4ee]">
          {linhas.map(([nome, total]) => (
            <li key={nome} className="flex items-center justify-between gap-2 py-1.5">
              <span className="font-body text-body-sm text-light-on-surface">{nome}</span>
              <span className="font-label text-label-md text-light-on-surface tabular-nums">
                {limite == null ? total : `${total} / ${limite}`}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Nenhuma demanda atribuída na fila.
        </p>
      )}
    </div>
  )
}
