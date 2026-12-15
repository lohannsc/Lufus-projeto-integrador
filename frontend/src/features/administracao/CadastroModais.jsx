import { useState } from 'react'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/toast-context'
import { useMudarSituacao, useSalvarCadastro } from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'

/*
 * Modais dos cadastros da Administração (departamentos, equipes, perfis e
 * status de Demanda). As regras de proteção, nome único e dependências ficam
 * na API (mocks/domain/administracao.js); aqui só há a coleta dos dados e a
 * exibição do retorno, inclusive das recusas.
 */

const TIPOS = {
  departamentos: { nome: 'departamento', artigo: 'o', exemplo: 'Ex.: Recursos Humanos' },
  equipes: { nome: 'equipe', artigo: 'a', exemplo: 'Ex.: Suporte de Campo' },
  perfis: { nome: 'perfil', artigo: 'o', exemplo: 'Ex.: Auditor externo' },
  statusDemanda: { nome: 'status', artigo: 'o', exemplo: 'Ex.: Aguardando fornecedor' },
}

const maiuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1)

/**
 * Cria (sem `registro`) ou edita um cadastro.
 * `registro`: { id, nome, descricao?, id_departamento? }.
 * `departamentos`: opções do campo Departamento (só em equipes).
 */
export function CadastroModal({
  cadastro,
  registro,
  comDescricao = false,
  departamentos,
  description,
  onClose,
  onSalvo,
}) {
  const toast = useToast()
  const salvar = useSalvarCadastro(cadastro)
  const { nome: tipo, artigo, exemplo } = TIPOS[cadastro]
  const [dados, setDados] = useState({
    nome: registro?.nome ?? '',
    ...(comDescricao && { descricao: registro?.descricao ?? '' }),
    ...(departamentos && { id_departamento: String(registro?.id_departamento ?? '') }),
  })
  const [erros, setErros] = useState({})
  const alterar = (campo) => (event) => {
    const { value } = event.target
    setDados((atual) => ({ ...atual, [campo]: value }))
    setErros((atual) => ({ ...atual, [campo]: undefined }))
  }

  function enviar(event) {
    event.preventDefault()
    const faltando = {
      ...(!dados.nome.trim() && { nome: 'Informe o nome.' }),
      ...(departamentos &&
        !dados.id_departamento && { id_departamento: 'Selecione o departamento.' }),
    }
    setErros(faltando)
    if (Object.keys(faltando).length) return
    salvar.mutate(
      { ...dados, ...(registro && { id: registro.id }) },
      {
        onSuccess: (salvo) => {
          toast(`${maiuscula(tipo)} ${salvo.nome} ${registro ? 'atualizad' : 'criad'}${artigo}.`)
          onSalvo?.(salvo)
          onClose()
        },
      },
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={registro ? `Editar ${tipo}` : `Nov${artigo} ${tipo}`}
      description={description}
    >
      <form noValidate onSubmit={enviar} className="flex flex-col gap-gutter-lg">
        <Field label="Nome" required error={erros.nome}>
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              invalid={invalid}
              maxLength={60}
              value={dados.nome}
              onChange={alterar('nome')}
              placeholder={exemplo}
            />
          )}
        </Field>
        {comDescricao && (
          <Field label="Descrição" hint="Opcional, até 160 caracteres.">
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                aria-describedby={describedBy}
                maxLength={160}
                value={dados.descricao}
                onChange={alterar('descricao')}
              />
            )}
          </Field>
        )}
        {departamentos && (
          <Field label="Departamento" required error={erros.id_departamento}>
            {({ id, describedBy, invalid }) => (
              <Select
                id={id}
                aria-describedby={describedBy}
                invalid={invalid}
                value={dados.id_departamento}
                onChange={alterar('id_departamento')}
              >
                <option value="">Selecione o departamento</option>
                {departamentos.map((d) => (
                  <option key={d.id_departamento} value={String(d.id_departamento)}>
                    {d.nome}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <ErroOperacao error={salvar.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={salvar.isPending}>
            Cancelar
          </Button>
          <Button type="submit" loading={salvar.isPending}>
            {registro ? 'Salvar' : `Criar ${tipo}`}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** Confirma a inativação ou a reativação de um cadastro; mostra o bloqueio da API. */
export function SituacaoModal({ cadastro, registro, aviso, onClose }) {
  const toast = useToast()
  const mudar = useMudarSituacao(cadastro)
  const { nome: tipo, artigo } = TIPOS[cadastro]
  const acao = registro.ativo ? 'Inativar' : 'Reativar'

  function confirmar() {
    mudar.mutate(
      { id: registro.id, ativo: !registro.ativo },
      {
        onSuccess: () => {
          toast(
            `${maiuscula(tipo)} ${registro.nome} ${registro.ativo ? 'inativad' : 'reativad'}${artigo}.`,
          )
          onClose()
        },
      },
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={`${acao} ${tipo}`}
      description={registro.nome}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={mudar.isPending}>
            Voltar
          </Button>
          <Button
            variant={registro.ativo ? 'danger' : 'primary'}
            onClick={confirmar}
            loading={mudar.isPending}
          >
            {`${acao} ${tipo}`}
          </Button>
        </>
      }
    >
      <p className="font-body text-body-md text-light-on-surface">
        {registro.ativo
          ? `${aviso} Nada é excluído: o histórico é preservado e a reativação fica disponível.`
          : `${maiuscula(artigo)} ${tipo} volta a ficar disponível para uso.`}
      </p>
      <ErroOperacao error={mudar.error} />
    </Modal>
  )
}
