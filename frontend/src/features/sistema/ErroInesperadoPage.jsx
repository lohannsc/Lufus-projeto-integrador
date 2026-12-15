import Button from '@/components/ui/Button'
import { PATHS } from '@/app/paths'
import SystemMessage from './SystemMessage'

/**
 * Erro inesperado ao exibir uma página (errorElement da raiz das rotas).
 * Substitui a tela padrão do roteador, em inglês, reaproveitando a estrutura
 * das páginas de sistema. Não exibe detalhes técnicos do erro ao usuário.
 * O retorno recarrega a aplicação na página inicial, descartando o estado
 * que causou a falha.
 */
export default function ErroInesperadoPage() {
  return (
    <SystemMessage
      label="Erro inesperado"
      eyebrow="Erro inesperado"
      title="Algo deu errado"
      icon="error"
      iconTone="error"
      heading="Não foi possível exibir esta página"
      description={['Ocorreu uma falha inesperada.', 'Volte à página inicial e tente novamente.']}
      action={
        <Button icon="home" onClick={() => window.location.assign(PATHS.visaoGeral)}>
          Ir para a página inicial
        </Button>
      }
    />
  )
}
