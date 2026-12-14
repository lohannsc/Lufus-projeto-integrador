import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import { PATHS } from '@/app/paths'
import { cn } from '@/lib/cn'
import {
  useAuditoria,
  useDepartamentos,
  useEquipes,
  useReferencias,
  useUsuarios,
} from '@/services/queries'
import { dataHora } from '@/features/triagem/regras'
import { AguardarDados, ListaVazia } from './componentes'
import { contasPorFuncao, contasPorPerfil, plural } from './indicadores'

/*
 * Tela 10 — Visão Geral do Administrador (dashboard_administrador).
 * Resumo estrutural: contas, Departamentos, Equipes e perfis de acesso.
 * Sem indicadores pessoais de desempenho (RN §11).
 *
 * Layout da nova proposta visual (references/novas-propostas/
 * lufus_helpdesk_dashboard_do_administrador): faixa "Visão rápida", gráfico
 * em rosca ao lado dos atalhos e, abaixo, a tabela de contas por perfil e os
 * registros recentes da Auditoria Geral (IS-13: os últimos eventos da origem
 * canônica). Todos os números vêm da API (usuários, Departamentos,
 * Equipes e tabelas de referência); os indicadores da proposta sem fonte de
 * dados no sistema (disponibilidade, latência, backup, sessões) não foram
 * incluídos. Os atalhos levam às telas correspondentes da Administração.
 */
export default function AdministradorDashboard() {
  const usuarios = useUsuarios()
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  const referencias = useReferencias()

  return (
    <AguardarDados queries={[usuarios, departamentos, equipes, referencias]}>
      {() => (
        <Conteudo
          usuarios={usuarios.data}
          departamentos={departamentos.data}
          equipes={equipes.data}
          perfis={referencias.data.perfis_acesso}
          funcoes={referencias.data.funcoes_operacionais ?? []}
        />
      )}
    </AguardarDados>
  )
}

function Conteudo({ usuarios, departamentos, equipes, perfis, funcoes }) {
  const ativos = usuarios.filter((u) => u.ativo).length
  const naoAlocados = usuarios.filter((u) => u.funcao == null).length
  const triagemCentral = departamentos.find((d) => d.padrao)
  // Equipes técnicas: as que não pertencem à estrutura padrão da Central de Atendimento.
  const tecnicas = equipes.filter((e) => !e.padrao)
  const tecnicasAtivas = tecnicas.filter((e) => e.ativo).length
  const perfisAtivos = perfis.filter((p) => p.ativo)

  return (
    <div className="flex flex-col gap-gutter-xl">
      <section
        aria-label="Indicadores estruturais"
        className="flex flex-col gap-gutter-lg rounded-lg border border-lufus-sand bg-linear-to-r from-lufus-turquoise-bg/60 via-lufus-offwhite to-lufus-violet-bg/60 p-gutter-xl"
      >
        <div>
          <h2 className="font-title text-title-lg text-lufus-plum">Visão rápida da estrutura</h2>
          <p className="font-body text-body-sm text-lufus-muted">
            Contas, departamentos, equipes e perfis de acesso cadastrados.
          </p>
        </div>
        <div className="grid grid-cols-2 items-stretch gap-gutter-md xl:grid-cols-5">
          <Indicador
            label="Usuários cadastrados"
            value={usuarios.length}
            helper={`${plural(ativos, 'conta ativa', 'contas ativas')} · ${plural(usuarios.length - ativos, 'inativa')}`}
            tone="success"
          />
          <Indicador
            label="Departamentos"
            value={departamentos.length}
            helper={triagemCentral ? `Inclui ${triagemCentral.nome}` : undefined}
            tone="turquoise"
          />
          <Indicador
            label="Equipes técnicas"
            value={tecnicas.length}
            helper={`${plural(tecnicasAtivas, 'ativa')} · ${plural(tecnicas.length - tecnicasAtivas, 'inativa')}`}
            tone="violet"
          />
          <Indicador
            label="Perfis de acesso"
            value={perfis.length}
            helper={plural(perfisAtivos.length, 'ativo')}
            tone="amber"
          />
          <Indicador
            label="Usuários não alocados"
            value={naoAlocados}
            helper="Sem função operacional"
            tone={naoAlocados ? 'coral' : 'muted'}
          />
        </div>
      </section>

      {/* Grade 8 + 4 (proposta Stitch): conteúdo à esquerda, atalhos à direita. */}
      <div className="grid grid-cols-1 items-start gap-x-[32px] gap-y-[28px] xl:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-[28px] xl:col-span-8">
          <Bloco title="Contas por função operacional">
            <DistribuicaoFuncoes
              grupos={contasPorFuncao(funcoes, usuarios)}
              total={usuarios.length}
            />
          </Bloco>
          <Bloco
            title="Contas por perfil de acesso"
            subtitle="Separação entre perfil de permissão e alocação operacional."
            action={
              <Button as={Link} to={PATHS.administracaoPerfis} variant="secondary" size="sm">
                Gerenciar perfis
              </Button>
            }
            flush
          >
            <Table>
              <THead>
                <tr>
                  <TH>Perfil de acesso</TH>
                  <TH>Contas ativas</TH>
                  <TH>Contas inativas</TH>
                  <TH align="right">Acesso</TH>
                </tr>
              </THead>
              <TBody>
                {contasPorPerfil(perfis, usuarios).map((linha) => (
                  <TR key={linha.id}>
                    <TD className="text-body-md">{linha.nome}</TD>
                    <TD variant="mono">{linha.ativos}</TD>
                    <TD variant="mono">{linha.inativos}</TD>
                    <TD align="right">
                      <Button
                        as={Link}
                        to={PATHS.administracaoUsuarios}
                        variant="link"
                        aria-label={`Ver contas: ${linha.nome}`}
                      >
                        Ver contas
                      </Button>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </Bloco>
          <Bloco
            title="Registros recentes"
            action={
              <Button as={Link} to={PATHS.administracaoAuditoria} variant="link">
                Ver tudo
              </Button>
            }
          >
            <RegistrosRecentes />
          </Bloco>
        </div>
        <div className="flex min-w-0 flex-col gap-[28px] xl:col-span-4">
          <Bloco title="Acesso rápido">
            <nav aria-label="Acesso rápido" className="flex flex-col gap-gutter-sm">
              <Atalho
                to={PATHS.administracaoUsuarios}
                titulo="Administração de Usuários"
                detalhe={`${plural(usuarios.length, 'conta')} · ${plural(ativos, 'ativa')}`}
                tone="success"
              />
              <Atalho
                to={PATHS.administracaoDepartamentos}
                titulo="Departamentos e Central de Atendimento"
                detalhe={plural(departamentos.length, 'departamento')}
                tone="turquoise"
              />
              <Atalho
                to={PATHS.administracaoEquipes}
                titulo="Equipes e Escopos"
                detalhe={plural(tecnicas.length, 'equipe técnica', 'equipes técnicas')}
                tone="violet"
              />
              <Atalho
                to={PATHS.administracaoStatus}
                titulo="Status de Atendimento"
                detalhe="Ciclo de vida de Tickets e Demandas"
                tone="amber"
              />
              <Atalho
                to={PATHS.administracaoAuditoria}
                titulo="Auditoria e Registros"
                detalhe="Trilha de registros do sistema"
                tone="turquoise"
              />
            </nav>
          </Bloco>
        </div>
      </div>
    </div>
  )
}

const RECENTES = 5

/** Últimos eventos da Auditoria Geral (somente leitura; detalhes na Administração). */
function RegistrosRecentes() {
  const auditoria = useAuditoria()
  return (
    <AguardarDados queries={[auditoria]}>
      {() =>
        auditoria.data.eventos.length === 0 ? (
          <ListaVazia>Nenhum registro de auditoria disponível.</ListaVazia>
        ) : (
          <ul aria-label="Registros recentes de auditoria" className="flex flex-col gap-gutter-sm">
            {auditoria.data.eventos.slice(0, RECENTES).map((e) => (
              <li
                key={e.id_evento}
                className="flex flex-col gap-0.5 rounded-sm bg-light-surface-container-low px-gutter-md py-2.5"
              >
                <span className="font-body text-body-md">{e.tipo.nome}</span>
                <span className="font-body text-body-sm text-lufus-muted">
                  {e.modulo.nome} · {e.usuario?.nome_completo ?? 'Sistema (automático)'} ·{' '}
                  {dataHora(e.data_hora)}
                </span>
              </li>
            ))}
          </ul>
        )
      }
    </AguardarDados>
  )
}

/** Cores de destaque dos textos auxiliares e dos ícones (paleta da nova proposta). */
const TONS = {
  success: 'text-lufus-success',
  turquoise: 'text-lufus-turquoise-ink',
  violet: 'text-lufus-violet-ink',
  amber: 'text-lufus-amber-ink',
  coral: 'text-lufus-coral-ink',
  muted: 'text-lufus-muted',
}

const BOLHAS = {
  success: 'bg-lufus-success-bg text-lufus-success',
  turquoise: 'bg-lufus-turquoise-bg text-lufus-turquoise-ink',
  violet: 'bg-lufus-violet-bg text-lufus-violet-ink',
  amber: 'bg-lufus-amber-bg text-lufus-amber-ink',
}

/** Indicador da faixa "Visão rápida": rótulo, valor e texto auxiliar alinhado à base. */
function Indicador({ label, value, helper, tone = 'muted' }) {
  return (
    <article className="grid h-full grid-rows-[auto_auto_1fr] gap-1 rounded-md border border-lufus-sand bg-lufus-offwhite/90 p-gutter-lg">
      <span className="min-h-[2lh] font-body text-body-sm text-lufus-muted sm:min-h-0">
        {label}
      </span>
      <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
        {value}
      </span>
      {helper && (
        <span className={cn('self-end font-label text-label-sm', TONS[tone])}>{helper}</span>
      )}
    </article>
  )
}

/**
 * Card de seção da nova proposta (fundo creme claro, borda areia).
 * `flush`: conteúdo encostado nas bordas (tabelas), com o cabeçalho separado por filete.
 */
function Bloco({ title, subtitle, action, flush = false, className, children }) {
  return (
    <section
      aria-label={title}
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border border-lufus-sand bg-lufus-offwhite',
        !flush && 'gap-gutter-lg p-gutter-xl',
        className,
      )}
    >
      <header
        className={cn(
          'flex flex-wrap items-center justify-between gap-gutter-md',
          flush && 'border-b border-lufus-sand px-gutter-xl py-gutter-lg',
        )}
      >
        <div className="min-w-0">
          <h2 className="font-title text-title-lg text-lufus-plum">{title}</h2>
          {subtitle && <p className="font-body text-body-sm text-lufus-muted">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

/** Atalho em card: título, detalhe e seta, como os cards de indicador da proposta. */
function Atalho({ to, titulo, detalhe, tone, className }) {
  return (
    <Link
      to={to}
      className={cn(
        'flex h-full flex-col justify-between gap-gutter-md rounded-md border border-lufus-sand bg-lufus-offwhite p-gutter-lg transition-colors duration-state-change ease-state-change hover:bg-lufus-cream-low focus-visible:ring-2 focus-visible:ring-lufus-plum/30 focus-visible:outline-none active:scale-[0.99]',
        className,
      )}
    >
      <span className="font-title text-title-md text-lufus-plum">{titulo}</span>
      <span className="flex items-center justify-between gap-gutter-sm">
        <span className="font-body text-body-sm text-lufus-muted">{detalhe}</span>
        <span
          aria-hidden="true"
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
            BOLHAS[tone],
          )}
        >
          <Icon name="north_east" size={16} />
        </span>
      </span>
    </Link>
  )
}

/** Cores da rosca, na ordem dos grupos (funções oficiais e, por último, não alocados). */
const CORES_FUNCAO = [
  { traco: 'var(--color-lufus-turquoise)', ponto: 'bg-lufus-turquoise' },
  { traco: 'var(--color-lufus-violet)', ponto: 'bg-lufus-violet' },
  { traco: 'var(--color-lufus-amber)', ponto: 'bg-lufus-amber' },
  { traco: 'var(--color-lufus-blue)', ponto: 'bg-lufus-blue' },
  { traco: 'var(--color-lufus-coral)', ponto: 'bg-lufus-coral' },
]
const COR_NAO_ALOCADO = { traco: 'var(--color-lufus-outline)', ponto: 'bg-lufus-outline' }

const RAIO = 44
const CIRCUNFERENCIA = 2 * Math.PI * RAIO

/** Gráfico em rosca com a legenda (função, quantidade e percentual). */
function DistribuicaoFuncoes({ grupos, total }) {
  if (!total) return <ListaVazia>Nenhuma conta cadastrada.</ListaVazia>
  const percentual = (n) => Math.round((n / total) * 100)
  const arco = (n) => (n / total) * CIRCUNFERENCIA
  const fatias = grupos.map((grupo, i) => ({
    ...grupo,
    cor: grupo.id === 'nao-alocado' ? COR_NAO_ALOCADO : CORES_FUNCAO[i % CORES_FUNCAO.length],
    comprimento: arco(grupo.total),
    // Início da fatia: soma das fatias anteriores.
    inicio: arco(grupos.slice(0, i).reduce((soma, g) => soma + g.total, 0)),
  }))
  const resumo = fatias.map((f) => `${f.nome}: ${f.total}`).join('; ')

  return (
    <div className="flex flex-1 flex-wrap items-center justify-center gap-gutter-xl">
      <svg
        viewBox="0 0 120 120"
        className="h-40 w-40 shrink-0 -rotate-90"
        role="img"
        aria-label={`Contas por função operacional, ${plural(total, 'conta')}: ${resumo}`}
      >
        {fatias.map((fatia) => (
          <circle
            key={fatia.id}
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
      <ul className="flex min-w-48 flex-1 flex-col gap-gutter-sm">
        {fatias.map((fatia) => (
          <li key={fatia.id} className="flex items-center justify-between gap-gutter-sm">
            <span className="flex items-center gap-gutter-sm font-body text-body-sm text-lufus-plum">
              <span
                aria-hidden="true"
                className={cn('h-2.5 w-2.5 rounded-full', fatia.cor.ponto)}
              />
              {fatia.nome}
            </span>
            <span className="font-mono text-mono-sm text-lufus-muted tabular-nums">
              {fatia.total} · {percentual(fatia.total)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
