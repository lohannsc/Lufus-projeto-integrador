import { useState } from 'react'
import { useNavigate } from 'react-router'
import { auth } from '@/services/auth'
import { PATHS } from '@/app/paths'
import Input from '@/components/ui/Input'
import PasswordInput from '@/components/ui/PasswordInput'
import Button from '@/components/ui/Button'
import AuthLayout, { BrandAside, BackToLogin } from './AuthLayout'
export default function CadastroPage() {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    const { confirmacao, ...body } = Object.fromEntries(new FormData(event.currentTarget))
    if (body.senha !== confirmacao) return setError('As senhas não coincidem.')
    setBusy(true)
    setError('')
    try {
      await auth.register(body)
      navigate(PATHS.login, { replace: true, state: { registered: true } })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <AuthLayout title="Cadastro" label="Criar conta" aside={<BrandAside />} compact>
      <h1 className="mb-6 font-headline text-headline-auth text-white">Criar conta</h1>
      <form onSubmit={submit} className="flex w-full flex-col gap-3">
        <Input
          name="nome_completo"
          variant="dark"
          placeholder="Nome completo"
          aria-label="Nome completo"
          required
          minLength={2}
          maxLength={160}
        />
        <Input
          name="username"
          variant="dark"
          placeholder="Usuário"
          aria-label="Usuário"
          required
          minLength={3}
          maxLength={80}
          pattern={'^[a-zA-Z0-9_.\\-]+$'}
          autoComplete="username"
        />
        <Input
          name="email"
          type="email"
          variant="dark"
          placeholder="E-mail"
          aria-label="E-mail"
          required
          autoComplete="email"
        />
        <PasswordInput
          name="senha"
          variant="dark"
          placeholder="Senha"
          aria-label="Senha"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
        />
        <PasswordInput
          name="confirmacao"
          variant="dark"
          placeholder="Confirmar senha"
          aria-label="Confirmar senha"
          required
          autoComplete="new-password"
        />
        {error && (
          <p role="alert" className="text-body-sm text-red-300">
            {error}
          </p>
        )}
        <Button type="submit" variant="light" size="lg" loading={busy}>
          Cadastrar
        </Button>
      </form>
      <BackToLogin className="mt-5" />
    </AuthLayout>
  )
}
