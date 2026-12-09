import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import { PATHS } from '@/app/paths'
import SystemMessage from './SystemMessage'

/**
 * Tela 5 — Acesso negado (pasta sistema_acesso_negado_e_erro_404).
 * Não informa qual área foi solicitada nem detalhes de permissões. A ação de
 * retorno leva à Visão Geral, disponível a todo usuário autenticado.
 */
export default function AcessoNegadoPage() {
  return (
    <SystemMessage
      label="Acesso negado"
      eyebrow="Erro 403"
      title="Acesso negado"
      icon="gpp_bad"
      iconTone="error"
      heading="Área protegida por perfil"
      description={
        <>
          Você não possui autorização para acessar este registro.
          <br />
          As permissões são controladas pela administração.
        </>
      }
      close={{ to: PATHS.visaoGeral, label: 'Sair da página' }}
      action={
        <Button as={Link} to={PATHS.visaoGeral} replace icon="home">
          Voltar para a Visão Geral
        </Button>
      }
    />
  )
}
