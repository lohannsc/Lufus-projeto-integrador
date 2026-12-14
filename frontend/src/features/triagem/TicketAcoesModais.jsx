import { useState } from 'react'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Modal from '@/components/ui/Modal'
import Textarea from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/toast-context'
import { useCancelarTicket, useEncerrarTicket } from '@/services/queries'
import { ErroOperacao } from './componentes'

/*
 * Encerramento e cancelamento do Ticket (RN §3.4 e §3.6). Não há protótipo
 * desses diálogos: os botões estão no cabeçalho dos Detalhes do Ticket.
 *
 * - Encerrar (PA-1.5/PA-3.7): com Demandas, todas validadas ou canceladas
 *   (inclusive todas canceladas; regra da API, mocks/domain/tickets.js); sem
 *   Demandas, o motivo é obrigatório. A comunicação final ao solicitante é
 *   registrada no Ticket; o envio do e-mail não faz parte do frontend.
 * - Cancelar (PA-3.8): só enquanto nenhuma Demanda foi encaminhada e com
 *   justificativa; as Demandas ainda não encaminhadas são canceladas junto.
 * Central de Atendimento e Gerente. Os dois são definitivos: o Ticket não é
 * reaberto.
 */

export function EncerrarTicketModal({ ticket, open, onClose }) {
  const toast = useToast()
  const encerrar = useEncerrarTicket()
  const semDemandas = ticket.total_demandas === 0
  const [motivo, setMotivo] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState(null)

  function confirmar(event) {
    event.preventDefault()
    if (semDemandas && !motivo.trim()) {
      setErro('Informe o motivo do encerramento de um ticket sem demandas.')
      return
    }
    setErro(null)
    encerrar.mutate(
      {
        id: ticket.id_ticket,
        justificativa: motivo.trim() || null,
        mensagem_final: mensagem.trim() || null,
      },
      {
        onSuccess: () => {
          toast(`${ticket.codigo} encerrado.`)
          onClose()
        },
      },
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={`Encerrar ${ticket.codigo}`}
      description={
        semDemandas
          ? 'O ticket não possui demandas. Registre o motivo do encerramento.'
          : 'Todas as demandas vinculadas foram validadas ou canceladas.'
      }
    >
      <form noValidate onSubmit={confirmar} className="flex flex-col gap-gutter-lg">
        <Field
          label={semDemandas ? 'Motivo do encerramento' : 'Observação do encerramento'}
          required={semDemandas}
          error={erro}
        >
          {({ id, describedBy, invalid }) => (
            <Textarea
              id={id}
              aria-describedby={describedBy}
              invalid={invalid}
              value={motivo}
              onChange={(event) => setMotivo(event.target.value)}
            />
          )}
        </Field>
        <Field
          label="Comunicação final ao solicitante"
          hint={`Fica registrada no ticket para ${ticket.email_solicitante}. O envio do e-mail não faz parte desta versão.`}
        >
          {({ id, describedBy }) => (
            <Textarea
              id={id}
              aria-describedby={describedBy}
              rows={4}
              value={mensagem}
              onChange={(event) => setMensagem(event.target.value)}
            />
          )}
        </Field>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Tickets encerrados não são reabertos.
        </p>
        <ErroOperacao error={encerrar.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={encerrar.isPending}>
            Voltar
          </Button>
          <Button type="submit" loading={encerrar.isPending}>
            Encerrar ticket
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function CancelarTicketModal({ ticket, open, onClose }) {
  const toast = useToast()
  const cancelar = useCancelarTicket()
  // PA-3.8: Demandas não encaminhadas e não finalizadas são canceladas junto.
  const emCascata = (ticket.demandas ?? []).filter(
    (d) => !['encerrada', 'cancelado'].includes(d.status.codigo),
  ).length
  const [justificativa, setJustificativa] = useState('')
  const [erro, setErro] = useState(null)

  function confirmar(event) {
    event.preventDefault()
    if (!justificativa.trim()) {
      setErro('Informe a justificativa do cancelamento.')
      return
    }
    setErro(null)
    cancelar.mutate(
      { id: ticket.id_ticket, justificativa: justificativa.trim() },
      {
        onSuccess: () => {
          toast(`${ticket.codigo} cancelado.`)
          onClose()
        },
      },
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Cancelar ${ticket.codigo}`}
      description={
        emCascata
          ? `O cancelamento é permitido enquanto nenhuma demanda tiver sido encaminhada. ${
              emCascata === 1
                ? 'A demanda ainda não encaminhada também será cancelada'
                : `As ${emCascata} demandas ainda não encaminhadas também serão canceladas`
            }, com o histórico preservado. Tickets cancelados não são reabertos.`
          : 'O cancelamento é permitido enquanto nenhuma demanda tiver sido encaminhada. Tickets cancelados não são reabertos.'
      }
    >
      <form noValidate onSubmit={confirmar} className="flex flex-col gap-gutter-lg">
        <Field
          label="Justificativa"
          required
          error={erro}
          hint="Ex.: mensagem enviada por engano ou solicitação não identificável."
        >
          {({ id, describedBy, invalid }) => (
            <Textarea
              id={id}
              aria-describedby={describedBy}
              invalid={invalid}
              value={justificativa}
              onChange={(event) => setJustificativa(event.target.value)}
            />
          )}
        </Field>
        <ErroOperacao error={cancelar.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={cancelar.isPending}>
            Voltar
          </Button>
          <Button type="submit" variant="danger" loading={cancelar.isPending}>
            Cancelar ticket
          </Button>
        </div>
      </form>
    </Modal>
  )
}
