import { useState } from 'react'
import Button from '@/components/ui/Button'
import PasswordInput from '@/components/ui/PasswordInput'

/**
 * Formulário "nova senha + confirmação" do primeiro acesso e da redefinição.
 * Somente interface: a validação das senhas e a gravação não estão
 * implementadas. Ponto de integração: `submit`.
 * `requirements`: componente de requisitos do protótipo da tela.
 */
export default function DefinirSenhaForm({ submitLabel, requirements: Requirements }) {
  const [error, setError] = useState('')
  function submit(event) {
    event.preventDefault()
    setError('O backend ainda não oferece ativação ou redefinição por link.')
  }

  return (
    <form className="flex w-full flex-col gap-3.5" noValidate onSubmit={submit}>
      <PasswordInput
        name="nova_senha"
        variant="dark"
        aria-label="Nova senha"
        placeholder="Nova senha"
        autoComplete="new-password"
        toggleLabel="Mostrar ou ocultar nova senha"
      />
      <PasswordInput
        name="confirmacao"
        variant="dark"
        aria-label="Confirmar nova senha"
        placeholder="Confirmar nova senha"
        autoComplete="new-password"
        toggleLabel="Mostrar ou ocultar confirmação de senha"
      />
      <Requirements />
      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
      <Button type="submit" variant="light" size="lg" className="mt-1 w-full">
        {submitLabel}
      </Button>
    </form>
  )
}
