import { useId } from 'react'
import { Link } from 'react-router'
import { FaixaDescricao } from '@/components/layout/CabecalhoDetalhes'
import Button from '@/components/ui/Button'
import EtiquetaProtocolo from '@/components/ui/EtiquetaProtocolo'
import Modal from '@/components/ui/Modal'
import StatusBadge from '@/components/ui/StatusBadge'
import { caminhoDemanda } from '@/app/paths'
import { useDemanda, useReferencias } from '@/services/queries'
import AcoesDemanda from './AcoesDemanda'
import ChecklistDemanda from './ChecklistDemanda'
import { AbasHistorico, ListaAssentamentos } from './RegistrosDemanda'
import { MetadadosDemanda } from './componentes'

/*
 * Modal de Detalhes da Demanda: aberto com duplo clique nos cards das filas.
 * Reúne o que a página de detalhes mostra (metadados, descrição, Serviços
 * realizados, assentamentos e histórico) e as mesmas ações contextuais, com as
 * mesmas regras. A consulta do detalhe mantém o modal atualizado depois de cada
 * operação, mesmo que a Demanda saia da fila.
 */
export default function DetalhesDemandaModal({ demanda: daFila, onClose }) {
  const statusId = useId()
  const detalhe = useDemanda(daFila.id_demanda)
  const referencias = useReferencias()
  const registros = detalhe.data
  const demanda = registros ?? daFila

  return (
    <Modal
      open
      onClose={onClose}
      size="detalhe"
      title={
        <span className="flex flex-wrap items-center gap-x-[14px] gap-y-2">
          <EtiquetaProtocolo
            tipo="demanda"
            protocolo={demanda.codigo}
            status={demanda.status.nome}
            descricaoId={statusId}
          />
          <span id={statusId} className="inline-flex">
            <StatusBadge type="demanda" value={demanda.status.nome} />
          </span>
          <span className="w-full min-w-0 break-words">{demanda.titulo}</span>
        </span>
      }
      footer={
        <AcoesDemanda demanda={demanda}>
          <Button
            as={Link}
            to={caminhoDemanda(demanda.id_demanda)}
            variant="secondary"
            icon="open_in_new"
          >
            Abrir demanda
          </Button>
        </AcoesDemanda>
      }
    >
      <div className="flex flex-col">
        <MetadadosDemanda demanda={demanda} />
        <FaixaDescricao
          rotulo="Descrição"
          titulo="Descrição"
          conteudo={demanda.descricao ?? 'Sem descrição registrada.'}
        />
      </div>
      {registros ? (
        <>
          <ChecklistDemanda demanda={registros} />
          <section aria-label="Assentamentos da demanda" className="flex flex-col gap-gutter-sm">
            <h3 className="border-b border-[#eae4ee] pb-3 font-title text-title-lg text-light-on-surface">
              Assentamentos recentes
            </h3>
            <div className="max-h-60 overflow-y-auto pr-1">
              <ListaAssentamentos assentamentos={registros.assentamentos} recentesPrimeiro />
            </div>
          </section>
          <section aria-label="Histórico da demanda" className="flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-lg text-light-on-surface">Histórico</h3>
            <div className="flex max-h-60 flex-col gap-gutter-sm overflow-y-auto pr-1">
              <AbasHistorico
                demanda={registros}
                statusDemanda={referencias.data?.status_demanda ?? []}
              />
            </div>
          </section>
        </>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          {detalhe.isError
            ? 'Não foi possível carregar os registros da demanda.'
            : 'Carregando os registros da demanda...'}
        </p>
      )}
    </Modal>
  )
}
