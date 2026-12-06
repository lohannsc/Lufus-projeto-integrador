import { Link, useLocation } from 'react-router'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Spinner from '@/components/ui/Spinner'
import { Tab, TabList } from '@/components/ui/Tabs'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useDemandas, useTickets } from '@/services/queries'
import { cn } from '@/lib/cn'
import { podeOperarTriagem, ticketFinalizado } from './regras'

/*
 * Peças compartilhadas pelas telas da Triagem (RN §3, §4.3 e §12.1).
 */

/** Sub-navegação da Central: Triagem e Monitoramento, Minha Fila e Validação. */
export function TriagemNav() {
  const { user } = useSession()
  const { pathname } = useLocation()
  const operador = podeOperarTriagem(user)
  const todos = useTickets()
  const meus = useTickets({ responsavel: 'eu' })
  const validacao = useDemandas({ status: ['aguardando-validacao'] })

  const abas = [
    { to: PATHS.triagem, label: 'Triagem e Monitoramento', total: todos.data?.length },
    operador && {
      to: PATHS.triagemMinhaFila,
      label: 'Minha Fila de Tickets',
      total: meus.data?.filter((t) => !ticketFinalizado(t)).length,
    },
    { to: PATHS.triagemValidacao, label: 'Validação de Demandas', total: validacao.data?.length },
  ].filter(Boolean)

  return (
    <TabList label="Seções da Triagem">
      {abas.map((aba) => (
        <Tab key={aba.to} as={Link} to={aba.to} active={pathname === aba.to}>
          {aba.label}
          {aba.total != null && ` (${aba.total})`}
        </Tab>
      ))}
    </TabList>
  )
}

/** Página da Triagem: sub-navegação seguida do conteúdo. */
export function PaginaTriagem({ children, className }) {
  return (
    <div className={cn('flex flex-col gap-section', className)}>
      <TriagemNav />
      {children}
    </div>
  )
}

/**
 * Aguarda as consultas da tela: indicador de carregamento enquanto carregam e
 * a mensagem devolvida pela API em caso de falha.
 */
export function AguardarConsultas({ queries, titulo, carregando, children }) {
  const erro = queries.find((q) => q.isError)
  if (erro) {
    return (
      <Card padding="none">
        <EmptyState
          icon="error"
          title={titulo}
          description={erro.error?.message ?? 'Tente novamente em instantes.'}
        />
      </Card>
    )
  }
  if (queries.some((q) => q.isPending)) {
    return (
      <div className="flex justify-center p-10 text-light-primary">
        <Spinner size={28} label={carregando} />
      </div>
    )
  }
  return children()
}

/** Mensagem de erro de uma operação, dentro de modais e formulários. */
export function ErroOperacao({ error, className }) {
  if (!error) return null
  return (
    <p
      role="alert"
      className={cn(
        'rounded bg-light-error-container/60 px-3.5 py-2 font-body text-body-sm text-light-on-error-container',
        className,
      )}
    >
      {error.message ?? 'Não foi possível concluir a operação.'}
    </p>
  )
}

/** Linha rótulo/valor dos cards de resumo. */
export function LinhaResumo({ label, children, mono = false }) {
  return (
    <div className="flex items-center justify-between gap-gutter-md py-2.5">
      <dt className="font-body text-body-sm text-light-on-surface-variant">{label}</dt>
      <dd
        className={cn(
          'text-right',
          mono
            ? 'font-mono text-mono-sm text-light-primary'
            : 'font-label text-label-md text-light-on-surface',
        )}
      >
        {children}
      </dd>
    </div>
  )
}
