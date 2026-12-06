import { useState } from 'react'
import { Link, useParams } from 'react-router'
import Breadcrumb from '@/components/ui/Breadcrumb'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import ProgressBar from '@/components/ui/ProgressBar'
import StatusBadge from '@/components/ui/StatusBadge'
import Tabs from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { PATHS, caminhoTicket } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useAssentamentoDemanda, useDemanda, useReferencias } from '@/services/queries'
import { duracao } from '@/features/visao-geral/indicadores'
import { AguardarConsultas, ErroOperacao, LinhaResumo } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { cn } from '@/lib/cn'
import AcoesDemanda from './AcoesDemanda'
import { podeRegistrarAssentamento, podeRegistrarServico, estaEncerrada } from './regras'
import ServicoExecutadoModal from './ServicoExecutadoModal'

/*
 * Detalhes da Demanda (demandas_detalhes_da_demanda; RN §4, §5 e §6).
 * - Descrição, serviços executados e assentamentos da Demanda (imutáveis e
 *   separados dos assentamentos do Ticket; RN §4.2).
 * - Histórico do fluxo e atribuições: preservados após retiradas e novas
 *   assunções, e visíveis ao novo responsável (RN §5.2 e §5.3).
 * - SLA em horas úteis, calculado pela API desde a criação da Demanda; não é
 *   reiniciado por redistribuição ou revisão (RN §6).
 * - Ticket de origem com acesso aos Detalhes do Ticket.
 * Título, status e ações ficam no cabeçalho (DemandaCabecalho e DemandaAcoes).
 */

const TOM_TEXTO = {
  primary: 'text-light-primary',
  warning: 'text-light-warning',
  error: 'text-light-error',
}

const idDaRota = (params) => Number(params.idDemanda)

// Cabeçalho -----------------------------------------------------------------

export function DemandaCabecalho() {
  const demanda = useDemanda(idDaRota(useParams())).data
  return (
    <div className="flex flex-col gap-1">
      <Breadcrumb
        back={{ label: 'Demandas', to: PATHS.demandas, as: Link }}
        current={demanda?.codigo ?? 'Demanda'}
        mono
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="font-headline text-headline-md text-light-on-surface">
          {demanda ? `${demanda.codigo} — ${demanda.titulo}` : 'Detalhes da Demanda'}
        </h1>
        {demanda && (
          <span className="flex gap-1.5">
            <StatusBadge type="demanda" value={demanda.status.nome} />
            <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
          </span>
        )}
      </div>
    </div>
  )
}

export function DemandaAcoes() {
  const demanda = useDemanda(idDaRota(useParams())).data
  return demanda ? <AcoesDemanda demanda={demanda} /> : null
}

// Página ------------------------------------------------------------------

export default function DemandaDetalhesPage() {
  const demanda = useDemanda(idDaRota(useParams()))
  const referencias = useReferencias()
  return (
    <AguardarConsultas
      queries={[demanda, referencias]}
      titulo="Não foi possível abrir a demanda"
      carregando="Carregando a demanda"
    >
      {() => <Conteudo demanda={demanda.data} statusDemanda={referencias.data.status_demanda} />}
    </AguardarConsultas>
  )
}

function Conteudo({ demanda, statusDemanda }) {
  return (
    <div className="grid grid-cols-1 items-start gap-section xl:grid-cols-12">
      <div className="flex flex-col gap-section xl:col-span-8">
        <Card aria-label="Descrição do trabalho solicitado" className="flex flex-col gap-2">
          <h2 className="font-title text-title-lg text-light-on-surface">
            Descrição do trabalho solicitado
          </h2>
          <p className="font-body text-body-md whitespace-pre-line text-light-on-surface">
            {demanda.descricao ?? 'Sem descrição registrada.'}
          </p>
        </Card>
        <ServicosExecutados demanda={demanda} />
        <Assentamentos demanda={demanda} />
        <Historico demanda={demanda} statusDemanda={statusDemanda} />
      </div>
      <div className="flex flex-col gap-section xl:col-span-4">
        <PainelSla demanda={demanda} />
        <Informacoes demanda={demanda} />
      </div>
    </div>
  )
}

function ServicosExecutados({ demanda }) {
  const { user } = useSession()
  const [aberto, setAberto] = useState(false)
  return (
    <Card aria-label="Serviços executados" className="flex flex-col gap-gutter-md">
      <CardHeader
        title="Serviços executados"
        subtitle="Registro técnico das atividades concluídas nesta demanda."
        action={
          podeRegistrarServico(user, demanda) && (
            <Button variant="secondary" size="sm" icon="add" onClick={() => setAberto(true)}>
              Adicionar serviço
            </Button>
          )
        }
      />
      {demanda.servicos_executados.length ? (
        <ul className="flex flex-col gap-gutter-sm">
          {demanda.servicos_executados.map((s) => (
            <li
              key={s.id_servico_executado}
              className="rounded border border-light-outline-variant bg-light-surface-container-low p-3"
            >
              <p className="font-label text-label-lg text-light-on-surface">
                {s.servico ? `${s.servico.nome} — ${s.descricao}` : s.descricao}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {s.autor?.nome_completo} · {dataHora(s.data_execucao)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Nenhum serviço executado registrado.
        </p>
      )}
      {aberto && <ServicoExecutadoModal demanda={demanda} onClose={() => setAberto(false)} />}
    </Card>
  )
}

function Assentamentos({ demanda }) {
  const { user } = useSession()
  const toast = useToast()
  const registrar = useAssentamentoDemanda()
  const [conteudo, setConteudo] = useState('')

  function enviar(event) {
    event.preventDefault()
    if (!conteudo.trim()) return
    registrar.mutate(
      { id: demanda.id_demanda, conteudo: conteudo.trim() },
      {
        onSuccess: () => {
          setConteudo('')
          toast('Assentamento registrado na demanda.')
        },
      },
    )
  }

  return (
    <Card aria-label="Assentamentos da demanda" className="flex flex-col gap-gutter-md">
      <CardHeader
        title="Assentamentos da demanda (imutáveis)"
        subtitle={`Observações de andamento e ocorrências exclusivas da demanda ${demanda.codigo}.`}
      />
      {demanda.assentamentos.length ? (
        <ul className="flex flex-col gap-gutter-sm">
          {demanda.assentamentos.map((a) => (
            <li
              key={a.id_assentamento}
              className="rounded border border-light-outline-variant bg-light-surface-container-low p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-md text-light-on-surface">
                  {a.autor?.nome_completo}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {dataHora(a.data_criacao)}
                </span>
              </div>
              <p className="mt-1 font-body text-body-sm whitespace-pre-line text-light-on-surface">
                {a.conteudo}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Nenhum assentamento registrado na demanda.
        </p>
      )}
      {podeRegistrarAssentamento(user, demanda) && (
        <form onSubmit={enviar} className="flex flex-col gap-gutter-sm sm:flex-row">
          <Input
            value={conteudo}
            onChange={(event) => setConteudo(event.target.value)}
            placeholder="Registrar novo assentamento na demanda (não editável após envio)..."
            aria-label="Novo assentamento da demanda"
            size="sm"
          />
          <Button
            type="submit"
            loading={registrar.isPending}
            disabled={!conteudo.trim()}
            className="shrink-0"
          >
            Registrar
          </Button>
        </form>
      )}
      <ErroOperacao error={registrar.error} />
    </Card>
  )
}

function Historico({ demanda, statusDemanda }) {
  const [aba, setAba] = useState('fluxo')
  const nomeStatus = (codigo) => statusDemanda.find((s) => s.codigo === codigo)?.nome ?? codigo

  return (
    <Card aria-label="Histórico da demanda" className="flex flex-col gap-gutter-md">
      <h2 className="font-title text-title-lg text-light-on-surface">Histórico da demanda</h2>
      <Tabs
        label="Histórico da demanda"
        size="md"
        value={aba}
        onChange={setAba}
        items={[
          { value: 'fluxo', label: 'Movimentações', count: demanda.historico.length },
          { value: 'atribuicoes', label: 'Atribuições', count: demanda.atribuicoes.length },
        ]}
      />
      {aba === 'fluxo' ? (
        <ol aria-label="Movimentações" className="flex flex-col gap-gutter-sm">
          {demanda.historico.map((h) => (
            <li
              key={h.id_historico_fluxo}
              className="rounded bg-light-surface-container-low px-3 py-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {h.autor?.nome_completo ?? 'Sistema'}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {dataHora(h.data_hora)}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface">{h.descricao}</p>
              {h.status_novo && (
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  Status: {h.status_anterior ? `${nomeStatus(h.status_anterior)} → ` : ''}
                  {nomeStatus(h.status_novo)}
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <ol aria-label="Atribuições" className="flex flex-col gap-gutter-sm">
          {demanda.atribuicoes.map((a) => (
            <li
              key={a.id_atribuicao_demanda}
              className="rounded bg-light-surface-container-low px-3 py-2.5"
            >
              <p className="font-label text-label-md text-light-on-surface">
                {a.usuario?.nome_completo ?? 'Fila da equipe'} · {a.equipe.nome}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {dataHora(a.data_atribuicao)} até {a.data_fim ? dataHora(a.data_fim) : 'o momento'}
              </p>
              {a.observacao && (
                <p className="font-body text-body-sm text-light-on-surface">{a.observacao}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function PainelSla({ demanda }) {
  const { sla } = demanda
  const encerrada = estaEncerrada(demanda)
  const tone =
    sla.situacao === 'vencido' ? 'error' : sla.situacao === 'proximo' ? 'warning' : 'primary'
  const destaque = encerrada
    ? 'Encerrada'
    : sla.minutos_restantes >= 0
      ? duracao(sla.minutos_restantes)
      : `Vencido há ${duracao(sla.minutos_restantes)}`

  return (
    <Card aria-label="SLA em horas úteis" className="flex flex-col gap-gutter-sm">
      <h2 className="font-title text-title-lg text-light-on-surface">SLA em horas úteis</h2>
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={cn(
            'font-headline text-headline-md',
            encerrada ? 'text-light-primary' : TOM_TEXTO[tone],
          )}
        >
          {destaque}
        </span>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          {sla.percentual_consumido}% consumido
        </span>
      </div>
      <ProgressBar value={sla.percentual_consumido} tone={tone} size="sm" label="Consumo do SLA" />
      <dl className="divide-y divide-light-outline-variant">
        <LinhaResumo label="Prazo">{sla.prazo_horas}h úteis</LinhaResumo>
        <LinhaResumo label="Início">{dataHora(sla.inicio)}</LinhaResumo>
        <LinhaResumo label="Vencimento">{dataHora(sla.vencimento)}</LinhaResumo>
      </dl>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        O prazo começa na criação da demanda e não é reiniciado por redistribuição ou revisão.
      </p>
    </Card>
  )
}

function Informacoes({ demanda }) {
  const classificacao = [
    demanda.categoria,
    demanda.subcategoria,
    demanda.tipo_servico,
    demanda.servico,
  ]
    .filter(Boolean)
    .map((item) => item.nome)
    .join(' › ')
  return (
    <Card aria-label="Informações da demanda" className="flex flex-col gap-gutter-sm">
      <h2 className="font-title text-title-lg text-light-on-surface">Informações da demanda</h2>
      <dl className="divide-y divide-light-outline-variant">
        <LinhaResumo label="Ticket de origem" mono>
          <Link to={caminhoTicket(demanda.ticket.id_ticket)} className="hover:underline">
            {demanda.ticket.codigo}
          </Link>
        </LinhaResumo>
        <LinhaResumo label="Solicitante">{demanda.ticket.nome_solicitante}</LinhaResumo>
        <LinhaResumo label="Departamento">{demanda.departamento.nome}</LinhaResumo>
        <LinhaResumo label="Equipe">{demanda.equipe.nome}</LinhaResumo>
        <LinhaResumo label="Responsável">
          {demanda.responsavel?.nome_completo ?? 'Sem responsável'}
        </LinhaResumo>
        <LinhaResumo label="Classificação">{classificacao}</LinhaResumo>
        <LinhaResumo label="Criação">{dataHora(demanda.data_criacao)}</LinhaResumo>
      </dl>
    </Card>
  )
}
