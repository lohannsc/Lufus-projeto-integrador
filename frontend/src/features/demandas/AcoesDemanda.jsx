import { useState } from 'react'
import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Modal from '@/components/ui/Modal'
import Textarea from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/toast-context'
import { caminhoValidacao } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import {
  useAssumirDemanda,
  useEnviarParaValidacao,
  useEquipes,
  useRetirarDemanda,
  useSolicitarCancelamento,
} from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'
import { ConfirmarEncaminhamento, RedistribuirModal, TransferirModal } from './EncaminhamentoModais'
import { useConfirmacaoEncaminhamento } from './useConfirmacaoEncaminhamento'
import {
  equipesConsultadas,
  podeAssumir,
  podeConcluir,
  podeRedistribuir,
  podeRetirar,
  podeSolicitarCancelamento,
  podeTransferir,
  podeValidar,
} from './regras'

/*
 * Ações de atendimento de uma Demanda (RN §4 e §5), usadas no painel da
 * Demanda selecionada nas filas e no cabeçalho dos Detalhes da Demanda.
 *
 * - Assumir (POST /demandas/:id/assumir): a API verifica disponibilidade,
 *   vínculo com a Equipe e o limite simultâneo do Atendente Técnico; o
 *   Supervisor não tem limite. A recusa aparece como mensagem de erro.
 * - Enviar para validação (POST /demandas/:id/enviar-validacao): o técnico
 *   confirma com "Confirmar envio". O envio não é a validação final: a Demanda
 *   só aparece como Validada depois da aprovação da Central.
 * - Retirar demanda (POST /demandas/:id/retirar): volta à fila da Equipe
 *   como Para retomada (código pendente-em-atendimento), preservando histórico,
 *   assentamentos e SLA.
 * - Redistribuir demanda (Supervisor do escopo): para um atendente ou Supervisor, ou
 *   para a fila de outra Equipe do escopo, no mesmo Departamento (PA-4).
 * - Transferir (Atendente Técnico responsável): para a fila de uma Equipe
 *   técnica de qualquer Departamento, exceto a Central (PA-4).
 * - Toda operação que encerra a participação do responsável passa antes pelo
 *   modal Confirmar encaminhamento (Documento Mestre §12.7).
 * - Solicitar cancelamento (POST /demandas/:id/cancelamento): desistência do
 *   solicitante após o início do atendimento; o responsável registra a
 *   justificativa e a Demanda segue para validação. Só passa a Cancelado com a
 *   aprovação da Central (Documento Mestre §7.6).
 * - Validar: leva à Validação de Demandas da Central.
 * - AcoesRapidasSupervisor: atalhos de Retirar e Redistribuir nos cards das
 *   filas, com as MESMAS regras (podeRetirar/podeRedistribuir) e os mesmos
 *   modais e confirmações do detalhe da Demanda.
 */

export default function AcoesDemanda({ demanda, size = 'sm', children }) {
  const { user } = useSession()
  const toast = useToast()
  const equipes = useEquipes()
  const assumir = useAssumirDemanda()
  const [aberto, setAberto] = useState(null)

  const idsEscopo = equipes.data
    ? equipesConsultadas(user, equipes.data).map((e) => e.id_equipe)
    : []
  const fechar = () => setAberto(null)

  function assumirDemanda() {
    assumir.mutate(demanda.id_demanda, {
      onSuccess: () => toast(`${demanda.codigo} assumida e incluída na sua fila.`),
      onError: (erro) => toast(erro.message, { tone: 'error' }),
    })
  }

  return (
    <div className="flex flex-wrap items-center gap-gutter-sm">
      {children}
      {podeAssumir(user, idsEscopo, demanda) && (
        <Button size={size} icon="person_add" loading={assumir.isPending} onClick={assumirDemanda}>
          Assumir demanda
        </Button>
      )}
      {podeRedistribuir(user, idsEscopo, demanda) && (
        <Button
          variant="secondary"
          size={size}
          icon="swap_horiz"
          onClick={() => setAberto('redistribuir')}
        >
          Redistribuir demanda
        </Button>
      )}
      {podeRetirar(user, idsEscopo, demanda) && (
        <Button variant="secondary" size={size} icon="undo" onClick={() => setAberto('retirar')}>
          Retirar demanda
        </Button>
      )}
      {podeConcluir(user, demanda) && (
        <Button size={size} icon="send" onClick={() => setAberto('concluir')}>
          Enviar para validação
        </Button>
      )}
      {podeTransferir(user, demanda) && (
        <Button
          variant="secondary"
          size={size}
          icon="move_up"
          onClick={() => setAberto('transferir')}
        >
          Transferir
        </Button>
      )}
      {podeSolicitarCancelamento(user, demanda) && (
        <Button
          variant="secondary"
          size={size}
          icon="block"
          onClick={() => setAberto('cancelamento')}
        >
          Solicitar cancelamento
        </Button>
      )}
      {podeValidar(user, demanda) && (
        <Button as={Link} to={caminhoValidacao(demanda.id_demanda)} size={size} icon="fact_check">
          Validar demanda
        </Button>
      )}
      {aberto === 'redistribuir' && <RedistribuirModal demanda={demanda} onClose={fechar} />}
      {aberto === 'transferir' && <TransferirModal demanda={demanda} onClose={fechar} />}
      {aberto === 'retirar' && <RetirarModal demanda={demanda} onClose={fechar} />}
      {aberto === 'concluir' && <ConcluirModal demanda={demanda} onClose={fechar} />}
      {aberto === 'cancelamento' && (
        <SolicitarCancelamentoModal demanda={demanda} onClose={fechar} />
      )}
    </div>
  )
}

/**
 * Atalhos do Supervisor nos cards das filas: Retirar e Redistribuir, com as
 * mesmas condições e modais das ações completas. Para os demais perfis, nada.
 */
export function AcoesRapidasSupervisor({ demanda }) {
  const { user } = useSession()
  const equipes = useEquipes()
  const [aberto, setAberto] = useState(null)
  if (user?.funcao !== 'supervisor' || !equipes.data) return null
  const idsEscopo = equipesConsultadas(user, equipes.data).map((e) => e.id_equipe)
  const retirar = podeRetirar(user, idsEscopo, demanda)
  const redistribuir = podeRedistribuir(user, idsEscopo, demanda)
  if (!retirar && !redistribuir) return null
  const fechar = () => setAberto(null)

  return (
    <div className="flex flex-wrap items-center gap-1.5 px-1 pt-1.5">
      {retirar && (
        <Button
          variant="link"
          icon="undo"
          aria-label={`Retirar demanda ${demanda.codigo}`}
          onClick={() => setAberto('retirar')}
        >
          Retirar
        </Button>
      )}
      {redistribuir && (
        <Button
          variant="link"
          icon="swap_horiz"
          aria-label={`Redistribuir demanda ${demanda.codigo}`}
          onClick={() => setAberto('redistribuir')}
        >
          Redistribuir
        </Button>
      )}
      {aberto === 'retirar' && <RetirarModal demanda={demanda} onClose={fechar} />}
      {aberto === 'redistribuir' && <RedistribuirModal demanda={demanda} onClose={fechar} />}
    </div>
  )
}

function RetirarModal({ demanda, onClose }) {
  const toast = useToast()
  const retirar = useRetirarDemanda()
  const etapa = useConfirmacaoEncaminhamento(demanda)
  const [observacao, setObservacao] = useState('')

  function executar() {
    retirar.mutate(
      { id: demanda.id_demanda, observacao: observacao.trim() || null },
      {
        onSuccess: () => {
          toast(`${demanda.codigo} devolvida à fila da equipe.`)
          onClose()
        },
      },
    )
  }

  function confirmar(event) {
    event.preventDefault()
    etapa.prosseguir(executar)
  }

  if (etapa.confirmando) {
    return (
      <ConfirmarEncaminhamento
        demanda={demanda}
        operacao="Retirar demanda"
        onVoltar={etapa.voltar}
        onConfirmar={executar}
        pending={retirar.isPending}
        error={retirar.error}
      />
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Retirar ${demanda.codigo} de ${demanda.responsavel?.nome_completo ?? 'atendente'}`}
      description="A demanda volta à fila da equipe como Para retomada. Histórico, assentamentos e prazo de SLA são preservados."
    >
      <form noValidate onSubmit={confirmar} className="flex flex-col gap-gutter-lg">
        <Field label="Observação" hint="Opcional. Fica registrada na atribuição encerrada.">
          {({ id, describedBy }) => (
            <Textarea
              id={id}
              aria-describedby={describedBy}
              value={observacao}
              onChange={(event) => setObservacao(event.target.value)}
            />
          )}
        </Field>
        <ErroOperacao error={retirar.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={retirar.isPending}>
            Voltar
          </Button>
          <Button type="submit" loading={retirar.isPending}>
            Retirar demanda
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function ConcluirModal({ demanda, onClose }) {
  const toast = useToast()
  const enviar = useEnviarParaValidacao()

  function confirmar() {
    enviar.mutate(demanda.id_demanda, {
      onSuccess: () => {
        toast(`${demanda.codigo} encaminhada para validação da Central.`)
        onClose()
      },
    })
  }

  // O envio encerra a participação do responsável (R3): o próprio modal de
  // confirmação apresenta o resumo dos serviços antes do envio à Central.
  return (
    <ConfirmarEncaminhamento
      demanda={demanda}
      titulo="Enviar para validação"
      rotuloConfirmar="Confirmar envio"
      operacao="Enviar para validação da Central de Atendimento"
      onVoltar={onClose}
      onConfirmar={confirmar}
      pending={enviar.isPending}
      error={enviar.error}
    />
  )
}

function SolicitarCancelamentoModal({ demanda, onClose }) {
  const toast = useToast()
  const solicitar = useSolicitarCancelamento()
  const etapa = useConfirmacaoEncaminhamento(demanda)
  const [justificativa, setJustificativa] = useState('')
  const [erro, setErro] = useState(null)

  function executar() {
    solicitar.mutate(
      { id: demanda.id_demanda, justificativa: justificativa.trim() },
      {
        onSuccess: () => {
          toast(`Cancelamento de ${demanda.codigo} encaminhado para validação da Central.`)
          onClose()
        },
      },
    )
  }

  function confirmar(event) {
    event.preventDefault()
    if (!justificativa.trim()) {
      setErro('Informe a justificativa do cancelamento.')
      return
    }
    etapa.prosseguir(executar)
  }

  if (etapa.confirmando) {
    return (
      <ConfirmarEncaminhamento
        demanda={demanda}
        operacao="Solicitar cancelamento"
        onVoltar={etapa.voltar}
        onConfirmar={executar}
        pending={solicitar.isPending}
        error={solicitar.error}
      />
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Solicitar cancelamento de ${demanda.codigo}`}
      description="Use quando o solicitante desistir após o início do atendimento. A demanda será encaminhada à Central de Atendimento e só passa a Cancelado após a aprovação."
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
        <ErroOperacao error={solicitar.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={solicitar.isPending}>
            Voltar
          </Button>
          <Button type="submit" loading={solicitar.isPending}>
            Encaminhar para validação
          </Button>
        </div>
      </form>
    </Modal>
  )
}
