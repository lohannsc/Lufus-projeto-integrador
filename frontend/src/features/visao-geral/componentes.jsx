import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'
import Card, { IconBubble } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Icon from '@/components/ui/Icon'
import ProgressBar from '@/components/ui/ProgressBar'
import Spinner from '@/components/ui/Spinner'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import { SOMBRA_STATCARD } from '@/components/ui/cardPadrao'
import { PILULA } from '@/components/ui/tones'
import { cn } from '@/lib/cn'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { SEM_DADOS, plural } from './indicadores'

/*
 * Peças de layout comuns aos dashboards (telas 10 a 16): grade 8/4 colunas,
 * faixa de indicadores, métricas compactas, atalhos e listas de registros.
 * Reproduzem a estrutura dos protótipos usando os componentes do Design System.
 */

/**
 * Grade 8 + 4 dos dashboards (Fase 4; Documento Mestre revisado em 13/12/2026):
 * à esquerda (8/12), os KPIs (`topo`) seguidos dos gráficos e tabelas (`main`);
 * à direita (4/12), o resumo operacional (`aside`). Gutter de 32px entre as
 * colunas, 28px entre os blocos e rolagem natural da página (sem alturas
 * fixas). Em telas menores, as colunas são empilhadas.
 */
export function DashboardGrid({ topo, main, aside }) {
  return (
    <div className="grid grid-cols-1 items-start gap-x-[32px] gap-y-[28px] xl:grid-cols-12">
      <div className="flex min-w-0 flex-col gap-[28px] xl:col-span-8">
        {topo}
        {main}
      </div>
      <div className="flex min-w-0 flex-col gap-[28px] xl:col-span-4">{aside}</div>
    </div>
  )
}

/**
 * Faixa dos quatro indicadores do topo: duas colunas no celular (em vez de
 * empilhar quatro cards altos) e quatro a partir do tablet.
 * Os cards da mesma linha têm a mesma altura (StatCard ocupa a célula toda)
 * e o rótulo reserva duas linhas, para que os números fiquem alinhados mesmo
 * quando algum rótulo quebra (padronização de StatCards das novas propostas).
 */
/*
 * ---------- Estrutura v2 dos painéis (proposta relat_rios_gerais_proposta) ----------
 * 1. Faixa de destaque com gradiente pastel: título e descrição à esquerda,
 *    a grade de indicadores (3 faixas) e, na base à direita, o resumo.
 * 2. Corpo assimétrico: à esquerda, a barra de acesso rápido (pílulas) e dois
 *    gráficos de barras lado a lado; à direita (288px), a coluna de gestão com
 *    badge de escopo, atalhos e rodapé, seguida dos painéis do perfil.
 *    A lista operacional do perfil (ex.: Próximos prazos) fica na coluna
 *    esquerda, logo abaixo dos gráficos.
 * Só reorganizam dados que a tela já possui: nenhuma métrica nova é inventada.
 */

const DIVISOR = 'border-[#eae4ee]'

/** Bolhas de ícone em tons pastel (acesso rápido e atalhos de gestão). */
const BOLHAS = {
  neutral: 'bg-light-surface-container text-light-on-surface-variant',
  warning: 'bg-light-warning-container text-light-warning',
  error: 'bg-light-error-container text-light-error',
  info: 'bg-light-info-container text-light-info',
  success: 'bg-light-success-container/60 text-light-success',
  turquoise: 'bg-lufus-turquoise-bg text-lufus-turquoise-ink',
  violet: 'bg-lufus-violet-bg text-lufus-violet-ink',
  amber: 'bg-lufus-amber-bg text-lufus-amber-ink',
}

function Bolha({ icon, tone = 'neutral', size = 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full',
        size === 'sm' ? 'h-7 w-7' : 'h-10 w-10',
        BOLHAS[tone] ?? BOLHAS.neutral,
      )}
    >
      <Icon name={icon} size={size === 'sm' ? 16 : 20} />
    </span>
  )
}

/**
 * Faixa superior: título do escopo e descrição em negrito, a grade de
 * indicadores e, na base à direita, o resumo discreto (`contador`). Sem
 * contador, a `etiqueta` do perfil aparece no cabeçalho.
 * `colunas`: 4 (padrão) ou 5 indicadores por linha.
 */
export function Destaque({ titulo, descricao, etiqueta, contador, label, colunas = 4, children }) {
  return (
    <div className="flex flex-col gap-gutter-lg rounded-md border border-[#eae4ee] bg-linear-to-r from-lufus-turquoise-bg/60 via-lufus-offwhite to-lufus-violet-bg/60 p-gutter-xl">
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="font-headline text-[calc(19px*var(--escala-texto))] leading-snug font-bold text-light-on-surface">
            {titulo}
          </h2>
          {descricao && (
            <p className="font-body text-[calc(14px*var(--escala-texto))] leading-normal font-bold text-light-on-surface-variant">
              {descricao}
            </p>
          )}
        </div>
        {!contador && etiqueta && <Badge tone="outline">{etiqueta}</Badge>}
      </div>
      <Indicadores label={label} colunas={colunas}>
        {children}
      </Indicadores>
      {contador && (
        <p className="text-right font-label text-[calc(12.5px*var(--escala-texto))] leading-normal text-[#7a7382]">
          {contador}
        </p>
      )}
    </div>
  )
}

/** Pílulas de rodapé dos indicadores, nas cores semânticas de status. */
const PILULAS = {
  neutral: 'bg-light-surface-container-high text-light-on-surface-variant',
  limite: 'bg-[#ede9fe] text-[#4f46e5]',
  info: 'bg-[#e0e7ff] text-[#3730a3]',
  warning: 'bg-[#ffedd5] text-[#9a3412]',
  success: 'bg-[#dcfce7] text-[#166534]',
  error: 'bg-[#fee2e2] text-[#991b1b]',
}

/**
 * Indicador da Visão Geral em 3 faixas: rótulo no topo, número no centro exato
 * do card e pílula de apoio na base. As faixas externas têm a mesma altura
 * (1fr), então os números ficam alinhados mesmo quando um texto quebra linha.
 */
export function Indicador({ label, value, helper, tone = 'neutral' }) {
  return (
    <article
      className={cn(
        'grid h-full min-h-[148px] min-w-0 grid-rows-[1fr_auto_1fr] justify-items-center gap-1 text-center',
        'rounded-md border border-[#eae4ee] bg-light-surface-container-lowest px-3 py-3.5',
        SOMBRA_STATCARD,
      )}
    >
      <span className="font-label text-[calc(12.5px*var(--escala-texto))] leading-tight font-medium text-[#6c6574]">
        {label}
      </span>
      <span className="font-headline text-[calc(31px*var(--escala-texto))] leading-none font-bold text-light-on-surface tabular-nums">
        {value}
      </span>
      {helper ? (
        <span className={cn(PILULA, 'self-end font-label text-badge leading-none', PILULAS[tone])}>
          {helper}
        </span>
      ) : (
        // Base vazia: mantém o número no centro.
        <span aria-hidden="true" />
      )}
    </article>
  )
}

/** Cabeçalho das seções v2: faixa clara com título, apoio (texto ou badge) e divisória. */
function CabecalhoSecao({ titulo, subtitulo, apoio, badge = false }) {
  return (
    <header
      className={cn(
        'flex items-center justify-between gap-gutter-md border-b bg-light-surface-container-low px-gutter-lg py-gutter-md',
        DIVISOR,
      )}
    >
      <div className="min-w-0">
        <h2 className="font-title text-title-lg text-light-on-surface">{titulo}</h2>
        {subtitulo && (
          <p className="font-body text-body-sm text-light-on-surface-variant">{subtitulo}</p>
        )}
      </div>
      {apoio &&
        (badge ? (
          <span
            className={cn(
              PILULA,
              'bg-lufus-turquoise-bg font-label text-badge leading-none text-lufus-turquoise-ink',
            )}
          >
            {apoio}
          </span>
        ) : (
          <span className="shrink-0 font-label text-label-sm text-light-on-surface-variant">
            {apoio}
          </span>
        ))}
    </header>
  )
}

/** Barra horizontal de acesso rápido: card branco único com pílulas. */
export function AcessoRapido({ titulo, apoio = 'Acesso rápido', label, children }) {
  return (
    <section
      aria-label={label ?? titulo}
      className={cn(
        'overflow-hidden rounded-md border bg-light-surface-container-lowest shadow-card',
        DIVISOR,
      )}
    >
      <CabecalhoSecao titulo={titulo} apoio={apoio} />
      <div className="grid grid-cols-1 gap-gutter-sm p-gutter-md sm:grid-cols-2 lg:grid-cols-4">
        {children}
      </div>
    </section>
  )
}

/** Fundo pastel e borda das pílulas de acesso rápido, no tom da bolha. */
const FUNDOS_PILULA = {
  neutral: 'border-light-surface-container-highest bg-light-surface-container-low',
  warning: 'border-light-warning/20 bg-light-warning-container/35',
  error: 'border-light-error/20 bg-light-error-container/40',
  info: 'border-light-info/20 bg-light-info-container/45',
  turquoise: 'border-lufus-turquoise-ink/20 bg-lufus-turquoise-bg/45',
  violet: 'border-lufus-violet/20 bg-lufus-violet-bg/60',
}

/**
 * Pílula de acesso rápido: ícone em bolha pastel e rótulo à esquerda,
 * centralizados na vertical, e a contagem (`valor`, opcional) à direita.
 */
export function BlocoAcesso({ to, icon, rotulo, valor, tone = 'neutral' }) {
  return (
    <Link
      to={to}
      className={cn(
        'flex min-h-[58px] min-w-0 items-center justify-between gap-2 rounded-full border py-2 pr-5 pl-2 transition-colors',
        'hover:border-light-primary/40 hover:bg-light-surface-container-lowest focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
        FUNDOS_PILULA[tone],
      )}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <Bolha icon={icon} tone={tone} />
        <span className="min-w-0 font-label text-[calc(15px*var(--escala-texto))] leading-tight font-semibold text-light-on-surface">
          {rotulo}
        </span>
      </span>
      {valor != null && (
        <span className="shrink-0 font-headline text-[calc(20px*var(--escala-texto))] leading-none font-bold text-light-on-surface tabular-nums">
          {valor}
        </span>
      )}
    </Link>
  )
}

/**
 * Coluna lateral de gestão: cabeçalho com badge de escopo (`apoio`), lista de
 * cartões de navegação e rodapé resumido opcional.
 */
export function ColunaGestao({ titulo, subtitulo, apoio, label, rodape, children }) {
  return (
    <aside
      aria-label={label ?? titulo}
      className={cn(
        'flex flex-col overflow-hidden rounded-md border bg-light-surface-container-lowest shadow-card',
        DIVISOR,
      )}
    >
      <CabecalhoSecao titulo={titulo} subtitulo={subtitulo} apoio={apoio} badge />
      <nav aria-label={titulo} className="flex flex-col gap-gutter-sm p-gutter-md">
        {children}
      </nav>
      {rodape && (
        <div
          className={cn(
            'mt-auto border-t bg-light-surface-container-low/60 px-gutter-lg py-gutter-sm font-label text-label-sm text-light-on-surface-variant',
            DIVISOR,
          )}
        >
          {rodape}
        </div>
      )}
    </aside>
  )
}

/**
 * Menu rápido: padrão oficial da sub-navegação de 2º nível. Card em faixa acima
 * do conteúdo da página, com um ItemGestao por página e a rota atual em
 * destaque. Com uma página só, não há o que navegar e ele não aparece.
 * `itens`: [{ to, icon, titulo, detalhe, tone, ativo }]; `apoio`: pílula de contexto.
 */
export function MenuRapido({ apoio, itens }) {
  if (itens.length < 2) return null
  return (
    <section
      className={cn(
        'overflow-hidden rounded-md border bg-light-surface-container-lowest shadow-card',
        DIVISOR,
      )}
    >
      <CabecalhoSecao titulo="Menu rápido" apoio={apoio} badge />
      <nav
        aria-label="Menu rápido"
        className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-gutter-sm p-gutter-md"
      >
        {itens.map((item) => (
          <ItemGestao key={item.to} {...item} />
        ))}
      </nav>
    </section>
  )
}

/**
 * Cartão de navegação do Menu rápido e das colunas de gestão: bolha, título,
 * subtítulo e seta. `ativo`: página atual.
 */
export function ItemGestao({ to, icon, titulo, detalhe, tone = 'neutral', ativo = false }) {
  return (
    <Link
      to={to}
      aria-current={ativo ? 'page' : undefined}
      className={cn(
        'flex items-center gap-gutter-sm rounded-md border px-gutter-sm py-2 transition-colors',
        'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
        ativo
          ? 'border-light-primary bg-brand-blush'
          : cn(
              'bg-lufus-cream-low/40 hover:border-light-primary/40 hover:bg-light-surface-container-lowest',
              DIVISOR,
            ),
      )}
    >
      <Bolha icon={icon} tone={tone} size="sm" />
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span
          className={cn(
            'font-label text-label-md font-semibold',
            ativo ? 'text-light-primary' : 'text-light-on-surface',
          )}
        >
          {titulo}
        </span>
        {detalhe && (
          <span className="font-body text-label-sm text-light-on-surface-variant">{detalhe}</span>
        )}
      </span>
      <Icon name="chevron_right" size={18} className="shrink-0 text-light-on-surface-variant" />
    </Link>
  )
}

/**
 * Gráfico de distribuição em barras horizontais (rótulo, barra e valor).
 * `itens`: [{ rotulo, valor }], já ordenados pelo chamador.
 */
export function GraficoDistribuicao({ titulo, descricao, itens, vazio, unidade = 'demanda' }) {
  const total = itens.reduce((soma, item) => soma + item.valor, 0)
  return (
    <Card aria-label={titulo} className="flex h-full min-h-[220px] flex-col gap-gutter-md">
      <header
        className={cn('flex items-start justify-between gap-2 border-b pb-gutter-sm', DIVISOR)}
      >
        <div className="min-w-0">
          <h3 className="font-title text-title-lg text-light-on-surface">{titulo}</h3>
          {descricao && (
            <p className="font-body text-body-sm text-light-on-surface-variant">{descricao}</p>
          )}
        </div>
        <span
          className={cn(
            PILULA,
            'bg-light-surface-container-low font-label text-badge leading-none text-light-on-surface',
          )}
        >
          {plural(total, unidade)}
        </span>
      </header>
      {total === 0 ? (
        <ListaVazia>{vazio}</ListaVazia>
      ) : (
        <ul className="flex flex-col gap-[14px]">
          {itens.map((item) => {
            const pct = Math.round((item.valor / total) * 100)
            return (
              <li key={item.rotulo} className="flex flex-col gap-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-label text-label-md text-light-on-surface">
                    {item.rotulo}
                  </span>
                  <span className="shrink-0 font-label text-label-md text-light-on-surface">
                    {item.valor} · {pct}%
                  </span>
                </span>
                <ProgressBar value={pct} label={item.rotulo} />
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

/** Cabeçalho comum dos cards de gráfico: título, descrição e total em pílula. */
function CabecalhoGrafico({ titulo, descricao, total }) {
  return (
    <header className={cn('flex items-start justify-between gap-2 border-b pb-gutter-sm', DIVISOR)}>
      <div className="min-w-0">
        <h3 className="font-title text-title-lg text-light-on-surface">{titulo}</h3>
        {descricao && (
          <p className="font-body text-body-sm text-light-on-surface-variant">{descricao}</p>
        )}
      </div>
      {total && (
        <span
          className={cn(
            PILULA,
            'bg-light-surface-container-low font-label text-badge leading-none text-light-on-surface',
          )}
        >
          {total}
        </span>
      )}
    </header>
  )
}

/** Cores das fatias da rosca, na ordem dos itens (paleta da identidade). */
const CORES_ROSCA = [
  { traco: 'var(--color-lufus-turquoise)', ponto: 'bg-lufus-turquoise' },
  { traco: 'var(--color-lufus-violet)', ponto: 'bg-lufus-violet' },
  { traco: 'var(--color-lufus-amber)', ponto: 'bg-lufus-amber' },
  { traco: 'var(--color-lufus-blue)', ponto: 'bg-lufus-blue' },
  { traco: 'var(--color-lufus-coral)', ponto: 'bg-lufus-coral' },
  { traco: 'var(--color-lufus-success)', ponto: 'bg-lufus-success' },
]
const COR_NEUTRA = { traco: 'var(--color-lufus-outline)', ponto: 'bg-lufus-outline' }
const RAIO = 44
const CIRCUNFERENCIA = 2 * Math.PI * RAIO

/**
 * Gráfico em rosca (SVG) com legenda: rótulo e quantidade num só texto e o
 * percentual à direita. `itens`: [{ rotulo, valor, neutro?, cor? }] (dados reais;
 * `neutro` usa o cinza, ex.: contas sem função; `cor` fixa a posição na paleta).
 */
export function GraficoRosca({ titulo, descricao, itens, vazio, unidade = 'demanda' }) {
  const total = itens.reduce((soma, item) => soma + item.valor, 0)
  const arco = (n) => (total ? (n / total) * CIRCUNFERENCIA : 0)
  const fatias = itens.map((item, i) => ({
    ...item,
    cor: item.neutro ? COR_NEUTRA : CORES_ROSCA[(item.cor ?? i) % CORES_ROSCA.length],
    comprimento: arco(item.valor),
    inicio: arco(itens.slice(0, i).reduce((soma, x) => soma + x.valor, 0)),
  }))
  const resumo = fatias.map((f) => `${f.rotulo}: ${f.valor}`).join('; ')
  return (
    <Card aria-label={titulo} className="flex h-full min-h-[220px] flex-col gap-gutter-md">
      <CabecalhoGrafico titulo={titulo} descricao={descricao} total={plural(total, unidade)} />
      {total === 0 ? (
        <ListaVazia>{vazio}</ListaVazia>
      ) : (
        <div className="my-auto flex flex-wrap items-center justify-center gap-gutter-lg">
          <div className="relative h-36 w-36 shrink-0">
            <svg
              viewBox="0 0 120 120"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={`${titulo}, ${plural(total, unidade)}: ${resumo}`}
            >
              <circle
                cx="60"
                cy="60"
                r={RAIO}
                fill="none"
                stroke="var(--color-light-surface-container)"
                strokeWidth="18"
              />
              {fatias.map((fatia) => (
                <circle
                  key={fatia.rotulo}
                  cx="60"
                  cy="60"
                  r={RAIO}
                  fill="none"
                  stroke={fatia.cor.traco}
                  strokeWidth="18"
                  strokeDasharray={`${fatia.comprimento} ${CIRCUNFERENCIA}`}
                  strokeDashoffset={-fatia.inicio}
                />
              ))}
            </svg>
            {/* Total no centro do anel (o SVG já informa os valores aos leitores de tela). */}
            <span
              aria-hidden="true"
              className="absolute inset-0 flex flex-col items-center justify-center leading-tight"
            >
              <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
                {total}
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {total === 1 ? unidade : `${unidade}s`}
              </span>
            </span>
          </div>
          <ul className="flex min-w-40 flex-1 flex-col gap-[12px]">
            {fatias.map((fatia) => (
              <li key={fatia.rotulo} className="flex items-center justify-between gap-gutter-sm">
                <span className="flex min-w-0 items-center gap-gutter-sm font-body text-body-sm text-light-on-surface">
                  <span
                    aria-hidden="true"
                    className={cn('h-2.5 w-2.5 shrink-0 rounded-full', fatia.cor.ponto)}
                  />
                  <span className="truncate">{`${fatia.rotulo} (${fatia.valor})`}</span>
                </span>
                <span className="shrink-0 font-label text-label-md text-light-on-surface-variant">
                  {Math.round((fatia.valor / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}

/**
 * Barras horizontais empilhadas comparando duas quantidades por linha (ex.:
 * contas ativas × inativas por perfil). `linhas`: [{ rotulo, a, b }];
 * `legendas`: [rótulo de a, rótulo de b]. `percentual`: mostra, à direita da
 * contagem, a fatia de `a` no total da linha (ex.: % de contas ativas).
 * `totalRegistros`: total do cabeçalho quando um registro conta em mais de uma linha.
 */
export function GraficoComparativo({
  titulo,
  descricao,
  linhas,
  legendas,
  vazio,
  unidade,
  percentual = false,
  totalRegistros,
}) {
  const maior = Math.max(0, ...linhas.map((l) => l.a + l.b))
  const total = linhas.reduce((soma, l) => soma + l.a + l.b, 0)
  return (
    <Card aria-label={titulo} className="flex h-full min-h-[220px] flex-col gap-gutter-md">
      <CabecalhoGrafico
        titulo={titulo}
        descricao={descricao}
        total={plural(totalRegistros ?? total, unidade)}
      />
      {total === 0 ? (
        <ListaVazia>{vazio}</ListaVazia>
      ) : (
        <>
          <ul className="flex flex-col gap-[14px]">
            {linhas.map((linha) => (
              <li key={linha.rotulo} className="flex flex-col gap-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-label text-label-md text-light-on-surface">
                    {linha.rotulo}
                  </span>
                  <span className="flex shrink-0 items-baseline gap-2 font-label text-label-md">
                    <span className="text-light-on-surface">{`${linha.a} · ${linha.b}`}</span>
                    {percentual && (
                      <span className="min-w-[4.5ch] text-right text-light-on-surface-variant">
                        {Math.round((linha.a / (linha.a + linha.b || 1)) * 100)}%
                      </span>
                    )}
                  </span>
                </span>
                <span
                  role="img"
                  aria-label={`${linha.rotulo}: ${linha.a} ${legendas[0].toLowerCase()}, ${linha.b} ${legendas[1].toLowerCase()}`}
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-light-surface-container-low"
                >
                  <span
                    className="h-full bg-light-success"
                    style={{ width: `${maior ? (linha.a / maior) * 100 : 0}%` }}
                  />
                  <span
                    className="h-full bg-light-outline-variant"
                    style={{ width: `${maior ? (linha.b / maior) * 100 : 0}%` }}
                  />
                </span>
              </li>
            ))}
          </ul>
          <p
            aria-hidden="true"
            className="flex flex-wrap gap-gutter-md font-label text-label-sm text-light-on-surface-variant"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-light-success" />
              {legendas[0]}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-light-outline-variant" />
              {legendas[1]}
            </span>
          </p>
        </>
      )}
    </Card>
  )
}

/**
 * Cumprimento de SLA por grupo: barra com o percentual de demandas no prazo
 * (dados de `resumoPorGrupo`). Tom: verde (todas no prazo), âmbar (alerta ou
 * encerradas fora do prazo) e vermelho (demanda ativa vencida).
 */
export function GraficoSla({ titulo, descricao, linhas, vazio }) {
  const comDados = linhas.filter((l) => l.sla)
  return (
    <Card aria-label={titulo} className="flex h-full min-h-[220px] flex-col gap-gutter-md">
      <CabecalhoGrafico
        titulo={titulo}
        descricao={descricao}
        total={plural(comDados.length, 'área', 'áreas')}
      />
      {comDados.length === 0 ? (
        <ListaVazia>{vazio}</ListaVazia>
      ) : (
        <ul className="flex flex-col gap-[14px]">
          {comDados.map((linha) => {
            const foraDoPrazo = linha.sla.noPrazo < linha.sla.total
            const tone = linha.emAtraso
              ? 'error'
              : linha.emAlerta || foraDoPrazo
                ? 'warning'
                : 'success'
            return (
              <li key={linha.id} className="flex flex-col gap-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-label text-label-md text-light-on-surface">
                    {linha.nome}
                  </span>
                  <span className="shrink-0 font-label text-label-md text-light-on-surface">
                    {`${linha.sla.percentual}% · ${linha.sla.noPrazo}/${linha.sla.total}`}
                  </span>
                </span>
                <ProgressBar
                  value={linha.sla.percentual}
                  tone={tone}
                  label={`${linha.nome}: SLA`}
                />
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

/**
 * Grade v2 em 2 níveis:
 * 1. `destaque` (largura total);
 * 2. à esquerda, `acesso`, `graficos` lado a lado e `children` (listas e
 *    tabelas operacionais); à direita (288px), `gestao` e `lateral`.
 */
export function LayoutV2({ destaque, acesso, gestao, lateral, graficos, children }) {
  return (
    <div className="flex flex-col gap-[28px]">
      {destaque}
      <div className="grid grid-cols-1 items-start gap-x-[32px] gap-y-[28px] xl:grid-cols-[minmax(0,1fr)_288px]">
        <div className="flex min-w-0 flex-col gap-[28px]">
          {acesso}
          {graficos && (
            <div className="grid grid-cols-1 items-stretch gap-[28px] md:grid-cols-2">
              {graficos}
            </div>
          )}
          {children}
        </div>
        <div className="flex min-w-0 flex-col gap-[28px]">
          {gestao}
          {lateral}
        </div>
      </div>
    </div>
  )
}

export function Indicadores({ label, colunas = 4, children }) {
  return (
    <section
      aria-label={label}
      className={cn(
        'grid grid-cols-2 items-stretch gap-gutter-md sm:gap-gutter-xl',
        colunas === 5 ? 'md:grid-cols-3 xl:grid-cols-5' : 'md:grid-cols-4',
      )}
    >
      {children}
    </section>
  )
}

/**
 * Card de seção dos dashboards, no estilo das propostas do Stitch: título e
 * subtítulo à esquerda, ação como link textual à direita (o chamador passa um
 * Button `variant="link"`) e linha divisória abaixo do cabeçalho.
 * Props `icon`/`iconTone` dos chamadores são ignoradas (sem ícone no cabeçalho).
 */
export function Painel({ label, className, children, title, subtitle, action }) {
  return (
    <Card aria-label={label ?? title} className={cn('flex flex-col gap-gutter-lg', className)}>
      <header className="flex flex-wrap items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
        <div className="min-w-48 flex-1">
          <h2 className="font-title text-title-lg text-light-on-surface">{title}</h2>
          {subtitle && (
            <p className="font-body text-body-sm text-light-on-surface-variant">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      {children}
    </Card>
  )
}

/**
 * Linha rótulo → valor dos painéis de desempenho (lista com divisórias, como
 * nas propostas do Stitch). O valor usa sempre o grafite neutro (#1E1A22,
 * `text-light-on-surface`): a cor não é usada como decoração. Sem dados, o
 * valor é "—" com a indicação "Sem dados disponíveis" sob o rótulo.
 */
export function Metrica({ label, value }) {
  const ausente = value == null
  return (
    <div className="flex items-center justify-between gap-gutter-md py-3 first:pt-0 last:pb-0">
      <span className="flex min-w-0 flex-col">
        <span className="font-body text-body-md text-light-on-surface">{label}</span>
        {ausente && (
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Sem dados disponíveis
          </span>
        )}
      </span>
      <span
        className={cn(
          'shrink-0 font-label text-label-lg font-semibold',
          ausente ? 'text-light-on-surface-variant' : 'text-light-on-surface',
        )}
      >
        {ausente ? SEM_DADOS : value}
      </span>
    </div>
  )
}

/**
 * Painel "Meu desempenho": lista rótulo → valor com divisórias e etiqueta
 * discreta no cabeçalho (a função do usuário), como nas propostas do Stitch.
 * Exibido somente para Supervisor, Atendente de Triagem e Atendente Técnico
 * (não para Administrador e Gerente).
 */
export function PainelDesempenho({ title = 'Meu desempenho', etiqueta, descricao, children }) {
  return (
    <Card aria-label={title} className="flex flex-col gap-gutter-md">
      <header className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-gutter-md">
        <h2 className="font-title text-title-lg text-light-on-surface">{title}</h2>
        {etiqueta && <Badge tone="outline">{etiqueta}</Badge>}
      </header>
      {descricao && (
        <p className="font-body text-body-sm text-light-on-surface-variant">{descricao}</p>
      )}
      <div className="flex flex-col divide-y divide-light-outline-variant">{children}</div>
    </Card>
  )
}

/**
 * Painel lateral (Acesso rápido, Atalhos, Requerem atenção, Validar demandas).
 * Sem ação, o ícone fica à direita do título; com ação (ex.: "Ver fila"), o
 * ícone passa para a esquerda e a ação ocupa a direita, como nos protótipos.
 */
export function PainelLateral({ title, icon, iconTone, action, children, className }) {
  const bolha = <IconBubble icon={icon} tone={iconTone} />
  return (
    <Card aria-label={title} className={cn('flex flex-col gap-gutter-md', className)}>
      <header className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          {action && bolha}
          <h2 className="font-title text-title-lg text-light-on-surface">{title}</h2>
        </div>
        {action ?? bolha}
      </header>
      {children}
    </Card>
  )
}

/** Atalho em pílula com seta (Acesso rápido / Atalhos rápidos). */
export function Atalho({ to, children }) {
  return (
    <Link
      to={to}
      className="flex items-center justify-between gap-2 rounded-full border border-light-outline-variant p-3 shadow-sm transition-all duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none active:scale-[0.99]"
    >
      <span className="font-label text-label-lg text-light-on-surface">{children}</span>
      <Icon name="chevron_right" className="text-light-on-surface-variant" />
    </Link>
  )
}

/** Item de lista em card com borda (tickets aguardando análise, próximos prazos). */
export function ItemRegistro({ codigo, titulo, detalhe, detalheTone = 'default', action }) {
  return (
    <li className="flex items-center justify-between gap-gutter-md rounded-md border border-[#eae4ee] p-3">
      <div className="min-w-0">
        <span className="block font-mono text-mono-sm font-semibold text-light-primary">
          {codigo}
        </span>
        <p className="font-body text-body-md text-light-on-surface">{titulo}</p>
        {detalhe && (
          <p
            className={cn(
              'font-body text-body-sm',
              detalheTone === 'error' ? 'text-light-error' : 'text-light-on-surface-variant',
            )}
          >
            {detalhe}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </li>
  )
}

/** Item compacto dos painéis laterais (fundo lilás; Validar demandas, Requerem atenção). */
export function ItemCompacto({ codigo, titulo, action }) {
  return (
    <li className="flex items-center justify-between gap-gutter-md rounded bg-light-surface-container-low p-3">
      <div className="min-w-0">
        <span className="block font-mono text-mono-sm font-semibold text-light-primary">
          {codigo}
        </span>
        <p className="font-label text-label-md text-light-on-surface">{titulo}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </li>
  )
}

/** Lista vazia dentro de um painel. */
export function ListaVazia({ children }) {
  return <EmptyState icon="check_circle" description={children} className="p-6" />
}

/**
 * Percentual no prazo em pílula. Vermelho: há Demanda ativa vencida.
 * Amarelo: há Demanda ativa em alerta ou alguma do grupo saiu do prazo.
 * Verde: todas dentro do prazo.
 */
export function SlaBadge({ resumo, emAtraso = 0, emAlerta = 0 }) {
  if (!resumo)
    return (
      <span className="font-label text-label-sm text-light-on-surface-variant">{SEM_DADOS}</span>
    )
  const foraDoPrazo = resumo.noPrazo < resumo.total
  const tone = emAtraso ? 'error' : emAlerta || foraDoPrazo ? 'warning' : 'success'
  // O motivo do tom também em texto (dica e leitores de tela), não só pela cor.
  const motivo = emAtraso
    ? `${plural(emAtraso, 'demanda')} em atraso`
    : emAlerta
      ? `${plural(emAlerta, 'demanda')} ${emAlerta === 1 ? 'próxima' : 'próximas'} do vencimento`
      : foraDoPrazo
        ? 'há demandas encerradas fora do prazo'
        : 'todas no prazo'
  return (
    <Badge tone={tone} className="tabular-nums" title={motivo}>
      {`${resumo.percentual}%`}
      <span className="sr-only"> — {motivo}</span>
    </Badge>
  )
}

/**
 * Aguarda as consultas do dashboard com o estado padronizado de carregamento
 * e de falha (ícone e cor de erro, mensagem da API, anúncio e nova tentativa).
 */
export function AguardarDados({ queries, children }) {
  return (
    <AguardarConsultas
      queries={queries}
      titulo="Não foi possível carregar a Visão Geral"
      carregando="Carregando a Visão Geral"
    >
      {children}
    </AguardarConsultas>
  )
}

/**
 * Distribuição operacional por Departamento (Gerente) ou por Equipe
 * (Supervisor de Departamento): Demandas ativas, vencidas e percentual no prazo.
 */
export function TabelaDistribuicao({ grupo, linhas }) {
  return (
    <Table empilhar>
      <THead>
        <tr>
          <TH>{grupo}</TH>
          <TH>Demandas ativas</TH>
          <TH>Vencidas</TH>
          <TH>SLA no prazo</TH>
        </tr>
      </THead>
      <TBody>
        {linhas.map((linha) => (
          <TR key={linha.id}>
            <TD className="min-w-40 text-body-md">{linha.nome}</TD>
            <TD rotulo="Demandas ativas" className="tabular-nums">
              {linha.ativas}
            </TD>
            <TD
              rotulo="Vencidas"
              className={cn(
                'tabular-nums',
                linha.emAtraso ? 'text-light-error' : 'text-light-on-surface-variant',
              )}
            >
              {linha.emAtraso}
            </TD>
            <TD rotulo="SLA no prazo">
              <SlaBadge resumo={linha.sla} emAtraso={linha.emAtraso} emAlerta={linha.emAlerta} />
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  )
}
