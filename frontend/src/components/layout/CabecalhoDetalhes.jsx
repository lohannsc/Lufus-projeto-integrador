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
 *   compacto, Plus Jakarta Sans 18px/700), status em texto e ações à direita.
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
      <div className="flex flex-wrap items-center justify-between gap-x-gutter-lg gap-y-1 border-b border-[#eae4ee] pb-gutter-md">
        <Breadcrumb back={{ ...voltar, as: Link }} current={atual} mono={atualMono} />
        {contexto && (
          <div className="flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">
            {contexto}
          </div>
        )}
      </div>

      {/*
       * Proposta v2 (detalhes_da_demanda_proposta_v2_atual): cabeçalho aberto,
       * sem caixa fechada — nível 1, faixa de metadados em linha única entre
       * divisórias de 1px #EAE4EE e descrição integrada logo abaixo.
       */}
      <section
        aria-label={`Cabeçalho: ${titulo}`}
        className="mt-gutter-md flex flex-col [&>section:last-child]:border-b-0 [&>section:last-child]:pb-0"
      >
        {/* Nível 1: etiqueta, título, status e ações */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pb-[14px]">
          <div className="flex min-w-[min(100%,20rem)] flex-1 [zoom:1.05] flex-wrap items-center gap-x-[14px] gap-y-2">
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

        {/* Nível 2: metadados em linha única */}
        {metadados && <FaixaMetadados {...metadados} />}
        {/* Nível 3: descrição integrada */}
        {descricao && <FaixaDescricao {...descricao} />}
      </section>
    </div>
  )
}

/** Nível 2 do cabeçalho (também usado no painel da Minha Fila). */
export function FaixaMetadados({ rotulo, itens }) {
  const visiveis = itens.filter(Boolean)
  const colunas = visiveis.filter((item) => !item.largo)
  const largos = visiveis.filter((item) => item.largo)
  return (
    <section aria-label={rotulo} className="border-y border-[#eae4ee]">
      <dl
        className={cn(
          'grid grid-cols-2 gap-y-[12px] py-[14px] sm:grid-cols-3',
          // Linha única no desktop, com divisórias finas entre os itens.
          'lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none lg:divide-x lg:divide-[#eae4ee]',
        )}
      >
        {colunas.map((item) => (
          <Metadado key={item.rotulo} item={item} className="pr-4 lg:px-4" />
        ))}
      </dl>
      {largos.length > 0 && (
        <dl className="flex flex-wrap gap-x-8 gap-y-[10px] border-t border-[#eae4ee] py-[10px]">
          {largos.map((item) => (
            <Metadado key={item.rotulo} item={item} linha />
          ))}
        </dl>
      )}
    </section>
  )
}

function Metadado({ item, className, linha = false }) {
  return (
    <div
      className={cn(
        'flex min-w-0 gap-0.5',
        linha ? 'flex-row items-baseline gap-2' : 'flex-col',
        className,
      )}
    >
      <dt className="font-label text-label-sm font-medium text-[#7a7382]">{item.rotulo}</dt>
      <dd
        className={cn(
          'min-w-0 font-semibold break-words text-light-on-surface',
          item.mono
            ? 'font-mono text-[calc(13.1px*var(--escala-texto))] leading-normal'
            : 'font-label text-[calc(14.4px*var(--escala-texto))] leading-normal',
        )}
      >
        {item.valor}
      </dd>
    </div>
  )
}

/**
 * Nível 3 do cabeçalho (também usado nos painéis das filas): rótulo com ícone
 * e texto na mesma linha ("Descrição: …"); `meta` fica à direita.
 */
export function FaixaDescricao({ rotulo, titulo, icone = 'description', meta, conteudo }) {
  return (
    <section
      aria-label={rotulo}
      className="flex flex-wrap items-baseline justify-between gap-x-gutter-lg gap-y-2 border-b border-[#eae4ee] py-[14px]"
    >
      <p className="min-w-[min(100%,20rem)] flex-1 font-body text-body-md text-light-on-surface">
        <span className="mr-2 font-semibold after:content-[':']">
          <Icon name={icone} size={16} className="mr-1.5 align-[-3px]!" />
          <span>{titulo}</span>
        </span>
        <span className="whitespace-pre-line">{conteudo}</span>
      </p>
      {meta && (
        <span className="flex flex-wrap items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">
          {meta}
        </span>
      )}
    </section>
  )
}
