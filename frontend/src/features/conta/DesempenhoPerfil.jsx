import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import StatusBadge from '@/components/ui/StatusBadge'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { PATHS, caminhoDemanda } from '@/app/paths'
import { useConfiguracaoSla, useDemandas, useTickets } from '@/services/queries'
import { AguardarDados, ListaVazia } from '@/features/visao-geral/componentes'
import {
  SEM_DADOS,
  comStatus,
  dataRelativa,
  duracao,
  estaAtiva,
  percentualNoPrazo,
  plural,
  textoPercentual,
} from '@/features/visao-geral/indicadores'
import { DIAS_SEMANA, tempoMedioUtil } from '@/features/gerenciamento/regras'
import { PILULA } from '@/components/ui/tones'
import { cn } from '@/lib/cn'
import {
  atendidas,
  atendidasHoje,
  atendidasPorServico,
  atividades,
  demandasDoUsuario,
  evolucaoMensal,
  variacaoMensal,
} from './perfilIndicadores'

/*
 * Desempenho individual de Meu Perfil (proposta lufus_helpdesk_meu_perfil_proposta),
 * exclusivo de Supervisor, Atendente de Triagem e Atendente Técnico.
 * A "Meta" e o status "Abandonada" da proposta não existem no sistema e não são
 * exibidos; as demais informações vêm das Demandas do usuário.
 */

const FINALIZADORAS = new Set(['encerrada', 'cancelado'])
const CAIXA = 'rounded-[10px] border border-[#eae4ee] bg-light-surface-container-low'
const RECENTES = 4
/** Corpo dos cards da coluna direita: conteúdo no centro, nos dois eixos. */
const CORPO_CENTRAL = 'flex flex-1 flex-col items-center justify-center gap-3 text-center'

export default function DesempenhoPerfil({ user, aba }) {
  const triagem = user.visao === 'triagem'
  const demandas = useDemandas(triagem ? {} : { responsavel: 'eu' })
  const tickets = useTickets()
  const sla = useConfiguracaoSla()
  return (
    <AguardarDados queries={[demandas, tickets, sla]}>
      {() => {
        const minhas = demandasDoUsuario(user, demandas.data, tickets.data)
        if (aba === 'estatisticas') return <Estatisticas demandas={minhas} />
        if (aba === 'historico') {
          return <Atividades titulo="Histórico de atividades" demandas={minhas} triagem={triagem} />
        }
        return <VisaoGeral demandas={minhas} triagem={triagem} calendario={sla.data.calendario} />
      }}
    </AguardarDados>
  )
}

function VisaoGeral({ demandas, triagem, calendario }) {
  const agora = new Date()
  const meses = evolucaoMensal(demandas, 6, agora)
  return (
    <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)_290px]">
      <div className="flex min-w-0 flex-col gap-5">
        <DesenvolvimentoMensal meses={meses.slice(-3).reverse()} />
        <Atividades
          titulo="Atividades Recentes"
          demandas={demandas}
          limite={RECENTES}
          triagem={triagem}
          compacta
          className="flex-1"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-5 [&>*]:flex-1">
        <Evolucao meses={meses} />
        <TempoMedio meses={meses} />
      </div>
      {/* Três cards uniformes: mesma altura, padding, raio e borda. */}
      <div className="grid min-w-0 auto-rows-fr grid-cols-1 gap-5 lg:col-span-2 lg:grid-cols-3 xl:col-span-1 xl:grid-cols-1 [&>*]:min-h-[232px]">
        <ResumoDoDia demandas={demandas} calendario={calendario} agora={agora} />
        <DemandasAtendidas demandas={demandas} variacao={variacaoMensal(meses)} />
        <EstatisticasServicos demandas={demandas} />
      </div>
    </div>
  )
}

function Titulo({ children, apoio }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-headline text-headline-xs text-light-on-surface">{children}</h2>
      {apoio}
    </header>
  )
}

function DesenvolvimentoMensal({ meses }) {
  return (
    <Card aria-label="Desenvolvimento Mensal" padding="md" className="flex flex-col gap-3">
      <Titulo
        apoio={
          <span className="font-label text-label-sm text-light-on-surface-variant">3 meses</span>
        }
      >
        Desenvolvimento Mensal
      </Titulo>
      <ul className="flex flex-1 flex-col justify-between gap-2">
        {meses.map((mes) => (
          <li key={mes.id} className={cn(CAIXA, 'flex items-center gap-2.5 px-3 py-2')}>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lufus-violet-bg text-lufus-violet-ink"
            >
              <Icon name="calendar_month" size={18} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-label text-label-md font-semibold text-light-on-surface">
                {mes.nome}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
                {`${plural(mes.total, 'atendida')} · SLA ${mes.sla == null ? SEM_DADOS : `${mes.sla}%`}`}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <Button as={Link} to="?aba=estatisticas" variant="secondary" className="self-center">
        Ver evolução completa
      </Button>
    </Card>
  )
}

const LARGURA = 480
const ALTURA = 190
const TOPO = 24
const BASE = 160

/** Barras: Demandas atendidas no mês. Linha: % no prazo (meses sem base ficam sem ponto). */
function Evolucao({ meses }) {
  const maior = Math.max(1, ...meses.map((m) => m.total))
  const passo = LARGURA / meses.length
  const x = (i) => passo * i + passo / 2
  const y = (fracao) => BASE - fracao * (BASE - TOPO)
  const pontos = meses.flatMap((m, i) =>
    m.sla == null ? [] : [{ ...m, x: x(i), y: y(m.sla / 100) }],
  )
  const resumo = meses
    .map(
      (m) =>
        `${m.nome}: ${plural(m.total, 'atendida')}, SLA ${m.sla == null ? 'sem dados' : `${m.sla}%`}`,
    )
    .join('; ')
  return (
    <Card aria-label="Evolução de Demandas & SLA" padding="md" className="flex flex-col gap-3">
      <Titulo
        apoio={
          <span
            aria-hidden="true"
            className="flex items-center gap-3 font-label text-label-sm text-light-on-surface"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-lufus-violet" />
              Atendidas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-lufus-turquoise" />
              SLA
            </span>
          </span>
        }
      >
        Evolução de Demandas & SLA
      </Titulo>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        {`Atendimentos e SLA mensal (${meses[0].curto}–${meses.at(-1).curto})`}
      </p>
      <svg
        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
        role="img"
        aria-label={`Evolução de Demandas e SLA: ${resumo}`}
        className="my-auto max-h-[220px] w-full"
      >
        {[0, 0.5, 1].map((f) => (
          <line
            key={f}
            x1="0"
            x2={LARGURA}
            y1={y(f)}
            y2={y(f)}
            stroke="var(--color-light-surface-container)"
          />
        ))}
        {meses.map((m, i) => (
          <g key={m.id}>
            {m.total > 0 && (
              <>
                <rect
                  x={x(i) - 16}
                  y={y(m.total / maior)}
                  width="32"
                  height={BASE - y(m.total / maior)}
                  rx="4"
                  fill="var(--color-lufus-violet)"
                />
                <text
                  x={x(i)}
                  y={BASE - 6}
                  textAnchor="middle"
                  className="fill-white font-label text-[11px] font-semibold tabular-nums"
                >
                  {m.total}
                </text>
              </>
            )}
            <text
              x={x(i)}
              y={ALTURA - 10}
              textAnchor="middle"
              className="fill-light-on-surface-variant font-label text-[12px]"
            >
              {m.curto}
            </text>
          </g>
        ))}
        {pontos.length > 1 && (
          <polyline
            points={pontos.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="var(--color-lufus-turquoise)"
            strokeWidth="2"
          />
        )}
        {pontos.map((p) => (
          <g key={p.id}>
            <circle
              cx={p.x}
              cy={p.y}
              r="4"
              fill="var(--color-lufus-turquoise)"
              stroke="white"
              strokeWidth="2"
            />
            <text
              x={p.x}
              y={p.y - 9}
              textAnchor="middle"
              className="fill-lufus-turquoise-ink font-label text-[11px]"
            >
              {p.sla}%
            </text>
          </g>
        ))}
      </svg>
    </Card>
  )
}

/** Barras: tempo médio útil das Demandas atendidas em cada mês (mês sem base: "—"). */
function TempoMedio({ meses }) {
  const maior = Math.max(1, ...meses.map((m) => m.tempo ?? 0))
  const passo = LARGURA / meses.length
  const altura = (tempo) => Math.max(3, (tempo / maior) * (BASE - TOPO))
  const resumo = meses
    .map((m) => `${m.nome}: ${m.tempo == null ? 'sem dados' : duracao(m.tempo)}`)
    .join('; ')
  return (
    <Card aria-label="Tempo médio de atendimento" padding="md" className="flex flex-col gap-3">
      <Titulo>Tempo médio de atendimento</Titulo>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        {`Horas úteis por demanda atendida (${meses[0].curto}–${meses.at(-1).curto})`}
      </p>
      <svg
        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
        role="img"
        aria-label={`Tempo médio de atendimento: ${resumo}`}
        className="my-auto max-h-[220px] w-full"
      >
        {[0, 0.5, 1].map((f) => (
          <line
            key={f}
            x1="0"
            x2={LARGURA}
            y1={BASE - f * (BASE - TOPO)}
            y2={BASE - f * (BASE - TOPO)}
            stroke="var(--color-light-surface-container)"
          />
        ))}
        {meses.map((m, i) => {
          const centro = passo * i + passo / 2
          const topo = m.tempo == null ? BASE : BASE - altura(m.tempo)
          return (
            <g key={m.id}>
              {m.tempo != null && (
                <rect
                  x={centro - 16}
                  y={topo}
                  width="32"
                  height={BASE - topo}
                  rx="4"
                  fill="var(--color-lufus-turquoise)"
                />
              )}
              <text
                x={centro}
                y={topo - 8}
                textAnchor="middle"
                className={
                  m.tempo == null
                    ? 'fill-light-on-surface-variant font-label text-[11px]'
                    : 'fill-lufus-turquoise-ink font-mono text-[11px] font-semibold'
                }
              >
                {m.tempo == null ? SEM_DADOS : duracao(m.tempo)}
              </text>
              <text
                x={centro}
                y={ALTURA - 10}
                textAnchor="middle"
                className="fill-light-on-surface-variant font-label text-[12px]"
              >
                {m.curto}
              </text>
            </g>
          )
        })}
      </svg>
    </Card>
  )
}

/** Demandas do usuário, da movimentação mais recente para a mais antiga. `compacta`: coluna estreita. */
function Atividades({ titulo, demandas, triagem, limite, compacta = false, className }) {
  const lista = atividades(demandas)
  return (
    <Card aria-label={titulo} padding="md" className={cn('flex flex-col gap-3', className)}>
      <Titulo
        apoio={
          <Button as={Link} to={triagem ? PATHS.consultaDemandas : PATHS.demandas} variant="link">
            Ver todas as demandas
          </Button>
        }
      >
        {titulo}
      </Titulo>
      {triagem && (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Demandas dos tickets sob sua responsabilidade na Triagem.
        </p>
      )}
      {lista.length === 0 ? (
        <ListaVazia>Nenhuma demanda registrada para você.</ListaVazia>
      ) : (
        <ul aria-label={titulo} className="flex flex-col divide-y divide-[#eae4ee]">
          {lista.slice(0, limite).map((d) => (
            <li key={d.id_demanda}>
              <Link
                to={caminhoDemanda(d.id_demanda)}
                className={cn(
                  'flex gap-x-4 gap-y-1.5 rounded-sm py-2.5',
                  compacta ? 'flex-col' : 'flex-wrap items-center justify-between',
                  'hover:bg-light-surface-container-low focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="shrink-0 font-mono text-mono-sm font-semibold text-light-primary">
                      {d.codigo}
                    </span>
                    <span className="truncate font-label text-label-md font-semibold text-light-on-surface">
                      {d.servico?.nome ?? d.tipo_servico?.nome ?? d.ticket.assunto}
                    </span>
                  </span>
                  <span className="truncate font-body text-label-sm text-light-on-surface-variant">
                    Ticket <span className="font-mono font-semibold">{d.ticket.codigo}</span>
                    {d.categoria && ` · ${d.categoria.nome}`}
                  </span>
                </span>
                <span
                  className={cn(
                    'flex shrink-0 items-center gap-3',
                    compacta && 'justify-between gap-2',
                  )}
                >
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {dataRelativa(d.data_atividade)}
                  </span>
                  <StatusBadge type="demanda" value={d.status.nome} />
                  {!compacta && (
                    <Icon
                      name="chevron_right"
                      size={18}
                      className="text-light-on-surface-variant"
                    />
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

const HOJE = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

function ResumoDoDia({ demandas, calendario, agora }) {
  // Dia da semana em Brasília (UTC-3), como no cálculo do SLA.
  const dia = new Date(agora.getTime() - 3 * 60 * 60 * 1000).getUTCDay()
  const util = calendario.dias_semana.includes(dia)
  const aVencer = demandas.filter(
    (d) => estaAtiva(FINALIZADORAS)(d) && d.sla.situacao === 'proximo',
  )
  return (
    <Card aria-label="Resumo do Dia" padding="md" className="flex flex-col gap-3">
      <Titulo
        apoio={
          <span
            className={cn(
              PILULA,
              'bg-lufus-turquoise-bg font-mono text-mono-sm leading-none text-lufus-turquoise-ink tabular-nums',
            )}
          >
            {HOJE.format(agora)}
          </span>
        }
      >
        Resumo do Dia
      </Titulo>
      <div className={CORPO_CENTRAL}>
        <p
          className={cn(
            CAIXA,
            'w-full px-3 py-2 font-body text-body-sm text-light-on-surface-variant',
          )}
        >
          {DIAS_SEMANA.find((d) => d.value === dia).label} ·{' '}
          {util ? (
            <>
              Expediente{' '}
              <span className="font-mono text-mono-sm">
                {`${calendario.hora_inicio}–${calendario.hora_fim}`}
              </span>
            </>
          ) : (
            'Sem expediente'
          )}
        </p>
        <Trio
          itens={[
            ['Em atendimento', comStatus(demandas, 'em-atendimento').length],
            ['Atendidas', atendidasHoje(demandas, agora).length],
            ['A vencer', aVencer.length],
          ]}
        />
      </div>
    </Card>
  )
}

/** Três números lado a lado: valor acima, rótulo abaixo. */
function Trio({ itens }) {
  return (
    <dl className="grid w-full grid-cols-3 gap-2">
      {itens.map(([rotulo, valor]) => (
        <div
          key={rotulo}
          className={cn(
            CAIXA,
            'flex flex-col-reverse items-center justify-center gap-0.5 p-2 text-center',
          )}
        >
          <dt className="font-label text-label-sm leading-tight text-light-on-surface-variant">
            {rotulo}
          </dt>
          <dd className="font-headline text-headline-sm font-bold text-light-on-surface tabular-nums">
            {valor}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function DemandasAtendidas({ demandas, variacao }) {
  const lista = atendidas(demandas)
  const sla = percentualNoPrazo(lista)
  return (
    <Card aria-label="Demandas Atendidas" padding="md" className="flex flex-col gap-3">
      <Titulo
        apoio={
          variacao != null && (
            <Badge tone={variacao < 0 ? 'neutral' : 'success'}>
              {`${variacao > 0 ? '+' : ''}${variacao}% no mês`}
            </Badge>
          )
        }
      >
        Demandas Atendidas
      </Titulo>
      <div className={CORPO_CENTRAL}>
        <div className={cn(CAIXA, 'flex w-full flex-col items-center justify-center px-3 py-2')}>
          <p className="font-body text-label-sm text-light-on-surface-variant">Total acumulado</p>
          <p className="font-headline text-headline-lg font-bold text-light-on-surface tabular-nums">
            {lista.length}
          </p>
          <p className="font-label text-label-md text-light-on-surface-variant tabular-nums">
            SLA {textoPercentual(sla)}
          </p>
        </div>
        <Trio
          itens={[
            ['No prazo', sla?.noPrazo ?? 0],
            ['Fora do prazo', sla ? sla.total - sla.noPrazo : 0],
            ['Canceladas', comStatus(demandas, 'cancelado').length],
          ]}
        />
      </div>
    </Card>
  )
}

/** Card escuro em destaque (#3B284C, cor definida na proposta). */
function EstatisticasServicos({ demandas }) {
  const servicos = atendidasPorServico(demandas).slice(0, 3)
  const tempo = tempoMedioUtil(atendidas(demandas))
  return (
    <section
      aria-label="Estatísticas dos Serviços"
      className="flex flex-col gap-3 rounded-md border border-[#eae4ee] bg-[#3b284c] p-gutter-xl text-lufus-offwhite shadow-card"
    >
      <h2 className="font-headline text-headline-xs">Estatísticas dos Serviços</h2>
      <div className={CORPO_CENTRAL}>
        <p className="font-body text-label-sm text-lufus-sand">Demandas atendidas por serviço</p>
        <ul className="flex w-full flex-col gap-2 font-body text-body-sm">
          {servicos.map((s) => (
            <ItemEscuro key={s.rotulo} icon="check_circle" rotulo={s.rotulo}>
              {`${s.valor} (${s.percentual}%)`}
            </ItemEscuro>
          ))}
          <ItemEscuro icon="schedule" rotulo="Tempo médio útil">
            {tempo == null ? SEM_DADOS : duracao(tempo)}
          </ItemEscuro>
        </ul>
      </div>
      <Link
        to="?aba=estatisticas"
        className="flex h-10 shrink-0 items-center justify-center rounded-full bg-lufus-offwhite px-[18px] font-label text-label-md font-semibold text-lufus-plum hover:bg-white focus-visible:ring-2 focus-visible:ring-lufus-turquoise focus-visible:outline-none"
      >
        Ver estatísticas completas
      </Link>
    </section>
  )
}

function ItemEscuro({ icon, rotulo, children }) {
  return (
    <li className="flex flex-col items-center justify-center text-center">
      <span className="flex max-w-full min-w-0 items-center gap-2">
        <Icon name={icon} size={16} className="shrink-0 text-lufus-turquoise" />
        <span className="truncate">{rotulo}</span>
      </span>
      <span className="font-label text-label-sm font-semibold tabular-nums">{children}</span>
    </li>
  )
}

/** Aba "Estatísticas": evolução, totais e todos os serviços atendidos. */
function Estatisticas({ demandas }) {
  const servicos = atendidasPorServico(demandas)
  const meses = evolucaoMensal(demandas, 6)
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Evolucao meses={meses} />
        <DemandasAtendidas demandas={demandas} variacao={variacaoMensal(meses)} />
      </div>
      <Card aria-label="Atendidas por serviço" padding="none" className="flex flex-col">
        <div className="p-gutter-xl">
          <Titulo>Atendidas por serviço</Titulo>
        </div>
        {servicos.length === 0 ? (
          <div className="px-gutter-xl pb-gutter-xl">
            <ListaVazia>Nenhuma demanda atendida até o momento.</ListaVazia>
          </div>
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Serviço</TH>
                <TH>Atendidas</TH>
                <TH>Participação</TH>
                <TH>SLA</TH>
              </tr>
            </THead>
            <TBody>
              {servicos.map((s) => (
                <TR key={s.rotulo}>
                  <TD>{s.rotulo}</TD>
                  <TD className="tabular-nums">{s.valor}</TD>
                  <TD className="tabular-nums">{s.percentual}%</TD>
                  <TD variant="numero">{textoPercentual(s.sla)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  )
}
