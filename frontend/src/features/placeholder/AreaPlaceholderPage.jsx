import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'

/**
 * Conteúdo provisório das áreas ainda não implementadas.
 * Mantém a navegação demonstrável sem antecipar telas de etapas futuras
 * e sem inventar indicadores ou dados. Título e subtítulo da página vêm
 * da rota (mesmos textos do protótipo de destino).
 */
export default function AreaPlaceholderPage({ stage }) {
  return (
    <Card padding="none">
      <EmptyState
        icon="info"
        title="Tela em implementação"
        description={`O conteúdo desta página será implementado na ${stage}.`}
      />
    </Card>
  )
}
