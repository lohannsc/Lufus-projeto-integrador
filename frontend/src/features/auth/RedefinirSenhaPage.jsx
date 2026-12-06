import AuthLayout, { BackToLogin, GuidanceAside, IlustracaoCadeado } from './AuthLayout'
import DefinirSenhaForm from './DefinirSenhaForm'
import { InlineRequirements } from './PasswordRequirements'

/**
 * Tela 3 — Redefinição de senha (pasta autentica_o_redefini_o_de_senha).
 * Somente interface: a validação do link e a gravação da nova senha não
 * estão implementadas.
 */
export default function RedefinirSenhaPage() {
  return (
    <AuthLayout
      title="Cadastrar nova senha"
      label="Redefinição de senha"
      compact
      aside={
        <GuidanceAside illustration={<IlustracaoCadeado />} title="Crie uma nova senha">
          Sua nova senha substituirá a credencial anterior e encerrará sessões antigas para proteger
          o acesso.
        </GuidanceAside>
      }
    >
      <h1 className="mb-6 text-center font-headline text-headline-md tracking-wide text-white">
        Cadastrar nova senha
      </h1>
      <DefinirSenhaForm submitLabel="Salvar nova senha" requirements={InlineRequirements} />
      <BackToLogin className="mt-5" />
    </AuthLayout>
  )
}
