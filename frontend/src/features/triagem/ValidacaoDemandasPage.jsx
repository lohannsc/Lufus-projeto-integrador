import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { FaixaMetadados } from '@/components/layout/CabecalhoDetalhes'
import EmptyState from '@/components/ui/EmptyState'
import Field from '@/components/ui/Field'
import Icon from '@/components/ui/Icon'
import StatusBadge from '@/components/ui/StatusBadge'
import Textarea from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/toast-context'
import { caminhoTicket } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useDemanda, useDemandas, useValidarDemanda } from '@/services/queries'
import { dataRelativa } from '@/features/visao-geral/indicadores'
import { cn } from '@/lib/cn'
import { AguardarConsultas, ErroOperacao, PaginaTriagem } from './componentes'
import { cancelamentoEmValidacao } from '@/features/demandas/regras'
import { podeOperarTriagem } from './regras'

/*
 * Validação de Demandas (valida_o_de_demandas_lufus_helpdesk; RN §4.3).
 * A Central consulta os serviços realizados (Checklist), os assentamentos e o resultado
 * apresentado e decide: aprovar (a Demanda é encerrada) ou devolver para
 * revisão (exige parecer; a Demanda volta ao atendimento como Em revisão).
 * Pedido de cancelamento (desistência do solicitante, Documento Mestre §7.6):
 * a justificativa do atendente aparece em destaque; aprovado, a Demanda passa
 * a Cancelado; devolvido, volta para Em revisão e o pedido deixa de valer.
 *
 * `?demanda=<id>` abre a tela com a Demanda já selecionada (links dos
 * Detalhes do Ticket e da Visão Geral).
 */

export default function ValidacaoDemandasPage() {
  const fila = useDemandas({ status: ['aguardando-validacao'] })

  return (
    <PaginaTriagem>
      <AguardarConsultas
        queries={[fila]}
        titulo="Não foi possível carregar as demandas"
        carregando="Carregando demandas em validação"
      >
        {() => <Conteudo demandas={fila.data} />}
      </AguardarConsultas>
    </PaginaTriagem>
  )
}

function Conteudo({ demandas }) {
  const [params, setParams] = useSearchParams()
  const pedida = Number(params.get('demanda'))
  const selecionada = demandas.find((d) => d.id_demanda === pedida) ?? demandas[0] ?? null

  function selecionar(id) {
    setParams({ demanda: String(id) }, { replace: true })
  }

  if (!demandas.length) {
    return (
      <Card padding="none">
        <EmptyState
          icon="fact_check"
          title="Nenhuma demanda em validação"
          description="As demandas concluídas pelas equipes técnicas aparecem aqui para conferência da Central."
        />
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 items-start gap-section lg:grid-cols-12">
      <Card
        as="section"
        padding="none"
        aria-label="Demandas em validação"
        className="divide-y divide-light-outline-variant lg:col-span-5"
      >
        <h2 className="bg-light-surface-container-low px-4 py-3 font-title text-title-lg text-light-on-surface">
          Demandas para conferência
        </h2>
        <ul className="divide-y divide-light-outline-variant">
          {demandas.map((demanda) => {
            const ativa = demanda.id_demanda === selecionada?.id_demanda
            return (
              <li key={demanda.id_demanda}>
                <button
                  type="button"
                  aria-pressed={ativa}
                  onClick={() => selecionar(demanda.id_demanda)}
                  className={cn(
                    'flex w-full flex-col gap-1 px-4 py-3.5 text-left transition-colors duration-state-change',
                    'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none focus-visible:ring-inset',
                    ativa ? 'bg-brand-blush' : 'hover:bg-light-surface-container-low/60',
                  )}
                >
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-mono-sm font-semibold text-light-primary">
                      {demanda.codigo} · {demanda.ticket.codigo}
                    </span>
                    <span className="flex flex-wrap gap-1.5">
                      {cancelamentoEmValidacao(demanda) && (
                        <Badge tone="error">Pedido de cancelamento</Badge>
                      )}
                      <StatusBadge type="demanda" value={demanda.status.nome} />
                    </span>
                  </span>
                  <span className="font-body text-body-md text-light-on-surface">
                    {demanda.titulo}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {demanda.equipe.nome} ·{' '}
                    {demanda.responsavel?.nome_completo ?? 'Sem responsável'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </Card>

      {selecionada && (
        <ConferenciaDemanda key={selecionada.id_demanda} idDemanda={selecionada.id_demanda} />
      )}
    </div>
  )
}

function ConferenciaDemanda({ idDemanda }) {
  const demanda = useDemanda(idDemanda)
  return (
    <Card
      as="section"
      aria-label="Conferência e decisão de validação"
      className="flex flex-col gap-gutter-lg lg:col-span-7"
    >
      <AguardarConsultas
        queries={[demanda]}
        titulo="Não foi possível carregar a demanda"
        carregando="Carregando a demanda"
      >
        {() => <Conferencia demanda={demanda.data} />}
      </AguardarConsultas>
    </Card>
  )
}

function Conferencia({ demanda }) {
  const { user } = useSession()
  const operador = podeOperarTriagem(user)
  const responsavel = demanda.responsavel?.nome_completo
  const cancelamento = cancelamentoEmValidacao(demanda)

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <p className="font-mono text-mono-sm font-semibold text-light-primary">
          {demanda.codigo}{' '}
          <Link
            to={caminhoTicket(demanda.ticket.id_ticket)}
            className="text-light-on-surface-variant underline hover:text-light-primary"
          >
            {demanda.ticket.codigo}
          </Link>
        </p>
        <h2 className="font-title text-title-lg text-light-on-surface">{demanda.titulo}</h2>
        <div>
          <StatusBadge type="demanda" value={demanda.status.nome} />
        </div>
      </div>

      <FaixaMetadados
        rotulo="Informações da demanda"
        itens={[
          { rotulo: 'Equipe', valor: demanda.equipe.nome },
          responsavel && {
            rotulo: cancelamento ? 'Responsável' : 'Concluída por',
            valor: responsavel,
          },
          {
            rotulo: 'Classificação',
            valor: [demanda.categoria, demanda.subcategoria, demanda.tipo_servico, demanda.servico]
              .filter(Boolean)
              .map((item) => item.nome)
              .join(' › '),
            largo: true,
          },
        ]}
      />

      {cancelamento && (
        <section
          aria-label="Pedido de cancelamento"
          className="flex flex-col gap-1 rounded border border-light-error/40 bg-light-error-container/40 px-3.5 py-3"
        >
          <h3 className="font-title text-title-md text-light-on-surface">Pedido de cancelamento</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            O solicitante desistiu após o início do atendimento. Aprovada, a demanda passa a
            Cancelado; devolvida, volta para revisão da equipe.
          </p>
          <p className="font-body text-body-md text-light-on-surface">
            {demanda.cancelamento_solicitado.justificativa}
          </p>
          <p className="font-label text-label-md text-light-on-surface-variant">
            {responsavel} ·{' '}
            <span className="font-mono text-mono-sm">
              {dataRelativa(demanda.cancelamento_solicitado.data)}
            </span>
          </p>
        </section>
      )}

      <ServicosRealizados registros={demanda.checklists} />
      <Registros
        titulo="Assentamentos da demanda"
        vazio="Nenhum assentamento registrado."
        itens={demanda.assentamentos.map((a) => ({
          id: a.id_assentamento,
          texto: a.conteudo,
          autor: a.autor?.nome_completo,
          data: a.data_criacao,
        }))}
      />

      {operador ? (
        <DecisaoValidacao demanda={demanda} />
      ) : (
        <p className="rounded bg-light-surface-container-low px-3.5 py-2 font-body text-body-sm text-light-on-surface-variant">
          A validação das demandas é realizada pelo Atendente de Triagem.
        </p>
      )}
    </>
  )
}

/** Serviços realizados de cada registro do Checklist (Documento Mestre §12.7). */
function ServicosRealizados({ registros }) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <h3 className="font-title text-title-md text-light-on-surface">Serviços realizados</h3>
      {registros.length ? (
        registros.map((registro) => (
          <div
            key={registro.id_checklist}
            role="group"
            aria-label={`Registro de ${registro.usuario.nome_completo}`}
            className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5"
          >
            <p className="font-label text-label-sm text-light-on-surface-variant">
              {registro.usuario.nome_completo}
            </p>
            <ul className="mt-1 flex flex-col gap-1">
              {registro.itens.map((item) => (
                <li
                  key={item.id_item_checklist}
                  className={cn(
                    'flex items-center gap-2 font-body text-body-sm',
                    item.marcado
                      ? 'text-light-on-surface'
                      : 'text-light-on-surface-variant opacity-60',
                  )}
                >
                  <Icon
                    name={item.marcado ? 'check_box' : 'check_box_outline_blank'}
                    size={18}
                    className={item.marcado ? 'text-light-primary' : undefined}
                    label={item.marcado ? 'Realizado' : 'Não realizado'}
                  />
                  {item.servico.nome}
                </li>
              ))}
            </ul>
          </div>
        ))
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Nenhum serviço realizado foi registrado.
        </p>
      )}
    </div>
  )
}

function Registros({ titulo, vazio, itens }) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <h3 className="font-title text-title-md text-light-on-surface">{titulo}</h3>
      {itens.length ? (
        <ul className="divide-y divide-light-outline-variant overflow-hidden rounded border border-light-outline-variant bg-light-surface-container-low">
          {itens.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-gutter-md px-3 py-2.5"
            >
              <div className="min-w-0">
                {item.autor && (
                  <p className="font-label text-label-sm text-light-on-surface-variant">
                    {item.autor}
                  </p>
                )}
                <p className="font-body text-body-sm text-light-on-surface">{item.texto}</p>
              </div>
              <span className="shrink-0 font-mono text-mono-sm text-light-on-surface-variant">
                {dataRelativa(item.data)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">{vazio}</p>
      )}
    </div>
  )
}

function DecisaoValidacao({ demanda }) {
  const toast = useToast()
  const validar = useValidarDemanda()
  const [parecer, setParecer] = useState('')
  const [erroParecer, setErroParecer] = useState(null)

  function decidir(decisao) {
    if (decisao === 'devolver' && !parecer.trim()) {
      setErroParecer('Informe a justificativa para devolver a demanda para revisão.')
      return
    }
    setErroParecer(null)
    validar.mutate(
      { id: demanda.id_demanda, decisao, parecer },
      {
        onSuccess: () =>
          toast(
            decisao === 'aprovar'
              ? cancelamentoEmValidacao(demanda)
                ? `Cancelamento de ${demanda.codigo} aprovado.`
                : `${demanda.codigo} aprovada.`
              : `${demanda.codigo} devolvida para revisão da equipe.`,
          ),
      },
    )
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <Field label="Parecer da Triagem (obrigatório ao devolver para revisão)" error={erroParecer}>
        {({ id, describedBy, invalid }) => (
          <Textarea
            id={id}
            aria-describedby={describedBy}
            invalid={invalid}
            value={parecer}
            onChange={(event) => setParecer(event.target.value)}
            placeholder="Descreva o motivo caso precise devolver para revisão da equipe..."
          />
        )}
      </Field>
      <ErroOperacao error={validar.error} />
      {/* Mesmo padrão das ações dos Tickets Na fila (Triagem e Monitoramento). */}
      <div className="flex flex-wrap items-center justify-end gap-gutter-sm border-t border-light-outline-variant pt-gutter-lg">
        <Button
          variant="secondary"
          icon="undo"
          onClick={() => decidir('devolver')}
          loading={validar.isPending && validar.variables?.decisao === 'devolver'}
          disabled={validar.isPending}
          aria-label={`Devolver para revisão ${demanda.codigo}`}
          className="whitespace-nowrap"
        >
          Devolver para revisão
        </Button>
        <Button
          onClick={() => decidir('aprovar')}
          loading={validar.isPending && validar.variables?.decisao === 'aprovar'}
          disabled={validar.isPending}
          aria-label={`Aprovar validação ${demanda.codigo}`}
          className="whitespace-nowrap"
        >
          Aprovar validação
        </Button>
      </div>
    </div>
  )
}
