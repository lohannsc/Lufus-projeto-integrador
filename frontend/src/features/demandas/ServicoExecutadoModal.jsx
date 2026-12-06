import { useState } from 'react'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/toast-context'
import { useCatalogo, useServicoExecutado } from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'

/*
 * Registro de serviço executado na Demanda (POST /demandas/:id/servicos-executados):
 * descrição obrigatória e, opcionalmente, um Serviço do catálogo do mesmo
 * Tipo de Serviço da Demanda. Autor e data são definidos pela API.
 */

export default function ServicoExecutadoModal({ demanda, onClose }) {
  const toast = useToast()
  const catalogo = useCatalogo()
  const registrar = useServicoExecutado()
  const [idServico, setIdServico] = useState('')
  const [descricao, setDescricao] = useState('')
  const [erro, setErro] = useState(null)

  const servicos =
    catalogo.data?.servicos.filter(
      (s) => s.id_tipo_servico === demanda.tipo_servico.id_tipo_servico,
    ) ?? []

  function enviar(event) {
    event.preventDefault()
    if (!descricao.trim()) {
      setErro('Descreva o serviço executado.')
      return
    }
    setErro(null)
    registrar.mutate(
      {
        id: demanda.id_demanda,
        descricao: descricao.trim(),
        id_servico: idServico === '' ? null : Number(idServico),
      },
      {
        onSuccess: () => {
          toast('Serviço executado registrado.')
          onClose()
        },
      },
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Adicionar serviço executado"
      description={`Registro técnico da atividade concluída na ${demanda.codigo}.`}
    >
      <form noValidate onSubmit={enviar} className="flex flex-col gap-gutter-lg">
        <Field label="Serviço do catálogo" hint={`Tipo de serviço: ${demanda.tipo_servico.nome}`}>
          {({ id, describedBy }) => (
            <Select
              id={id}
              aria-describedby={describedBy}
              value={idServico}
              onChange={(event) => setIdServico(event.target.value)}
              disabled={!servicos.length}
            >
              <option value="">
                {servicos.length ? 'Não especificado' : 'Nenhum serviço cadastrado'}
              </option>
              {servicos.map((s) => (
                <option key={s.id_servico} value={String(s.id_servico)}>
                  {s.nome}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Descrição do serviço" required error={erro}>
          {({ id, describedBy, invalid }) => (
            <Textarea
              id={id}
              aria-describedby={describedBy}
              invalid={invalid}
              value={descricao}
              onChange={(event) => setDescricao(event.target.value)}
            />
          )}
        </Field>
        <ErroOperacao error={registrar.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={registrar.isPending}>
            Cancelar
          </Button>
          <Button type="submit" loading={registrar.isPending}>
            Registrar serviço
          </Button>
        </div>
      </form>
    </Modal>
  )
}
