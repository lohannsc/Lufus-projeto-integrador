import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router'
import { useSession } from '@/app/session/session-context'
import { auth } from '@/services/auth'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Field from '@/components/ui/Field'
import Icon from '@/components/ui/Icon'
import PasswordInput from '@/components/ui/PasswordInput'
import { PATHS } from '@/app/paths'
import { RequirementsList } from '@/features/auth/PasswordRequirements'
import { retornoAlterarSenha } from './retornoAlterarSenha'

// Painel "Política de senhas" do protótipo (texto informativo).
const POLITICA = [
  'Mínimo de 8 caracteres e máximo de 128.',
  'Recomendação: combine letras, números e símbolos.',
  'Após a alteração, todas as sessões são revogadas.',
]

const CAMPOS = [
  {
    name: 'senha_atual',
    label: 'Senha atual',
    autoComplete: 'current-password',
    toggleLabel: 'Mostrar ou ocultar senha atual',
  },
  {
    name: 'nova_senha',
    label: 'Nova senha',
    autoComplete: 'new-password',
    toggleLabel: 'Mostrar ou ocultar nova senha',
  },
  {
    name: 'confirmacao',
    label: 'Confirmar nova senha',
    autoComplete: 'new-password',
    toggleLabel: 'Mostrar ou ocultar confirmação de senha',
  },
]

/**
 * Tela 9 — Alteração de senha (pasta conta_altera_o_de_senha; RN §8.4).
 * Acessada a partir de Meu Perfil ou de Configurações: senha atual, nova
 * senha e confirmação. Cancelar volta à página de origem.
 * Em sessão real, `submit` valida os campos, altera a senha pela API de
 * autenticação, encerra a sessão e volta ao login. Na demonstração, informa
 * que a alteração só está disponível em sessão real.
 */
export default function AlterarSenhaPage() {
  const retorno = retornoAlterarSenha(useLocation())
  const { token, real, signOut } = useSession()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const { senha_atual, nova_senha, confirmacao } = Object.fromEntries(
      new FormData(event.currentTarget),
    )
    if (!real) return setError('Alteração de senha disponível apenas em sessão real.')
    if (!senha_atual || nova_senha.length < 8 || nova_senha !== confirmacao)
      return setError('Confira a senha atual, mínimo de 8 caracteres e confirmação.')
    setBusy(true)
    setError('')
    try {
      await auth.changePassword(token, { senha_atual, nova_senha })
      await signOut()
      navigate(PATHS.login, { replace: true, state: { passwordChanged: true } })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
      <Card className="flex flex-col gap-6 xl:col-span-7">
        <div className="flex items-center gap-3.5 border-b border-light-outline-variant pb-4">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface"
            aria-hidden="true"
          >
            <Icon name="lock" size={18} />
          </span>
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">Atualizar senha</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Atualize sua senha para reforçar a segurança da conta.
            </p>
          </div>
        </div>

        <form className="flex flex-col gap-4" noValidate onSubmit={submit}>
          {CAMPOS.map((campo) => (
            <Field key={campo.name} label={campo.label} required>
              {({ id }) => (
                <PasswordInput
                  id={id}
                  name={campo.name}
                  placeholder={campo.label}
                  autoComplete={campo.autoComplete}
                  toggleLabel={campo.toggleLabel}
                />
              )}
            </Field>
          ))}
          <RequirementsList />
          {error && (
            <p role="alert" className="text-light-error">
              {error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-gutter-md pt-2">
            <Button as={Link} to={retorno.to} variant="secondary">
              Cancelar
            </Button>
            <Button loading={busy} type="submit">
              Aplicar alterações
            </Button>
          </div>
        </form>
      </Card>

      <Card
        as="aside"
        aria-label="Requisitos de segurança"
        className="flex flex-col gap-gutter-md xl:col-span-5"
      >
        <h2 className="font-title text-title-lg text-light-on-surface">Política de senhas</h2>
        <ul className="flex flex-col gap-gutter-sm">
          {POLITICA.map((texto) => (
            <li
              key={texto}
              className="rounded bg-light-surface-container-low p-3 font-body text-body-sm text-light-on-surface"
            >
              {texto}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
