import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'

/**
 * Wiki (PA-12 / IS-9): área de consulta de conteúdos e orientações sobre a
 * utilização da plataforma, disponível a todo usuário autenticado.
 * Primeira versão: somente o estado vazio "Em breve". Não há artigos, busca
 * nem publicação; os conteúdos e o seu gerenciamento serão definidos em
 * etapa futura.
 */
export default function WikiPage() {
  return (
    <Card aria-label="Wiki" className="flex flex-col">
      <EmptyState
        icon="menu_book"
        title="Em breve"
        description="Os conteúdos e orientações sobre a utilização da plataforma serão disponibilizados nesta área."
      />
    </Card>
  )
}
