import { Link, useLocation } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Input from '@/components/ui/Input'
import StatusBadge from '@/components/ui/StatusBadge'
import { Tab, TabList } from '@/components/ui/Tabs'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { cn } from '@/lib/cn'
import { OPERACAO_INDISPONIVEL, veRelatorios } from './regras'

/*
 * Peças compartilhadas pelas telas do Gerenciamento (RN §10.1, §11 e §12.1).
 *
 * Navegação em níveis, conforme o Sitemap v1.1 (docs/ARQUITETURA_SITEMAP_V1_1.md).
 * A consulta operacional (Tickets, Demandas, Departamentos e Equipes) fica em
 * /consulta; aqui ficam:
 * - Estrutura e alocação: Alocação de Usuários, Departamentos e Equipes;
 * - Configurações gerenciais: SLA, Calendário Operacional, Limite de Demandas,
 *   Classificação de Demandas (4 níveis em abas) e Catálogo de Serviços;
 * - Relatórios (Gerente e Supervisor).
 */

const NIVEIS_CLASSIFICACAO = [
  { to: PATHS.gerenciamentoCategorias, label: 'Categorias', icone: 'category' },
  { to: PATHS.gerenciamentoSubcategorias, label: 'Subcategorias', icone: 'label' },
  { to: PATHS.gerenciamentoTiposServico, label: 'Tipos de Serviço', icone: 'handyman' },
  { to: PATHS.gerenciamentoServicos, label: 'Serviços', icone: 'build' },
]

const GRUPOS = [
  {
    id: 'estrutura',
    label: 'Estrutura e alocação',
    icone: 'account_tree',
    paginas: [
      { to: PATHS.gerenciamentoAlocacoes, label: 'Alocação de Usuários', icone: 'manage_accounts' },
      { to: PATHS.gerenciamentoDepartamentos, label: 'Departamentos', icone: 'apartment' },
      { to: PATHS.gerenciamentoEquipes, label: 'Equipes', icone: 'groups' },
    ],
  },
  {
    id: 'configuracoes',
    label: 'Configurações gerenciais',
    icone: 'tune',
    paginas: [
      { to: PATHS.gerenciamentoSla, label: 'Configurações de SLA', icone: 'schedule' },
      {
        to: PATHS.gerenciamentoCalendario,
        label: 'Calendário Operacional',
        icone: 'calendar_month',
      },
      { to: PATHS.gerenciamentoLimites, label: 'Limite de Demandas', icone: 'speed' },
      {
        to: PATHS.gerenciamentoCategorias,
        base: PATHS.gerenciamentoClassificacao,
        label: 'Classificação de Demandas',
        icone: 'category',
        niveis: NIVEIS_CLASSIFICACAO,
      },
      { to: PATHS.gerenciamentoCatalogo, label: 'Catálogo de Serviços', icone: 'build' },
    ],
  },
  {
    id: 'relatorios',
    label: 'Relatórios',
    icone: 'assessment',
    visivel: veRelatorios,
    paginas: [
      { to: PATHS.gerenciamentoRelatorios, label: 'Relatórios operacionais', icone: 'assessment' },
    ],
  },
]

const dentro = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`)
const ativa = (pagina, pathname) => dentro(pathname, pagina.base ?? pagina.to)

export function GerenciamentoNav() {
  const { user } = useSession()
  const { pathname } = useLocation()
  const visivel = (item) => !item.visivel || item.visivel(user)
  const grupos = GRUPOS.filter(visivel).map((g) => ({ ...g, paginas: g.paginas.filter(visivel) }))
  const atual = grupos.find((g) => g.paginas.some((p) => ativa(p, pathname))) ?? grupos[0]
  const pagina = atual.paginas.find((p) => ativa(p, pathname))

  return (
    <div className="flex flex-col gap-gutter-md">
      <TabList label="Seções do Gerenciamento">
        {grupos.map((grupo) => (
          <Tab
            key={grupo.id}
            as={Link}
            to={grupo.paginas[0].to}
            icon={grupo.icone}
            active={grupo === atual}
          >
            {grupo.label}
          </Tab>
        ))}
      </TabList>
      <TabList label={`Páginas: ${atual.label}`} size="sm">
        {atual.paginas.map((p) => (
          <Tab key={p.to} as={Link} to={p.to} size="sm" icon={p.icone} active={p === pagina}>
            {p.label}
          </Tab>
        ))}
      </TabList>
      {pagina?.niveis && (
        <TabList label="Níveis da classificação" size="sm">
          {pagina.niveis.map((n) => (
            <Tab key={n.to} as={Link} to={n.to} size="sm" icon={n.icone} active={pathname === n.to}>
              {n.label}
            </Tab>
          ))}
        </TabList>
      )}
    </div>
  )
}

/** Página do Gerenciamento: navegação seguida do conteúdo. */
export function PaginaGerenciamento({ children, className }) {
  return (
    <div className={cn('flex flex-col gap-section', className)}>
      <GerenciamentoNav />
      {children}
    </div>
  )
}

/** Consulta não autorizada para a função do usuário (RN §11 e §12.3). */
export function Restrito({ titulo, descricao }) {
  return (
    <Card padding="none">
      <EmptyState icon="lock" title={titulo} description={descricao} />
    </Card>
  )
}

/** Campo de busca das listas. */
export function Busca({ label, placeholder, value, onChange }) {
  return (
    <div className="w-full sm:w-80">
      <Input
        type="search"
        icon="search"
        size="sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
      />
    </div>
  )
}

/**
 * Ação prevista no protótipo, ainda sem operação na camada de dados:
 * aparece desabilitada, com a explicação no título e no leitor de tela.
 */
export function AcaoIndisponivel({ children, icon, size = 'md', variant = 'secondary' }) {
  return (
    <Button
      size={size}
      variant={variant}
      icon={icon}
      disabled
      title={OPERACAO_INDISPONIVEL}
      aria-description={OPERACAO_INDISPONIVEL}
    >
      {children}
    </Button>
  )
}

/** Observação destacada (regras de negócio e limitações), como no protótipo de Limite. */
export function Nota({ titulo, children, className }) {
  return (
    <p
      className={cn(
        'rounded-sm border border-light-outline-variant bg-light-surface-container-low p-gutter-md font-body text-body-sm text-light-on-surface',
        className,
      )}
    >
      {titulo && <strong className="font-semibold">{titulo} </strong>}
      {children}
    </p>
  )
}

/** Situação de cadastro: Ativo / Ativa, Inativo, e "Padrão" para estruturas protegidas. */
export function Situacao({ ativo, feminino = false, padrao = false }) {
  const valor = ativo ? (feminino ? 'Ativa' : 'Ativo') : feminino ? 'Inativa' : 'Inativo'
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <StatusBadge type="situacao" value={valor} />
      {padrao && (
        <Badge tone="primary" icon="lock">
          Padrão
        </Badge>
      )}
    </span>
  )
}

/** Cabeçalho de lista: título, contagem e ação à direita (ex.: "Nova categoria"). */
export function BarraLista({ children, acao }) {
  return (
    <div role="search" className="flex flex-wrap items-center gap-gutter-sm">
      {children}
      {acao && <div className="sm:ml-auto">{acao}</div>}
    </div>
  )
}
