import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import { PATHS } from '@/app/paths'
import SystemMessage from './SystemMessage'

/**
 * Tela 6 — Página não encontrada (pasta sistema_erro_404_p_gina_n_o_encontrada).
 * Além do botão de fechar do protótipo, a ação explícita de retorno à página
 * inicial (sem sessão, o guard da área interna leva ao login).
 */
export default function NaoEncontradaPage() {
  return (
    <SystemMessage
      label="Página não encontrada"
      eyebrow="Erro 404"
      eyebrowTone="secondary"
      title="Página não encontrada"
      icon="explore_off"
      iconTone="secondary"
      heading="Endereço não localizado"
      // Texto do protótipo com acentuação corrigida ("retorne a pagina inicial").
      description={['O caminho acessado não existe ou foi movido.', 'Retorne à página inicial.']}
      canvas="teal"
      frame="teal"
      close={{ to: PATHS.visaoGeral, label: 'Fechar' }}
      action={
        <Button as={Link} to={PATHS.visaoGeral} icon="home">
          Ir para a página inicial
        </Button>
      }
    />
  )
}
