import { useState } from 'react'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Icon from '@/components/ui/Icon'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/toast-context'
import { useSession } from '@/app/session/session-context'
import {
  useDemanda,
  useDepartamentos,
  useEnviarDemandaParaFila,
  useEquipes,
  useRedistribuirDemanda,
  useTransferirDemanda,
  useUsuarios,
} from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'
import {
  candidatosRedistribuicao,
  equipesDestinoRedistribuicao,
  equipesDestinoTransferencia,
} from './regras'
import { useConfirmacaoEncaminhamento } from './useConfirmacaoEncaminhamento'

/*
 * Encaminhamento de Demandas (PA-4; Documento Mestre §8.4 e §12.7).
 *
 * - ConfirmarEncaminhamento: modal "Confirmar encaminhamento", exibido antes de
 *   toda operação manual que encerra a participação do responsável. Mostra o
 *   resumo do registro de serviços dele (realizados e não realizados) ou o
 *   aviso de que nenhum serviço foi registrado. Voltar não finaliza nada;
 *   Confirmar executa a operação, que finaliza o registro (somente leitura,
 *   não realizados como ABANDONADO e evento Encerramento). `titulo` e
 *   `rotuloConfirmar` adaptam o mesmo modal ao envio para validação
 *   ("Enviar para validação" / "Confirmar envio").
 * - RedistribuirModal: Supervisor do escopo, para um atendente ou Supervisor
 *   da Equipe de destino (POST /demandas/:id/redistribuir) ou para a fila de
 *   outra Equipe (POST /demandas/:id/enviar-fila), sempre no mesmo Departamento.
 * - TransferirModal: Atendente Técnico responsável, para a fila de uma Equipe
 *   técnica de qualquer Departamento (POST /demandas/:id/transferir).
 */

export function ConfirmarEncaminhamento({
  demanda,
  operacao,
  onVoltar,
  onConfirmar,
  pending,
  error,
  titulo = 'Confirmar encaminhamento',
  rotuloConfirmar = 'Confirmar',
}) {
  const detalhe = useDemanda(demanda.id_demanda)
  const responsavel = demanda.responsavel?.nome_completo ?? 'responsável'
  const registro = detalhe.data?.checklists.find((r) => r.atual)
  const realizados = registro?.itens.filter((i) => i.marcado) ?? []
  const naoRealizados = registro?.itens.filter((i) => !i.marcado) ?? []

  return (
    <Modal
      open
      onClose={onVoltar}
      title={titulo}
      description={`${operacao} — ${demanda.codigo}. Ao confirmar, o registro de serviços de ${responsavel} é finalizado e passa a ser somente leitura.`}
      footer={
        <>
          <Button variant="secondary" onClick={onVoltar} disabled={pending}>
            Voltar
          </Button>
          <Button onClick={onConfirmar} loading={pending} disabled={detalhe.isPending}>
            {rotuloConfirmar}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-gutter-md">
        {detalhe.isPending ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
        ) : !registro ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Nenhum serviço foi registrado por {responsavel} nesta demanda.
          </p>
        ) : (
          <>
            <ListaResumo titulo="Serviços realizados" itens={realizados} marcado />
            <ListaResumo titulo="Serviços não realizados" itens={naoRealizados} />
            {naoRealizados.length > 0 && (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Serviços não realizados ficam registrados como abandonados.
              </p>
            )}
          </>
        )}
        <ErroOperacao error={error} />
      </div>
    </Modal>
  )
}

function ListaResumo({ titulo, itens, marcado = false }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-1.5">
      <h3 className="font-label text-label-lg text-light-on-surface">
        {titulo} ({itens.length})
      </h3>
      {itens.length > 0 && (
        <ul className="flex flex-col gap-1">
          {itens.map((item) => (
            <li
              key={item.id_item_checklist}
              className="flex items-center gap-2 font-body text-body-sm text-light-on-surface"
            >
              <Icon
                name={marcado ? 'check_box' : 'check_box_outline_blank'}
                size={18}
                className={marcado ? 'text-light-primary' : 'text-light-on-surface-variant'}
              />
              {item.servico.nome}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const FILA = 'fila'

export function RedistribuirModal({ demanda, onClose }) {
  const { user } = useSession()
  const toast = useToast()
  const equipes = useEquipes()
  const usuarios = useUsuarios({ ativo: true })
  const redistribuir = useRedistribuirDemanda()
  const enviarFila = useEnviarDemandaParaFila()
  const etapa = useConfirmacaoEncaminhamento(demanda)
  const [idEquipe, setIdEquipe] = useState(String(demanda.equipe.id_equipe))
  const [destino, setDestino] = useState('')
  const [observacao, setObservacao] = useState('')
  const [erro, setErro] = useState(null)

  const destinos = equipes.data ? equipesDestinoRedistribuicao(user, equipes.data, demanda) : []
  const equipe = destinos.find((e) => String(e.id_equipe) === idEquipe)
  const candidatos = candidatosRedistribuicao(usuarios.data ?? [], equipe, demanda)
  const outraEquipe = equipe && equipe.id_equipe !== demanda.equipe.id_equipe
  const paraFila = destino === FILA
  const operacao = paraFila ? enviarFila : redistribuir

  const opcoes = [
    ...(outraEquipe
      ? [{ value: FILA, label: `Fila da equipe ${equipe.nome} (sem atendente)` }]
      : []),
    ...candidatos.map((u) => ({
      value: String(u.id_usuario),
      label: u.funcao.codigo === 'supervisor' ? `${u.nome_completo} (Supervisor)` : u.nome_completo,
    })),
  ]

  function executar() {
    const dados = {
      id: demanda.id_demanda,
      idEquipe: Number(idEquipe),
      observacao: observacao.trim() || null,
    }
    if (paraFila) {
      enviarFila.mutate(dados, {
        onSuccess: () => {
          toast(`${demanda.codigo} enviada para a fila da equipe ${equipe.nome}.`)
          onClose()
        },
      })
      return
    }
    redistribuir.mutate(
      { ...dados, idUsuario: Number(destino) },
      {
        onSuccess: (resultado) => {
          toast(`${demanda.codigo} redistribuída para ${resultado.responsavel.nome_completo}.`)
          onClose()
        },
      },
    )
  }

  function enviar(event) {
    event.preventDefault()
    if (!destino) {
      setErro('Selecione o atendente ou a fila de destino.')
      return
    }
    etapa.prosseguir(executar)
  }

  if (etapa.confirmando) {
    return (
      <ConfirmarEncaminhamento
        demanda={demanda}
        operacao={paraFila ? `Enviar para a fila da equipe ${equipe.nome}` : 'Redistribuir'}
        onVoltar={etapa.voltar}
        onConfirmar={executar}
        pending={operacao.isPending}
        error={operacao.error}
      />
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Redistribuir ${demanda.codigo}`}
      description="Encaminhe para um atendente ou Supervisor, ou para a fila de outra equipe do seu escopo, no mesmo departamento. Histórico, assentamentos e prazo de SLA são preservados."
    >
      <form noValidate onSubmit={enviar} className="flex flex-col gap-gutter-lg">
        <Field label="Equipe de destino" required>
          {({ id, describedBy }) => (
            <Select
              id={id}
              aria-describedby={describedBy}
              value={idEquipe}
              onChange={(event) => {
                setIdEquipe(event.target.value)
                setDestino('')
                setErro(null)
              }}
              options={destinos.map((e) => ({ value: String(e.id_equipe), label: e.nome }))}
            />
          )}
        </Field>
        <Field
          label="Encaminhar para"
          required
          error={erro}
          hint="O limite de demandas simultâneas da equipe é validado para Atendentes Técnicos."
        >
          {({ id, describedBy, invalid }) => (
            <Select
              id={id}
              aria-describedby={describedBy}
              invalid={invalid}
              value={destino}
              placeholder={usuarios.isPending ? 'Carregando...' : 'Selecione'}
              onChange={(event) => {
                setDestino(event.target.value)
                setErro(null)
              }}
              options={opcoes}
            />
          )}
        </Field>
        <Field label="Observação" hint="Opcional. Fica registrada na atribuição.">
          {({ id, describedBy }) => (
            <Textarea
              id={id}
              aria-describedby={describedBy}
              value={observacao}
              onChange={(event) => setObservacao(event.target.value)}
            />
          )}
        </Field>
        <ErroOperacao error={operacao.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={operacao.isPending}>
            Voltar
          </Button>
          <Button type="submit" loading={operacao.isPending}>
            Redistribuir
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function TransferirModal({ demanda, onClose }) {
  const toast = useToast()
  const equipes = useEquipes()
  const departamentos = useDepartamentos()
  const transferir = useTransferirDemanda()
  const etapa = useConfirmacaoEncaminhamento(demanda)
  const [idEquipe, setIdEquipe] = useState('')
  const [observacao, setObservacao] = useState('')
  const [erro, setErro] = useState(null)

  const destinos =
    equipes.data && departamentos.data
      ? equipesDestinoTransferencia(equipes.data, departamentos.data, demanda)
      : []
  const equipe = destinos.find((e) => String(e.id_equipe) === idEquipe)

  function executar() {
    transferir.mutate(
      { id: demanda.id_demanda, idEquipe: Number(idEquipe), observacao: observacao.trim() || null },
      {
        onSuccess: () => {
          toast(`${demanda.codigo} transferida para a fila da equipe ${equipe.nome}.`)
          onClose()
        },
      },
    )
  }

  function enviar(event) {
    event.preventDefault()
    if (!idEquipe) {
      setErro('Selecione a equipe de destino.')
      return
    }
    etapa.prosseguir(executar)
  }

  if (etapa.confirmando) {
    return (
      <ConfirmarEncaminhamento
        demanda={demanda}
        operacao={`Transferir para a equipe ${equipe.nome}`}
        onVoltar={etapa.voltar}
        onConfirmar={executar}
        pending={transferir.isPending}
        error={transferir.error}
      />
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Transferir ${demanda.codigo}`}
      description="A demanda vai para a fila da equipe de destino, sem atendente, como Para retomada. Não é necessária aprovação do Supervisor. Histórico, assentamentos e prazo de SLA são preservados."
    >
      <form noValidate onSubmit={enviar} className="flex flex-col gap-gutter-lg">
        <Field label="Equipe de destino" required error={erro}>
          {({ id, describedBy, invalid }) => (
            <Select
              id={id}
              aria-describedby={describedBy}
              invalid={invalid}
              value={idEquipe}
              placeholder={equipes.isPending ? 'Carregando...' : 'Selecione'}
              onChange={(event) => {
                setIdEquipe(event.target.value)
                setErro(null)
              }}
              options={destinos.map((e) => ({
                value: String(e.id_equipe),
                label: `${e.nome} — ${e.departamento.nome}`,
              }))}
            />
          )}
        </Field>
        <Field label="Observação" hint="Opcional. Fica registrada na atribuição.">
          {({ id, describedBy }) => (
            <Textarea
              id={id}
              aria-describedby={describedBy}
              value={observacao}
              onChange={(event) => setObservacao(event.target.value)}
            />
          )}
        </Field>
        <ErroOperacao error={transferir.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={transferir.isPending}>
            Voltar
          </Button>
          <Button type="submit" loading={transferir.isPending}>
            Transferir
          </Button>
        </div>
      </form>
    </Modal>
  )
}
