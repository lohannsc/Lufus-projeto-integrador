import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import Button from '@/components/ui/Button'
import Checkbox from '@/components/ui/Checkbox'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import PasswordInput from '@/components/ui/PasswordInput'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import AuthLayout, { BrandAside } from './AuthLayout'

/**
 * Tela 1 — Login (pasta login_eclipse_split). Somente interface.
 *
 * A autenticação não está implementada: o envio apenas confere se os campos
 * foram preenchidos (mensagem do protótipo). Ponto de integração: `submit`.
 * Em desenvolvimento, a sessão simulada é iniciada pela ferramenta DEV.
 */
export default function LoginPage() {
  const { status } = useSession()
  const location = useLocation()
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState(null)

  if (status === 'active') {
    return <Navigate to={location.state?.from?.pathname ?? PATHS.visaoGeral} replace />
  }

  function submit(event) {
    event.preventDefault()
    setErro(usuario.trim() && senha ? null : 'Preencha usuário e senha para entrar.')
    // Integração com a autenticação: a ser desenvolvida.
  }

  return (
    <AuthLayout title="Login" label="Autenticação Lufus Helpdesk" aside={<BrandAside />}>
      <h1 className="mb-8 font-headline text-headline-lg tracking-wide text-white">Login</h1>
      <form className="flex w-full flex-col gap-4" noValidate onSubmit={submit}>
        <Input
          variant="dark"
          aria-label="Usuário"
          placeholder="Usuário"
          autoComplete="username"
          value={usuario}
          invalid={Boolean(erro)}
          onChange={(event) => setUsuario(event.target.value)}
        />
        <Field dark error={erro}>
          {({ id, describedBy, invalid }) => (
            <PasswordInput
              id={id}
              variant="dark"
              aria-label="Senha"
              placeholder="Senha"
              autoComplete="current-password"
              aria-describedby={describedBy}
              invalid={invalid}
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
            />
          )}
        </Field>
        <div className="flex items-center justify-between gap-2 px-1 text-body-sm">
          <Checkbox dark label="Lembrar de mim" />
          <Link
            to={PATHS.recuperarSenha}
            className="rounded-sm font-body text-body-sm text-white/80 hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
          >
            Esqueceu a senha?
          </Link>
        </div>
        <Button type="submit" variant="light" size="lg" className="mt-1 w-full">
          Entrar
        </Button>
      </form>
    </AuthLayout>
  )
}
