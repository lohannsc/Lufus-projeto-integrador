import { Link, useLocation } from 'react-router'
import CabecalhoDetalhes from '@/components/layout/CabecalhoDetalhes'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { Tab, TabList } from '@/components/ui/Tabs'
import { PATHS } from '@/app/paths'
import { cn } from '@/lib/cn'

/*
 * Peças compartilhadas pelas telas da Administração (RN §10.2 e §12.1).
 * A área é exclusiva do perfil Administrador: o bloqueio dos demais perfis é
 * feito pelo guard da rota (RequireArea "administracao"), já existente.
 */

const SECOES = [
  { to: PATHS.administracaoUsuarios, label: 'Usuários' },
  { to: PATHS.administracaoDepartamentos, label: 'Departamentos' },
  { to: PATHS.administracaoEquipes, label: 'Equipes' },
  { to: PATHS.administracaoPerfis, label: 'Perfis de Acesso' },
  { to: PATHS.administracaoStatus, label: 'Status' },
  { to: PATHS.administracaoAuditoria, label: 'Auditoria' },
]

export function AdministracaoNav() {
  const { pathname } = useLocation()
  return (
    <TabList label="Seções da Administração">
      {SECOES.map((secao) => (
        <Tab
          key={secao.to}
          as={Link}
          to={secao.to}
          active={pathname === secao.to || pathname.startsWith(`${secao.to}/`)}
        >
          {secao.label}
        </Tab>
      ))}
    </TabList>
  )
}

/** Página de lista da Administração: navegação seguida do conteúdo. */
export function PaginaAdministracao({ children, className }) {
  return (
    <div className={cn('flex flex-col gap-section', className)}>
      <AdministracaoNav />
      {children}
    </div>
  )
}

/**
 * Cabeçalho das páginas de detalhe da Administração, no padrão de três níveis
 * (CabecalhoDetalhes). As etiquetas (`children`: situação, padrão, protegido)
 * ficam antes do título no nível 1; não há chevron, porque usuários,
 * departamentos e equipes não têm protocolo nos dados.
 * `acoes`, `metadados` e `descricao`: ver CabecalhoDetalhes.
 */
export function CabecalhoDetalhe({ voltar, atual, titulo, children, acoes, metadados, descricao }) {
  return (
    <CabecalhoDetalhes
      voltar={voltar}
      atual={atual}
      titulo={titulo}
      etiqueta={children ? <span className="flex flex-wrap gap-1.5">{children}</span> : null}
      acoes={acoes}
      metadados={metadados}
      descricao={descricao}
    />
  )
}

/** Informação sem fonte de dados na camada atual (histórico, auditoria, permissões). */
export function SemFonteDeDados({ titulo, icon = 'info', descricao, label, className }) {
  return (
    <Card as="section" aria-label={label ?? titulo} className={cn('flex flex-col', className)}>
      <CardHeader icon={icon} title={titulo} />
      <EmptyState icon="cloud_off" title="Informação não disponível" description={descricao} />
    </Card>
  )
}

/** Lista de pares rótulo/valor dos cards de resumo. */
export function Resumo({ itens }) {
  return (
    <dl className="flex flex-col divide-y divide-light-outline-variant font-body text-body-sm">
      {itens.map(([rotulo, valor]) => (
        <div key={rotulo} className="flex items-start justify-between gap-gutter-md py-2.5">
          <dt className="text-light-on-surface-variant">{rotulo}</dt>
          <dd className="text-right font-semibold text-light-on-surface">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Item de lista com ação à direita (membros, equipes e usuários vinculados). */
export function ItemVinculo({ children, acao }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-light-surface-container-low px-gutter-md py-2.5 font-label text-label-md text-light-on-surface">
      <span>{children}</span>
      {acao}
    </li>
  )
}
