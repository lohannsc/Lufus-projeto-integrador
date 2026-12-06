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
} from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'
import { equipesConsultadas, podeAssumir, podeConcluir, podeRetirar, podeValidar } from './regras'

/*
 * Ações de atendimento de uma Demanda (RN §4 e §5), usadas no painel da
 * Demanda selecionada nas filas e no cabeçalho dos Detalhes da Demanda.
 *
 * - Assumir (POST /demandas/:id/assumir): a API verifica disponibilidade,
 *   vínculo com a Equipe e o limite simultâneo do Atendente Técnico; o
 *   Supervisor não tem limite. A recusa aparece como mensagem de erro.
 * - Concluir para validação (POST /demandas/:id/enviar-validacao).
 * - Retirar do atendente (POST /demandas/:id/retirar): volta à fila da Equipe
 *   como Pendente em atendimento, preservando histórico, assentamentos e SLA.
 * - Redistribuir para um atendente específico: não há operação na camada de
 *   dados (RN §5.3 ainda não implementada); o botão fica indisponível.
 * - Validar: leva à Validação de Demandas da Central.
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

  const retirar = podeRetirar(user, idsEscopo, demanda)
  return (
    <div className="flex flex-wrap items-center gap-gutter-sm">
      {children}
      {podeAssumir(user, idsEscopo, demanda) && (
        <Button size={size} icon="person_add" loading={assumir.isPending} onClick={assumirDemanda}>
          Assumir demanda
        </Button>
      )}
      {retirar && (
        <>
          <Button
            variant="secondary"
            size={size}
            icon="swap_horiz"
            disabled
            title="A redistribuição direta para outro atendente ainda não está disponível. Retire a demanda para devolvê-la à fila da equipe."
          >
            Redistribuir
          </Button>
          <Button variant="secondary" size={size} icon="undo" onClick={() => setAberto('retirar')}>
            Retirar do atendente
          </Button>
        </>
      )}
      {podeConcluir(user, demanda) && (
        <Button size={size} icon="check" onClick={() => setAberto('concluir')}>
          Concluir para validação
        </Button>
      )}
      {podeValidar(user, demanda) && (
        <Button as={Link} to={caminhoValidacao(demanda.id_demanda)} size={size} icon="fact_check">
          Validar demanda
        </Button>
      )}
      {aberto === 'retirar' && <RetirarModal demanda={demanda} onClose={fechar} />}
      {aberto === 'concluir' && <ConcluirModal demanda={demanda} onClose={fechar} />}
    </div>
  )
}

function RetirarModal({ demanda, onClose }) {
  const toast = useToast()
  const retirar = useRetirarDemanda()
  const [observacao, setObservacao] = useState('')

  function confirmar(event) {
    event.preventDefault()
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

  return (
    <Modal
      open
      onClose={onClose}
      title={`Retirar ${demanda.codigo} de ${demanda.responsavel?.nome_completo ?? 'atendente'}`}
      description="A demanda volta à fila da equipe como Pendente em atendimento. Histórico, assentamentos e prazo de SLA são preservados."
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
            Retirar do atendente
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

  return (
    <Modal
      open
      onClose={onClose}
      title={`Concluir ${demanda.codigo}`}
      description="O atendimento será encaminhado à Central de Triagem, que valida a resolução ou devolve a demanda para revisão."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={enviar.isPending}>
            Voltar
          </Button>
          <Button onClick={confirmar} loading={enviar.isPending}>
            Concluir para validação
          </Button>
        </>
      }
    >
      <ErroOperacao error={enviar.error} />
    </Modal>
  )
}
