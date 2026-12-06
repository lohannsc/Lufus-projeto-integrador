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
import { OPERACAO_INDISPONIVEL, fazGestao, veRelatorios } from './regras'

/*
 * Peças compartilhadas pelas telas do Gerenciamento (RN §10.1, §11 e §12.1).
 *
 * Navegação em dois níveis, com os grupos dos protótipos:
 * - Consulta operacional: Tickets, Departamentos, Equipes e Relatórios;
 * - Estrutura e alocação: Alocação de Usuários, Departamentos e Equipes (operacional);
 * - Configurações gerenciais: SLA, Limite de Demandas e o catálogo de classificação.
 */

const GRUPOS = [
  {
    id: 'consulta',
    label: 'Consulta operacional',
    paginas: [
      { to: PATHS.gerenciamentoConsultaTickets, label: 'Tickets' },
      { to: PATHS.gerenciamentoConsultaDepartamentos, label: 'Departamentos' },
      { to: PATHS.gerenciamentoConsultaEquipes, label: 'Equipes' },
      { to: PATHS.gerenciamentoRelatorios, label: 'Relatórios', visivel: veRelatorios },
    ],
  },
  {
    id: 'operacional',
    label: 'Estrutura e alocação',
    visivel: fazGestao,
    paginas: [
      { to: PATHS.gerenciamentoAlocacoes, label: 'Alocação de Usuários' },
      { to: PATHS.gerenciamentoDepartamentos, label: 'Departamentos (Operacional)' },
      { to: PATHS.gerenciamentoEquipes, label: 'Equipes (Operacional)' },
    ],
  },
  {
    id: 'configuracoes',
    label: 'Configurações gerenciais',
    paginas: [
      { to: PATHS.gerenciamentoSla, label: 'Configuração de SLA' },
      { to: PATHS.gerenciamentoLimites, label: 'Limite de Demandas' },
      { to: PATHS.gerenciamentoCategorias, label: 'Categorias' },
      { to: PATHS.gerenciamentoSubcategorias, label: 'Subcategorias' },
      { to: PATHS.gerenciamentoTiposServico, label: 'Tipos de Serviço' },
      { to: PATHS.gerenciamentoServicos, label: 'Serviços' },
    ],
  },
]

export function GerenciamentoNav() {
  const { user } = useSession()
  const { pathname } = useLocation()
  const visivel = (item) => !item.visivel || item.visivel(user)
  const grupos = GRUPOS.filter(visivel).map((g) => ({ ...g, paginas: g.paginas.filter(visivel) }))
  const atual = grupos.find((g) => g.paginas.some((p) => p.to === pathname)) ?? grupos[0]

  return (
    <div className="flex flex-col gap-gutter-md">
      <TabList label="Seções do Gerenciamento">
        {grupos.map((grupo) => (
          <Tab key={grupo.id} as={Link} to={grupo.paginas[0].to} active={grupo === atual}>
            {grupo.label}
          </Tab>
        ))}
      </TabList>
      <TabList label={`Páginas: ${atual.label}`} size="sm">
        {atual.paginas.map((pagina) => (
          <Tab key={pagina.to} as={Link} to={pagina.to} size="sm" active={pagina.to === pathname}>
            {pagina.label}
          </Tab>
        ))}
      </TabList>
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
export function AcaoIndisponivel({ children, icon, size = 'sm', variant = 'secondary' }) {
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
