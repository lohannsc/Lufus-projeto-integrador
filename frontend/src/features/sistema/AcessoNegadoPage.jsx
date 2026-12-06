import { PATHS } from '@/app/paths'
import SystemMessage from './SystemMessage'

/** Tela 5 — Acesso negado (pasta sistema_acesso_negado_e_erro_404). */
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
    />
  )
}
