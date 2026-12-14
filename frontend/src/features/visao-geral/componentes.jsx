import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'
import Card, { IconBubble } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Icon from '@/components/ui/Icon'
import Spinner from '@/components/ui/Spinner'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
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
export function Indicadores({ label, children }) {
  return (
    <section
      aria-label={label}
      className="grid grid-cols-2 gap-gutter-md sm:gap-gutter-xl md:grid-cols-4 [&>article>span:first-child]:min-h-[2lh]"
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
          'shrink-0 font-label text-label-lg font-semibold tabular-nums',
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
    <li className="flex items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant p-3">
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
