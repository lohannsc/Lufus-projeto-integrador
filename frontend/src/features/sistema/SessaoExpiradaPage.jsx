import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import { PATHS } from '@/app/paths'
import SystemMessage from './SystemMessage'

/**
 * Tela 7 — Sessão expirada (pasta sistema_sess_o_expirada).
 * O protótipo não tem botão de ação; o retorno ao login foi acrescentado na
 * Etapa 5 com o botão primário do Design System e o texto das telas de
 * autenticação ("Voltar para o login").
 * O tempo limite de inatividade não está definido nas RN (ver README).
 */
export default function SessaoExpiradaPage() {
  return (
    <SystemMessage
      label="Sessão expirada"
      eyebrow="Sessão encerrada"
      title="Sua sessão expirou"
      icon="timer_off"
      iconTone="warning"
      heading="Desconectado por inatividade"
      description="Por segurança, sua sessão foi encerrada após o tempo limite sem atividade. Autentique-se novamente para retomar a fila."
      action={
        <Button as={Link} to={PATHS.login} replace icon="login">
          Voltar para o login
        </Button>
      }
      canvas="amber"
      frame="amber"
      brand
    />
  )
}
