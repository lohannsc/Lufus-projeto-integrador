import AuthLayout, { BackToLogin, GuidanceAside, IlustracaoAtivacao } from './AuthLayout'
import DefinirSenhaForm from './DefinirSenhaForm'
import { CompactRequirements } from './PasswordRequirements'

/**
 * Tela 4 — Primeiro acesso (pasta autentica_o_primeiro_acesso).
 * Somente interface. A validação do link e a gravação da senha inicial não
 * estão implementadas; por isso a linha "Usuário: …" do protótipo, que depende
 * do link, não é exibida.
 */
export default function PrimeiroAcessoPage() {
  return (
    <AuthLayout
      title="Primeiro acesso"
      label="Primeiro acesso"
      compact
      aside={
        <GuidanceAside illustration={<IlustracaoAtivacao />} title="Bem-vindo à equipe">
          Sua conta foi criada pelo Administrador. Defina sua senha inicial para concluir a
          ativação.
        </GuidanceAside>
      }
    >
      <h1 className="mb-5 text-center font-headline text-headline-md tracking-wide text-white">
        Primeiro acesso
      </h1>
      <DefinirSenhaForm submitLabel="Ativar conta" requirements={CompactRequirements} />
      <BackToLogin className="mt-5" />
    </AuthLayout>
  )
}
