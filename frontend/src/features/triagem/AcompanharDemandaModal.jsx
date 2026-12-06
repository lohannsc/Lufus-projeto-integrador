import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { caminhoDemanda } from '@/app/paths'
import StatusBadge from '@/components/ui/StatusBadge'
import { useDemanda } from '@/services/queries'
import { textoPrazo } from '@/features/visao-geral/indicadores'
import { AguardarConsultas, LinhaResumo } from './componentes'
import { dataHora } from './regras'

/*
 * Acompanhamento de uma Demanda vinculada, a partir dos Detalhes do Ticket
 * (RN §3.4: a Triagem acompanha o andamento, os retornos e os prazos).
 * Somente consulta: classificação, destino, responsável, SLA, histórico do
 * fluxo e assentamentos, com acesso aos Detalhes da Demanda (Etapa 8).
 */

export default function AcompanharDemandaModal({ idDemanda, onClose }) {
  const demanda = useDemanda(idDemanda)
  const dados = demanda.data
  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={dados ? `${dados.codigo} — ${dados.titulo}` : 'Acompanhar demanda'}
      description={dados ? `Vinculada ao ${dados.ticket.codigo}` : undefined}
      footer={
        <Button as={Link} to={caminhoDemanda(idDemanda)} variant="secondary" icon="open_in_new">
          Abrir detalhes da demanda
        </Button>
      }
    >
      <AguardarConsultas
        queries={[demanda]}
        titulo="Não foi possível carregar a demanda"
        carregando="Carregando a demanda"
      >
        {() => <Conteudo demanda={dados} />}
      </AguardarConsultas>
    </Modal>
  )
}

function Conteudo({ demanda }) {
  const encerrada = demanda.status.codigo === 'encerrada'
  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap gap-2">
        <StatusBadge type="demanda" value={demanda.status.nome} />
        <StatusBadge type="prioridade" value={demanda.prioridade.nome} />
      </div>
      <dl className="divide-y divide-light-outline-variant">
        <LinhaResumo label="Classificação">
          {[demanda.categoria, demanda.subcategoria, demanda.tipo_servico, demanda.servico]
            .filter(Boolean)
            .map((item) => item.nome)
            .join(' › ')}
        </LinhaResumo>
        <LinhaResumo label="Destino">
          {demanda.departamento.nome} · {demanda.equipe.nome}
        </LinhaResumo>
        <LinhaResumo label="Responsável">
          {demanda.responsavel?.nome_completo ?? 'Aguardando atendente'}
        </LinhaResumo>
        <LinhaResumo label="SLA">
          {demanda.sla.prazo_horas}h úteis ·{' '}
          {encerrada
            ? `encerrada com ${demanda.sla.percentual_consumido}% do prazo`
            : textoPrazo(demanda.sla)}
        </LinhaResumo>
      </dl>
      {demanda.descricao && (
        <p className="font-body text-body-sm whitespace-pre-line text-light-on-surface">
          {demanda.descricao}
        </p>
      )}

      <Lista
        titulo="Histórico do fluxo"
        vazio="Nenhum evento registrado."
        itens={demanda.historico.map((h) => ({
          id: h.id_historico_fluxo,
          autor: h.autor?.nome_completo ?? 'Sistema',
          texto: h.descricao,
          data: h.data_hora,
        }))}
      />
      <Lista
        titulo="Assentamentos da demanda"
        vazio="Nenhum assentamento registrado."
        itens={demanda.assentamentos.map((a) => ({
          id: a.id_assentamento,
          autor: a.autor?.nome_completo,
          texto: a.conteudo,
          data: a.data_criacao,
        }))}
      />
    </div>
  )
}

function Lista({ titulo, vazio, itens }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-gutter-sm">
      <h3 className="font-title text-title-md text-light-on-surface">{titulo}</h3>
      {itens.length ? (
        <ol className="flex flex-col gap-gutter-sm">
          {itens.map((item) => (
            <li key={item.id} className="rounded bg-light-surface-container-low px-3 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {item.autor}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {dataHora(item.data)}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface">{item.texto}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">{vazio}</p>
      )}
    </section>
  )
}
