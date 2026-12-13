import { useState } from 'react'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/toast-context'
import { useCancelarDemanda, useEncaminharDemanda, useEquipes, useTicket } from '@/services/queries'
import { ConfirmarEncaminhamento } from '@/features/demandas/EncaminhamentoModais'
import { useConfirmacaoEncaminhamento } from '@/features/demandas/useConfirmacaoEncaminhamento'
import { ErroOperacao } from './componentes'

/*
 * Ações da Central de Atendimento sobre Demandas (revisão do Lote 1):
 * - Cancelar demanda: ação própria da Central, com justificativa, para Demanda
 *   que não será mais atendida. Diferente da solicitação de cancelamento do
 *   atendente, que passa pela validação. Histórico preservado. Se o
 *   responsável ainda tiver participação aberta, o modal Confirmar
 *   encaminhamento é exibido antes (PA-4; Documento Mestre §12.7).
 * - Aviso antes do último cancelamento (PA-4, S1; Documento Mestre §7.7):
 *   quando a Demanda é a última não finalizada do Ticket, um aviso é exibido
 *   antes da confirmação. "Não finalizada" = qualquer status que não seja
 *   Encerrada (Validada) nem Cancelado — inclusive Vencida. O aviso não bloqueia
 *   nem altera nada: Voltar retorna ao formulário; Continuar segue o fluxo
 *   normal (e o Ticket muda de status somente pela regra do domínio).
 * - Encaminhar para atendente (fila Vencida): atendentes da Equipe ou
 *   Supervisor, com as regras de atribuição existentes (limite validado pela API).
 */

const FINALIZADAS = ['encerrada', 'cancelado']

/**
 * Consequência do cancelamento quando a Demanda é a última não finalizada do
 * Ticket, ou null quando ainda restam outras não finalizadas (ou o Ticket não
 * foi carregado). Com as demais todas canceladas (ou sem outras), o Ticket
 * passa automaticamente a Cancelado (Situação B); havendo alguma validada, ele
 * permanece Em andamento, pronto para o encerramento pela Triagem.
 */
function avisoUltimoCancelamento(demanda, ticket) {
  if (!ticket?.demandas) return null
  const outras = ticket.demandas.filter((d) => d.id_demanda !== demanda.id_demanda)
  if (outras.some((d) => !FINALIZADAS.includes(d.status.codigo))) return null
  return outras.some((d) => d.status.codigo === 'encerrada') ? 'encerramento' : 'cancelamento'
}

export function CancelarDemandaModal({ demanda, onClose }) {
  const toast = useToast()
  const cancelar = useCancelarDemanda()
  const etapa = useConfirmacaoEncaminhamento(demanda)
  const ticket = useTicket(demanda.ticket?.id_ticket ?? demanda.id_ticket)
  const [justificativa, setJustificativa] = useState('')
  const [erro, setErro] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [verificando, setVerificando] = useState(false)

  function executar() {
    cancelar.mutate(
      { id: demanda.id_demanda, justificativa: justificativa.trim() },
      {
        onSuccess: () => {
          toast(`${demanda.codigo} cancelada pela Central.`)
          onClose()
        },
      },
    )
  }

  async function confirmar(event) {
    event.preventDefault()
    if (!justificativa.trim()) {
      setErro('Informe a justificativa do cancelamento.')
      return
    }
    // As demandas do Ticket decidem o aviso; se ainda não carregaram, busca antes.
    let dados = ticket.data
    if (!dados) {
      setVerificando(true)
      dados = (await ticket.refetch()).data
      setVerificando(false)
      if (!dados) {
        setErro('Não foi possível verificar as demandas do Ticket. Tente novamente.')
        return
      }
    }
    const consequencia = avisoUltimoCancelamento(demanda, dados)
    if (consequencia) {
      setAviso(consequencia)
      return
    }
    etapa.prosseguir(executar)
  }

  function continuarAposAviso() {
    setAviso(null)
    etapa.prosseguir(executar)
  }

  if (etapa.confirmando) {
    return (
      <ConfirmarEncaminhamento
        demanda={demanda}
        operacao="Cancelar demanda pela Central"
        onVoltar={etapa.voltar}
        onConfirmar={executar}
        pending={cancelar.isPending}
        error={cancelar.error}
      />
    )
  }

  if (aviso) {
    return (
      <Modal
        open
        onClose={onClose}
        size="sm"
        title="Última demanda não finalizada"
        description={`Cancelar ${demanda.codigo}`}
      >
        <div className="flex flex-col gap-gutter-lg">
          <p role="alert" className="font-body text-body-md text-light-on-surface">
            {aviso === 'cancelamento'
              ? 'Esta é a última Demanda não finalizada deste Ticket. Ao cancelá-la, o Ticket passará automaticamente para Cancelado. Deseja continuar?'
              : 'Esta é a última Demanda não finalizada deste Ticket. Ao cancelá-la, todas as Demandas estarão finalizadas e o Ticket ficará pronto para o encerramento pela Triagem. Deseja continuar?'}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setAviso(null)}>
              Voltar
            </Button>
            <Button onClick={continuarAposAviso}>Continuar com o cancelamento</Button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Cancelar ${demanda.codigo}`}
      description="Use quando a demanda não será mais atendida. Ela passa a Cancelado; histórico, assentamentos e checklist são preservados."
    >
      <form noValidate onSubmit={confirmar} className="flex flex-col gap-gutter-lg">
        <Field label="Justificativa" required error={erro}>
          {({ id, describedBy, invalid }) => (
            <Textarea
              id={id}
              aria-describedby={describedBy}
              invalid={invalid}
              value={justificativa}
              onChange={(event) => {
                setJustificativa(event.target.value)
                setErro(null)
              }}
            />
          )}
        </Field>
        <ErroOperacao error={cancelar.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={cancelar.isPending}>
            Voltar
          </Button>
          <Button type="submit" loading={cancelar.isPending || verificando}>
            Cancelar demanda
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** Atendentes da Equipe e Supervisores, sem repetição. */
function candidatosDa(equipe) {
  if (!equipe) return []
  const vistos = new Map()
  for (const pessoa of [...equipe.membros, ...equipe.supervisores]) {
    if (!vistos.has(pessoa.id_usuario)) vistos.set(pessoa.id_usuario, pessoa)
  }
  return [...vistos.values()].sort((a, b) => a.nome_completo.localeCompare(b.nome_completo))
}

export function EncaminharAtendenteModal({ demanda, onClose }) {
  const toast = useToast()
  const equipes = useEquipes()
  const encaminhar = useEncaminharDemanda()
  const [idUsuario, setIdUsuario] = useState('')
  const [erro, setErro] = useState(null)
  const equipe = equipes.data?.find((e) => e.id_equipe === demanda.equipe.id_equipe)
  const candidatos = candidatosDa(equipe)

  function confirmar(event) {
    event.preventDefault()
    if (!idUsuario) {
      setErro('Selecione o atendente.')
      return
    }
    encaminhar.mutate(
      { id: demanda.id_demanda, idUsuario: Number(idUsuario) },
      {
        onSuccess: (resultado) => {
          toast(`${demanda.codigo} encaminhada para ${resultado.responsavel.nome_completo}.`)
          onClose()
        },
      },
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Encaminhar ${demanda.codigo} para atendente`}
      description={`Atendentes e supervisores da equipe ${demanda.equipe.nome}. O limite de demandas simultâneas é respeitado.`}
    >
      <form noValidate onSubmit={confirmar} className="flex flex-col gap-gutter-lg">
        <Field label="Atendente" required error={erro}>
          {({ id, describedBy, invalid }) => (
            <Select
              id={id}
              aria-describedby={describedBy}
              invalid={invalid}
              value={idUsuario}
              placeholder={equipes.isPending ? 'Carregando...' : 'Selecione'}
              onChange={(event) => {
                setIdUsuario(event.target.value)
                setErro(null)
              }}
              options={candidatos.map((p) => ({
                value: String(p.id_usuario),
                label:
                  p.id_usuario === demanda.responsavel_anterior?.id_usuario
                    ? `${p.nome_completo} (responsável anterior)`
                    : p.nome_completo,
              }))}
            />
          )}
        </Field>
        <ErroOperacao error={encaminhar.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={encaminhar.isPending}>
            Voltar
          </Button>
          <Button type="submit" loading={encaminhar.isPending}>
            Encaminhar
          </Button>
        </div>
      </form>
    </Modal>
  )
}
