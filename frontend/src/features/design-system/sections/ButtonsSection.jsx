import { useState } from 'react'
import Button from '@/components/ui/Button'
import IconButton from '@/components/ui/IconButton'
import CatalogSection, { Caption, Specimen } from '../CatalogSection'

const variants = [
  { variant: 'primary', label: 'Salvar' },
  { variant: 'gradient', label: '+ Novo registro' },
  { variant: 'secondary', label: 'Cancelar' },
  { variant: 'danger', label: 'Inativar' },
]

export default function ButtonsSection() {
  const [loading, setLoading] = useState(false)

  function simulate() {
    setLoading(true)
    setTimeout(() => setLoading(false), 1500)
  }

  return (
    <CatalogSection
      id="botoes"
      title="Botões"
      description="Pílulas com sombra leve e leve compressão ao clicar. Foco visível por anel; estado desabilitado conforme os protótipos (fundo neutro e cursor de bloqueio)."
    >
      <Specimen title="Variantes" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {variants.map(({ variant, label }) => (
          <div
            key={variant}
            className="flex flex-col items-start gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl"
          >
            <Caption>{variant}</Caption>
            <Button variant={variant}>{label}</Button>
            <Button variant={variant} disabled>
              Desabilitado
            </Button>
            <Button variant={variant} loading>
              Carregando
            </Button>
          </div>
        ))}
      </Specimen>

      <Specimen
        title="Sobre fundo escuro"
        className="flex flex-wrap items-center gap-3 rounded-md eclipse-canvas p-6"
      >
        <Button variant="light" size="lg" className="w-64">
          Entrar
        </Button>
        <Button variant="light" size="lg" disabled>
          Desabilitado
        </Button>
      </Specimen>

      <Specimen title="Tamanhos e ícones">
        <Button size="sm" variant="secondary">
          Analisar
        </Button>
        <Button size="md">Aplicar alterações</Button>
        <Button size="lg">Salvar nova senha</Button>
        <Button variant="secondary" icon="filter_alt">
          Filtros
        </Button>
        <Button variant="secondary" icon="swap_vert">
          Mais recentes
        </Button>
        <Button variant="gradient" icon="add">
          Nova demanda
        </Button>
        <Button loading={loading} onClick={simulate}>
          {loading ? 'Salvando' : 'Simular carregamento'}
        </Button>
      </Specimen>

      <Specimen title="Ações em texto" note="Usadas nas colunas de ação das tabelas.">
        <Button variant="link">Detalhes</Button>
        <Button variant="link">Ver contas</Button>
        <Button variant="link-muted">Inativar</Button>
        <Button variant="link" disabled>
          Indisponível
        </Button>
      </Specimen>

      <Specimen title="Botões de ícone">
        <IconButton icon="close" label="Fechar" />
        <IconButton icon="more_vert" label="Mais ações" />
        <IconButton icon="menu" label="Abrir menu" variant="outline" size="md" />
        <IconButton icon="swap_horiz" label="Transferir" variant="outline" size="md" />
        <IconButton icon="check" label="Concluir" variant="primary" size="md" />
        <IconButton icon="more_vert" label="Desabilitado" variant="outline" size="md" disabled />
        <span className="inline-flex rounded-full eclipse-sidebar p-2">
          <IconButton icon="close" label="Fechar menu" variant="dark" />
        </span>
      </Specimen>
    </CatalogSection>
  )
}
