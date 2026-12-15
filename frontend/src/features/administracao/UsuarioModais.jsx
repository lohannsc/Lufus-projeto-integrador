import { useState } from 'react'
import Button from '@/components/ui/Button'
import Checkbox from '@/components/ui/Checkbox'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Modal, { ModalRodape } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/toast-context'
import {
  useCriarUsuario,
  useEditarUsuario,
  useInativarUsuario,
  useReativarUsuario,
  useReferencias,
} from '@/services/queries'
import { Nota } from '@/features/gerenciamento/componentes'
import { ErroOperacao } from '@/features/triagem/componentes'
import { proximoUsername } from '@/lib/username'

/*
 * Administração de usuários (IS-11): cadastro, edição básica, inativação e
 * reativação. As regras (identificador nomeSobrenomeNNN, e-mail único,
 * bloqueio com Demandas ativas, reativação sem função nem vínculos) ficam na
 * API (src/mocks/domain/usuarios.js); a interface só coleta os dados e exibe o
 * retorno, inclusive as recusas.
 *
 * - O cadastro pede nome completo, e-mail institucional (D-15) e um perfil de
 *   acesso, obrigatório (15/12/2026). A função operacional é independente do
 *   perfil (M-16) e fica a cargo do Gerente: a conta começa Não alocada.
 * - Edição: nome completo, e-mail e perfis de acesso (0..N, acumuláveis; P-01, M-17). O nome de usuário não muda.
 */

/** Perfis de acesso opcionais (0..N), inclusive acumulados. */
function CamposPerfis({ selecionados, alternar }) {
  const referencias = useReferencias()
  const perfis = (referencias.data?.perfis_acesso ?? []).filter((p) => p.ativo !== false)
  return (
    <fieldset className="flex flex-col gap-gutter-sm">
      <legend className="pb-1 font-label text-label-sm text-light-on-surface">
        Perfis de acesso (opcional)
      </legend>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        Selecione nenhum, um ou vários perfis. A função operacional é definida pelo Gerente, na
        Alocação.
      </p>
      <ErroOperacao error={referencias.error} />
      <div className="flex flex-col gap-1.5">
        {perfis.map((perfil) => (
          <Checkbox
            key={perfil.id_perfil_acesso}
            label={perfil.nome}
            checked={selecionados.includes(perfil.id_perfil_acesso)}
            onChange={() => alternar(perfil.id_perfil_acesso)}
          />
        ))}
      </div>
    </fieldset>
  )
}

function CamposConta({ dados, erros, alterar, children }) {
  return (
    <>
      <Field label="Nome completo" required error={erros.nome_completo}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            aria-describedby={describedBy}
            invalid={invalid}
            value={dados.nome_completo}
            onChange={(event) => alterar('nome_completo', event.target.value)}
            placeholder="Ex.: Ana Paula Ribeiro"
          />
        )}
      </Field>
      {children}
      <Field label="E-mail institucional" required error={erros.email}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            type="email"
            aria-describedby={describedBy}
            invalid={invalid}
            value={dados.email}
            onChange={(event) => alterar('email', event.target.value)}
            placeholder="nome.sobrenome@empresa.com.br"
          />
        )}
      </Field>
    </>
  )
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Validação mínima de preenchimento; as demais regras são da API. */
function useFormConta(inicial, { perfilObrigatorio = false } = {}) {
  const [dados, setDados] = useState(inicial)
  const [erros, setErros] = useState({})
  return {
    dados,
    erros,
    alternarPerfil: (id) =>
      setDados((atual) => ({
        ...atual,
        ids_perfil_acesso: atual.ids_perfil_acesso.includes(id)
          ? atual.ids_perfil_acesso.filter((p) => p !== id)
          : [...atual.ids_perfil_acesso, id],
      })),
    alterar: (campo, valor) => {
      setDados((atual) => ({ ...atual, [campo]: valor }))
      setErros((atual) => ({ ...atual, [campo]: undefined }))
    },
    validar: () => {
      const faltando = {
        nome_completo: !dados.nome_completo.trim() && 'Informe o nome completo.',
        email: !dados.email.trim()
          ? 'Informe o e-mail.'
          : !EMAIL.test(dados.email.trim()) && 'Informe um e-mail válido.',
        ids_perfil_acesso:
          perfilObrigatorio && !dados.ids_perfil_acesso.length && 'Selecione o perfil de acesso.',
      }
      const encontrados = Object.fromEntries(Object.entries(faltando).filter(([, v]) => v))
      setErros(encontrados)
      return !Object.keys(encontrados).length
    },
  }
}

function Rodape({ onClose, pending, rotulo }) {
  return (
    <ModalRodape>
      <Button variant="secondary" onClick={onClose} disabled={pending}>
        Cancelar
      </Button>
      <Button type="submit" loading={pending}>
        {rotulo}
      </Button>
    </ModalRodape>
  )
}

/** Login gerado pelo sistema, somente leitura; o número é confirmado na criação. */
function PreviaLogin({ nome, usuarios }) {
  return (
    <Field
      label="Login / Nome de usuário"
      hint="Gerado automaticamente (nomeSobrenomeNNN). A numeração é sequencial e nunca é reutilizada."
    >
      {({ id, describedBy }) => (
        <Input
          id={id}
          readOnly
          tabIndex={-1}
          aria-describedby={describedBy}
          value={proximoUsername(usuarios, nome) ?? ''}
          placeholder="Informe nome e sobrenome"
        />
      )}
    </Field>
  )
}

/** Perfil de acesso do cadastro: um, entre os perfis ativos do sistema. */
function CampoPerfil({ dados, erros, alterar }) {
  const referencias = useReferencias()
  const perfis = (referencias.data?.perfis_acesso ?? []).filter((p) => p.ativo !== false)
  return (
    <div className="flex flex-col gap-gutter-sm">
      <Field label="Perfil de Acesso" required error={erros.ids_perfil_acesso}>
        {({ id, describedBy, invalid }) => (
          <Select
            id={id}
            aria-describedby={describedBy}
            invalid={invalid}
            value={dados.ids_perfil_acesso[0] ?? ''}
            onChange={(event) =>
              alterar('ids_perfil_acesso', event.target.value ? [Number(event.target.value)] : [])
            }
          >
            <option value="">Selecione o perfil</option>
            {perfis.map((perfil) => (
              <option key={perfil.id_perfil_acesso} value={perfil.id_perfil_acesso}>
                {perfil.nome}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <ErroOperacao error={referencias.error} />
      <Nota>
        A conta começa Não alocada. A alocação operacional (função, Departamento e Equipe) é feita
        depois, pelo Gerente, em Gerenciamento.
      </Nota>
    </div>
  )
}

export function NovoUsuarioModal({ usuarios, onClose }) {
  const toast = useToast()
  const criar = useCriarUsuario()
  const form = useFormConta(
    { nome_completo: '', email: '', ids_perfil_acesso: [] },
    { perfilObrigatorio: true },
  )

  function enviar(event) {
    event.preventDefault()
    if (!form.validar()) return
    criar.mutate(form.dados, {
      onSuccess: (usuario) => {
        toast(`Conta de ${usuario.nome_completo} criada (usuário ${usuario.username}).`)
        onClose()
      },
    })
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="conta"
      title="Novo usuário"
      description="Cadastre a conta e o perfil de acesso ao sistema."
    >
      <form noValidate onSubmit={enviar} className="flex flex-col gap-gutter-lg">
        <CamposConta {...form}>
          <PreviaLogin nome={form.dados.nome_completo} usuarios={usuarios} />
        </CamposConta>
        <CampoPerfil {...form} />
        <ErroOperacao error={criar.error} />
        <Rodape onClose={onClose} pending={criar.isPending} rotulo="Cadastrar usuário" />
      </form>
    </Modal>
  )
}

export function EditarUsuarioModal({ usuario, onClose }) {
  const toast = useToast()
  const editar = useEditarUsuario()
  const form = useFormConta({
    nome_completo: usuario.nome_completo,
    email: usuario.email,
    ids_perfil_acesso: usuario.perfis.map((p) => p.id_perfil_acesso),
  })

  function enviar(event) {
    event.preventDefault()
    if (!form.validar()) return
    editar.mutate(
      { id: usuario.id_usuario, ...form.dados },
      {
        onSuccess: () => {
          toast('Dados cadastrais atualizados.')
          onClose()
        },
      },
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="conta"
      title="Editar dados cadastrais"
      description={`Usuário ${usuario.username}: o nome de usuário não é alterado.`}
    >
      <form noValidate onSubmit={enviar} className="flex flex-col gap-gutter-lg">
        <CamposConta {...form} />
        <CamposPerfis selecionados={form.dados.ids_perfil_acesso} alternar={form.alternarPerfil} />
        <ErroOperacao error={editar.error} />
        <Rodape onClose={onClose} pending={editar.isPending} rotulo="Salvar" />
      </form>
    </Modal>
  )
}

/** Inativar ou reativar, conforme a situação atual da conta. */
export function SituacaoContaModal({ usuario, onClose }) {
  const toast = useToast()
  const inativar = useInativarUsuario()
  const reativar = useReativarUsuario()
  const operacao = usuario.ativo ? inativar : reativar

  function confirmar() {
    operacao.mutate(usuario.id_usuario, {
      onSuccess: () => {
        toast(
          usuario.ativo
            ? `Conta de ${usuario.nome_completo} inativada.`
            : `Conta de ${usuario.nome_completo} reativada.`,
        )
        onClose()
      },
    })
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={usuario.ativo ? 'Inativar conta' : 'Reativar conta'}
      description={usuario.nome_completo}
    >
      <div className="flex flex-col gap-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface">
          {usuario.ativo
            ? 'A conta deixa de acessar a plataforma e os vínculos de Equipe e de supervisão são encerrados. Nada é excluído: históricos e registros são preservados. Contas com Demandas ativas atribuídas não podem ser inativadas.'
            : 'A conta volta sem função operacional e sem vínculos de Departamento ou Equipe; o perfil de acesso e o nome de usuário são mantidos. A alocação é feita depois, pelo Gerente.'}
        </p>
        <ErroOperacao error={operacao.error} />
        <ModalRodape>
          <Button variant="secondary" onClick={onClose} disabled={operacao.isPending}>
            Voltar
          </Button>
          <Button
            variant={usuario.ativo ? 'danger' : 'primary'}
            onClick={confirmar}
            loading={operacao.isPending}
          >
            {usuario.ativo ? 'Inativar conta' : 'Reativar conta'}
          </Button>
        </ModalRodape>
      </div>
    </Modal>
  )
}
