import { useState } from 'react'
import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { ZonaCabecalho, ZonaCorpo, ZonaRodape } from '@/components/ui/Card'
import { CARD_TRES_ZONAS } from '@/components/ui/cardPadrao'
import EmptyState from '@/components/ui/EmptyState'
import Icon from '@/components/ui/Icon'
import StatusBadge from '@/components/ui/StatusBadge'
import { useToast } from '@/components/ui/toast-context'
import { caminhoDemanda, caminhoTicket } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useDemandas, useReencaminharDemanda } from '@/services/queries'
import { duracao, textoIdade } from '@/features/visao-geral/indicadores'
import { AguardarConsultas, PaginaTriagem } from './componentes'
import { CancelarDemandaModal, EncaminharAtendenteModal } from './ModaisDemandaCentral'
import { podeOperarTriagem } from './regras'

/*
 * Fila Vencida da Central de Triagem (revisão do Lote 1, 08/12/2026).
 *
 * A entrada é automática: o monitoramento do SLA move para cá a Demanda cujo
 * prazo expirou, com status Vencida, preservando o responsável anterior e o
 * histórico. O vencimento não cancela, não encerra e não apaga a Demanda.
 * A cobrança do responsável é feita pela Triagem fora do sistema: não há
 * notificação nem cobrança automática.
 *
 * Ações da Central: reencaminhar à fila da Equipe, encaminhar a um atendente
 * específico (regras de atribuição existentes) ou cancelar com justificativa.
 * Os detalhes e o Checklist ficam nos Detalhes da Demanda.
 */

export default function FilaVencidaPage() {
  const vencidas = useDemandas({ status: ['vencida'] })

  return (
    <PaginaTriagem>
      <AguardarConsultas
        queries={[vencidas]}
        titulo="Não foi possível carregar a fila Vencida"
        carregando="Carregando a fila Vencida"
      >
        {() =>
          vencidas.data.length ? (
            <section
              aria-label="Demandas vencidas"
              className="grid grid-cols-1 items-stretch gap-section md:grid-cols-2 xl:grid-cols-3"
            >
              {vencidas.data.map((demanda) => (
                <CardVencida key={demanda.id_demanda} demanda={demanda} />
              ))}
            </section>
          ) : (
            <Card padding="none">
              <EmptyState
                icon="task_alt"
                title="Nenhuma demanda vencida"
                description="As demandas com SLA expirado são encaminhadas automaticamente para esta fila."
              />
            </Card>
          )
        }
      </AguardarConsultas>
    </PaginaTriagem>
  )
}

function CardVencida({ demanda }) {
  const { user } = useSession()
  const toast = useToast()
  const reencaminhar = useReencaminharDemanda()
  const [aberto, setAberto] = useState(null)
  const operador = podeOperarTriagem(user)
  const fechar = () => setAberto(null)

  function reencaminharDemanda() {
    reencaminhar.mutate(demanda.id_demanda, {
      onSuccess: () =>
        toast(`${demanda.codigo} reencaminhada à fila da equipe ${demanda.equipe.nome}.`),
      onError: (erro) => toast(erro.message, { tone: 'error' }),
    })
  }

  return (
    <Card as="article" aria-label={demanda.codigo} className={CARD_TRES_ZONAS}>
      {/* Zona 1: códigos à esquerda; prioridade e status à direita. */}
      <ZonaCabecalho>
        <span className="font-mono text-mono-sm font-semibold text-light-primary">
          {demanda.codigo} ·{' '}
          <Link
            to={caminhoTicket(demanda.ticket.id_ticket)}
            className="text-light-on-surface-variant underline hover:text-light-primary"
          >
            {demanda.ticket.codigo}
          </Link>
        </span>
        <span className="flex flex-wrap justify-end gap-1.5">
          <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
          <StatusBadge type="demanda" value={demanda.status.nome} />
        </span>
      </ZonaCabecalho>
      {/* Zona 2: título, equipe, responsável anterior, idade e tempo fora do SLA. */}
      <ZonaCorpo className="flex flex-col gap-gutter-sm">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface">{demanda.titulo}</h2>
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
            Equipe: {demanda.equipe.nome} · Responsável anterior:{' '}
            {demanda.responsavel_anterior?.nome_completo ?? 'Sem responsável'}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {textoIdade('Criada', demanda.data_criacao)}
          </p>
        </div>
        {/* Tempo fora do SLA: horas úteis desde o vencimento (cálculo de SLA existente). */}
        <p className="inline-flex items-center gap-1 font-label text-label-md text-light-error">
          <Icon name="schedule" size={16} />
          Fora do SLA há{' '}
          <span className="font-mono text-mono-sm tabular-nums">
            {duracao(demanda.sla.minutos_restantes)}
          </span>
        </p>
      </ZonaCorpo>
      {/*
       * Zona 3 — mesmo padrão das ações dos Tickets Na fila (Triagem e
       * Monitoramento): alinhadas à direita, tamanho sm, operações secundárias
       * com ícone e a ação principal por último; rótulo acessível com o código.
       */}
      <ZonaRodape alinhar="fim">
        {operador && (
          <>
            <Button
              variant="secondary"
              size="sm"
              icon="undo"
              loading={reencaminhar.isPending}
              onClick={reencaminharDemanda}
              aria-label={`Reencaminhar à equipe ${demanda.codigo}`}
              className="whitespace-nowrap"
            >
              Reencaminhar à equipe
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon="person_add"
              onClick={() => setAberto('encaminhar')}
              aria-label={`Encaminhar para atendente ${demanda.codigo}`}
              className="whitespace-nowrap"
            >
              Encaminhar para atendente
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon="block"
              onClick={() => setAberto('cancelar')}
              aria-label={`Cancelar demanda ${demanda.codigo}`}
              className="whitespace-nowrap"
            >
              Cancelar demanda
            </Button>
          </>
        )}
        {/* Como "Analisar"/"Consultar": principal para a Central, secundária para consulta. */}
        <Button
          as={Link}
          to={caminhoDemanda(demanda.id_demanda)}
          variant={operador ? 'primary' : 'secondary'}
          size="sm"
          aria-label={`Ver detalhes ${demanda.codigo}`}
          className="whitespace-nowrap"
        >
          Ver detalhes
        </Button>
      </ZonaRodape>
      {aberto === 'encaminhar' && <EncaminharAtendenteModal demanda={demanda} onClose={fechar} />}
      {aberto === 'cancelar' && <CancelarDemandaModal demanda={demanda} onClose={fechar} />}
    </Card>
  )
}
