import { useState } from 'react'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Icon from '@/components/ui/Icon'
import Input from '@/components/ui/Input'
import AuthLayout, { BackToLogin, GuidanceAside, IlustracaoEmail } from './AuthLayout'

/**
 * Tela 2 — Recuperação de senha (pasta recupera_o_de_senha_lufus_helpdesk).
 * Somente interface: o envio do link não está implementado. O envio apenas
 * confere se o usuário foi informado (mensagem do protótipo).
 */
export default function RecuperarSenhaPage() {
  const [usuario, setUsuario] = useState('')
  const [erro, setErro] = useState(null)

  function submit(event) {
    event.preventDefault()
    setErro(
      usuario.trim()
        ? 'O backend ainda não oferece recuperação por e-mail. Procure o administrador.'
        : 'Informe seu usuário para continuar.',
    )
    // Integração com a recuperação de senha: a ser desenvolvida.
  }

  return (
    <AuthLayout
      title="Recuperar senha"
      label="Recuperação de senha"
      aside={
        <GuidanceAside
          illustration={<IlustracaoEmail />}
          title="Recuperação segura"
          width="max-w-[220px]"
        >
          Enviaremos um link temporário para o e-mail vinculado à sua conta.
        </GuidanceAside>
      }
    >
      <span
        className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white"
        aria-hidden="true"
      >
        <Icon name="lock" size={20} />
      </span>
      <h1 className="mb-1.5 text-center font-headline text-headline-auth text-white">
        Recuperar senha
      </h1>
      <p className="text-center font-body text-body-sm text-white/70">
        Informe seu usuário para receber o link de recuperação.
      </p>
      <div className="my-5 w-full border-t border-dashed border-white/15" aria-hidden="true" />

      <form className="flex w-full flex-col gap-4" noValidate onSubmit={submit}>
        <Field dark error={erro}>
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              variant="dark"
              icon="person"
              aria-label="Usuário"
              placeholder="Usuário"
              autoComplete="username"
              aria-describedby={describedBy}
              invalid={invalid}
              value={usuario}
              onChange={(event) => setUsuario(event.target.value)}
            />
          )}
        </Field>
        <Button type="submit" variant="light" size="lg" className="mt-1 w-full">
          Enviar link
        </Button>
      </form>
      <BackToLogin className="mt-6" />
    </AuthLayout>
  )
}
