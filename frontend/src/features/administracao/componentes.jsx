import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import CabecalhoDetalhes from '@/components/layout/CabecalhoDetalhes'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { Tab, TabList } from '@/components/ui/Tabs'
import { PATHS } from '@/app/paths'
import { useAuditoria } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { cn } from '@/lib/cn'
import EventoModal from './EventoModal'
import { FRENTES } from './regras'

/*
 * Peças compartilhadas pelas telas da Administração (RN §10.2 e §12.1).
 * A área é exclusiva do perfil Administrador: o bloqueio dos demais perfis é
 * feito pelo guard da rota (RequireArea "administracao"), já existente.
 */

/** Navegação em dois níveis: início e as duas frentes; depois, as páginas da frente. */
export function AdministracaoNav() {
  const { pathname } = useLocation()
  const ativa = ({ to }) => pathname === to || pathname.startsWith(`${to}/`)
  const frente = FRENTES.find((f) => f.paginas.some(ativa))
  return (
    <div className="flex flex-col gap-gutter-md">
      <TabList label="Seções da Administração">
        <Tab as={Link} to={PATHS.administracao} icon="home" active={!frente}>
          Início
        </Tab>
        {FRENTES.map((f) => (
          <Tab key={f.id} as={Link} to={f.paginas[0].to} icon={f.icone} active={f === frente}>
            {f.label}
          </Tab>
        ))}
      </TabList>
      {frente && (
        <TabList label={`Páginas: ${frente.label}`} size="sm">
          {frente.paginas.map((p) => (
            <Tab key={p.to} as={Link} to={p.to} size="sm" icon={p.icone} active={ativa(p)}>
              {p.label}
            </Tab>
          ))}
        </TabList>
      )}
    </div>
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

/** Faixa de título das listas, com a ação principal à direita. */
export function CabecalhoLista({ titulo, apoio, acao }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant bg-light-surface-container-low px-gutter-xl py-gutter-md">
      <div className="min-w-0">
        <h2 className="font-title text-title-lg text-light-on-surface">{titulo}</h2>
        {apoio && <p className="font-body text-body-sm text-light-on-surface-variant">{apoio}</p>}
      </div>
      {acao}
    </header>
  )
}

const ULTIMOS = 10

/**
 * Histórico de alterações de um registro: eventos da Auditoria Geral em que
 * ele é a entidade afetada (`tipo` e `id`). Somente leitura.
 */
export function HistoricoRegistro({ tipo, id, titulo = 'Histórico de alterações' }) {
  const auditoria = useAuditoria()
  const [aberto, setAberto] = useState(null)
  return (
    <Card as="section" aria-label={titulo} className="flex flex-col gap-gutter-md">
      <CardHeader
        icon="history"
        title={titulo}
        action={
          <Button as={Link} to={PATHS.administracaoAuditoria} variant="link" size="sm">
            Abrir Auditoria
          </Button>
        }
      />
      <AguardarConsultas
        queries={[auditoria]}
        titulo="Não foi possível carregar o histórico"
        carregando="Carregando o histórico"
      >
        {() => {
          const eventos = auditoria.data.eventos.filter(
            (e) => e.entidade?.tipo === tipo && e.entidade.id === id,
          )
          if (!eventos.length) {
            return (
              <EmptyState
                icon="history"
                title="Nenhuma alteração registrada"
                description="As próximas alterações deste cadastro aparecerão aqui."
              />
            )
          }
          return (
            <>
              <ul className="flex flex-col divide-y divide-light-outline-variant">
                {eventos.slice(0, ULTIMOS).map((e) => (
                  <li
                    key={e.id_evento}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <span className="min-w-0">
                      <span className="block font-label text-label-md font-semibold text-light-on-surface">
                        {e.tipo.nome}
                      </span>
                      <span className="block font-body text-body-sm text-light-on-surface-variant">
                        Por {e.usuario?.nome_completo ?? 'Sistema (automático)'} ·{' '}
                        <span className="font-mono text-mono-sm">{dataHora(e.data_hora)}</span>
                      </span>
                    </span>
                    <Button
                      variant="link"
                      size="sm"
                      aria-label={`Ver detalhes do evento ${e.id_evento}`}
                      onClick={() => setAberto(e)}
                    >
                      Ver detalhes
                    </Button>
                  </li>
                ))}
              </ul>
              {eventos.length > ULTIMOS && (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Mostrando os {ULTIMOS} mais recentes de {eventos.length}. Os demais estão na
                  Auditoria.
                </p>
              )}
            </>
          )
        }}
      </AguardarConsultas>
      {aberto && <EventoModal evento={aberto} onClose={() => setAberto(null)} />}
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
