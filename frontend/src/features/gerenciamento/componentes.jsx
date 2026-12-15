import { Link, useLocation } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { FilterChip } from '@/components/ui/FilterChips'
import Input from '@/components/ui/Input'
import StatusBadge from '@/components/ui/StatusBadge'
import { Tab, TabList } from '@/components/ui/Tabs'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { MenuRapido } from '@/features/visao-geral/componentes'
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
 *   Classificação de Demandas (4 níveis em pílulas) e Catálogo de Serviços;
 * - Relatórios (Gerente e Supervisor).
 * Os grupos são a única linha de abas; as páginas do grupo ficam no Menu rápido.
 */

const NIVEIS_CLASSIFICACAO = [
  { to: PATHS.gerenciamentoCategorias, label: 'Categorias' },
  { to: PATHS.gerenciamentoSubcategorias, label: 'Subcategorias' },
  { to: PATHS.gerenciamentoTiposServico, label: 'Tipos de Serviço' },
  { to: PATHS.gerenciamentoServicos, label: 'Serviços' },
]

const GRUPOS = [
  {
    id: 'estrutura',
    label: 'Estrutura e alocação',
    icone: 'account_tree',
    paginas: [
      {
        to: PATHS.gerenciamentoAlocacoes,
        titulo: 'Alocação de Usuários',
        detalhe: 'Função, departamento e equipe',
        icon: 'manage_accounts',
        tone: 'success',
      },
      {
        to: PATHS.gerenciamentoDepartamentos,
        titulo: 'Departamentos',
        detalhe: 'Equipes e supervisores',
        icon: 'corporate_fare',
        tone: 'turquoise',
      },
      {
        to: PATHS.gerenciamentoEquipes,
        titulo: 'Equipes',
        detalhe: 'Membros e supervisores',
        icon: 'groups',
        tone: 'violet',
      },
    ],
  },
  {
    id: 'configuracoes',
    label: 'Configurações gerenciais',
    icone: 'tune',
    paginas: [
      {
        to: PATHS.gerenciamentoSla,
        titulo: 'Configurações de SLA',
        detalhe: 'Prazos por prioridade',
        icon: 'schedule',
        tone: 'amber',
      },
      {
        to: PATHS.gerenciamentoCalendario,
        titulo: 'Calendário Operacional',
        detalhe: 'Expediente do SLA',
        icon: 'calendar_month',
        tone: 'info',
      },
      {
        to: PATHS.gerenciamentoLimites,
        titulo: 'Limite de Demandas',
        detalhe: 'Simultâneas por equipe',
        icon: 'speed',
        tone: 'violet',
      },
      {
        to: PATHS.gerenciamentoCategorias,
        base: PATHS.gerenciamentoClassificacao,
        titulo: 'Classificação de Demandas',
        detalhe: 'Quatro níveis',
        icon: 'category',
        tone: 'turquoise',
        niveis: NIVEIS_CLASSIFICACAO,
      },
      {
        to: PATHS.gerenciamentoCatalogo,
        titulo: 'Catálogo de Serviços',
        detalhe: 'Serviços realizados',
        icon: 'build',
        tone: 'neutral',
      },
    ],
  },
  {
    id: 'relatorios',
    label: 'Relatórios',
    icone: 'assessment',
    visivel: veRelatorios,
    paginas: [{ to: PATHS.gerenciamentoRelatorios, titulo: 'Relatórios operacionais' }],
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
    <>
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
      <MenuRapido
        apoio="Gerenciamento"
        itens={atual.paginas.map(({ to, titulo, detalhe, icon, tone }, i) => ({
          to,
          titulo,
          detalhe,
          icon,
          tone,
          ativo: atual.paginas[i] === pagina,
        }))}
      />
      {pagina?.niveis && (
        <nav aria-label="Níveis da classificação" className="flex flex-wrap gap-gutter-sm">
          {pagina.niveis.map((n) => (
            <FilterChip key={n.to} as={Link} to={n.to} selected={pathname === n.to}>
              {n.label}
            </FilterChip>
          ))}
        </nav>
      )}
    </>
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
