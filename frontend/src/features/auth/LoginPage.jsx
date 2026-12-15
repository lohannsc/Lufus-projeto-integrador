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

/** Login real pela FastAPI; modo de demonstração isolado no DEV. */
export default function LoginPage() {
  const { status, signIn, real } = useSession()
  const location = useLocation()
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState(null)
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(false)

  if (status === 'active') {
    // Mantém a query e o hash do destino (ex.: /consulta?aba=equipes).
    const from = location.state?.from
    const destino = from?.pathname
      ? { pathname: from.pathname, search: from.search ?? '', hash: from.hash ?? '' }
      : PATHS.visaoGeral
    return <Navigate to={destino} replace />
  }

  async function submit(event) {
    event.preventDefault()
    if (!usuario.trim() || !senha) return setErro('Preencha usuário e senha para entrar.')
    if (!real) return setErro('Modo simulado: utilize o seletor DEV ou volte ao modo real.')
    setBusy(true)
    setErro(null)
    try {
      await signIn(usuario.trim(), senha, remember)
    } catch (error) {
      setErro(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Login" label="Autenticação Lufus Helpdesk" aside={<BrandAside />}>
      <h1 className="mb-8 font-headline text-headline-auth text-white">Login</h1>
      {location.state?.passwordChanged && (
        <p role="status" className="mb-3 font-body text-body-md text-white">
          Senha alterada. Entre novamente.
        </p>
      )}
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
          <Checkbox
            dark
            label="Lembrar de mim"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          <Link
            to={PATHS.recuperarSenha}
            className="rounded-sm font-label text-label-md leading-none font-semibold text-white/80 hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
          >
            Esqueceu a senha?
          </Link>
        </div>
        <Button loading={busy} type="submit" variant="light" size="lg" className="mt-1 w-full">
          Entrar
        </Button>
      </form>
    </AuthLayout>
  )
}
