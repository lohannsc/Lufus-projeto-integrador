import { useId } from 'react'
import { Link } from 'react-router'
import Breadcrumb from '@/components/ui/Breadcrumb'
import EtiquetaProtocolo from '@/components/ui/EtiquetaProtocolo'
import Icon from '@/components/ui/Icon'
import { rotuloStatus } from '@/components/ui/statusApresentacao'
import { cn } from '@/lib/cn'

/**
 * Cabeçalho das páginas de detalhe em três níveis (Documento Mestre revisado,
 * seção F; protótipo lufus_helpdesk_detalhes_da_demanda_proposta_v2_2).
 *
 * Faixa de contexto: trilha "← Voltar / item" e, opcionalmente, `contexto` à
 * direita (ex.: data de criação).
 * Nível 1: etiqueta (chevron do protocolo ou outra etiqueta), título (H1
 *   compacto, Mulish 18px/700), status em texto e ações à direita.
 * Nível 2: faixa de metadados com divisórias finas (`metadados`).
 * Nível 3: descrição ou conteúdo contextual integrado (`descricao`).
 *
 * Props
 * - `voltar`: { label, to } · `atual`: item atual da trilha · `atualMono`.
 * - `protocolo`: { tipo: 'demanda' | 'ticket', codigo, status } — chevron
 *   dentro do título; o nome acessível do título fica "CÓDIGO — título".
 * - `etiqueta`: nó exibido antes do título (ex.: situação de um cadastro).
 * - `titulo`, `status`: { tipo, nome } (nome interno; exibe o rótulo oficial).
 * - `acoes`: nó com os botões da página, alinhados ao título.
 * - `metadados`: { rotulo, itens: [{ rotulo, valor, mono?, largo? }] } —
 *   região nomeada por `rotulo`; itens `largo` ocupam uma linha inteira.
 * - `descricao`: { rotulo, titulo, icone, meta?, conteudo } — região nomeada
 *   por `rotulo`.
 * Sem dados (carregando), só a trilha e o título são exibidos.
 */
export default function CabecalhoDetalhes({
  voltar,
  atual,
  atualMono = false,
  contexto,
  protocolo,
  etiqueta,
  titulo,
  status,
  acoes,
  metadados,
  descricao,
}) {
  const statusId = useId()
  const rotulo = status ? rotuloStatus(status.tipo, status.nome) : null

  return (
    <div className="flex w-full min-w-0 flex-col">
      {/* Faixa de contexto */}
      <div className="flex flex-wrap items-center justify-between gap-x-gutter-lg gap-y-1 border-b border-lufus-sand pb-gutter-md">
        <Breadcrumb back={{ ...voltar, as: Link }} current={atual} mono={atualMono} />
        {contexto && (
          <div className="flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">
            {contexto}
          </div>
        )}
      </div>

      <section aria-label={`Cabeçalho: ${titulo}`} className="flex flex-col">
        {/* Nível 1: etiqueta, título, status e ações */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-[14px]">
          <div className="flex min-w-0 flex-wrap items-center gap-x-[14px] gap-y-2">
            {etiqueta}
            <h1 className="flex min-w-0 flex-wrap items-center gap-x-[14px] gap-y-1 font-headline text-headline-compact text-light-on-surface">
              {protocolo && (
                <>
                  <EtiquetaProtocolo
                    tipo={protocolo.tipo}
                    protocolo={protocolo.codigo}
                    status={protocolo.status}
                    descricaoId={rotulo ? statusId : undefined}
                  />
                  {/*
                   * Separador só para leitores de tela: nome acessível "CÓDIGO — título".
                   * Os espaços ficam fora do span (no flex, não ocupam espaço visual).
                   */}{' '}
                  <span className="sr-only">—</span>{' '}
                </>
              )}
              <span className="min-w-0 break-words">{titulo}</span>
            </h1>
            {rotulo && (
              <span className="flex items-center gap-1.5 font-label text-label-sm font-medium whitespace-nowrap text-light-on-surface-variant">
                {/* Ponto separador decorativo; o status é o texto do span seguinte. */}
                <span aria-hidden="true">·</span>
                <span id={statusId}>{rotulo}</span>
              </span>
            )}
          </div>
          {acoes && <div className="flex max-w-full flex-wrap items-center gap-2">{acoes}</div>}
        </div>

        {/* Nível 2: metadados */}
        {metadados && <FaixaMetadados {...metadados} />}

        {/* Nível 3: descrição integrada */}
        {descricao && <FaixaDescricao {...descricao} />}
      </section>
    </div>
  )
}

function FaixaMetadados({ rotulo, itens }) {
  const visiveis = itens.filter(Boolean)
  const colunas = visiveis.filter((item) => !item.largo)
  const largos = visiveis.filter((item) => item.largo)
  return (
    <section aria-label={rotulo} className="border-y border-light-outline-variant">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-[10px] py-[14px] sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-0">
        {colunas.map((item) => (
          <Metadado
            key={item.rotulo}
            item={item}
            className="lg:border-l lg:border-light-outline-variant lg:px-4 lg:nth-[6n+1]:border-l-0 lg:nth-[6n+1]:pl-0"
          />
        ))}
      </dl>
      {largos.length > 0 && (
        <dl className="flex flex-col gap-[10px] border-t border-light-outline-variant py-[14px]">
          {largos.map((item) => (
            <Metadado key={item.rotulo} item={item} />
          ))}
        </dl>
      )}
    </section>
  )
}

function Metadado({ item, className }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-0.5', className)}>
      <dt className="font-label text-label-sm font-medium text-light-on-surface-variant">
        {item.rotulo}
      </dt>
      <dd
        className={cn(
          'min-w-0 break-words text-light-on-surface',
          item.mono ? 'font-mono text-mono-sm' : 'font-label text-body-md font-medium',
        )}
      >
        {item.valor}
      </dd>
    </div>
  )
}

function FaixaDescricao({ rotulo, titulo, icone = 'description', meta, conteudo }) {
  return (
    <section
      aria-label={rotulo}
      className="flex flex-col gap-1 border-b border-light-outline-variant py-[14px]"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-gutter-md gap-y-1">
        <span className="flex items-center gap-1.5 text-light-on-surface-variant">
          <Icon name={icone} size={16} />
          <span className="font-label text-label-sm font-medium">{titulo}</span>
        </span>
        {meta && (
          <span className="flex flex-wrap items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">
            {meta}
          </span>
        )}
      </div>
      <div className="font-body text-body-md whitespace-pre-line text-light-on-surface">
        {conteudo}
      </div>
    </section>
  )
}
