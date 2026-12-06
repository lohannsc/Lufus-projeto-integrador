import CatalogSection, { Caption, Specimen } from '../CatalogSection'

const spacing = [
  { token: 'gutter-xs', className: 'w-gutter-xs', value: '4px' },
  { token: 'gutter-sm', className: 'w-gutter-sm', value: '7px' },
  { token: 'gutter-md', className: 'w-gutter-md', value: '10px' },
  { token: 'gutter-lg', className: 'w-gutter-lg', value: '14px' },
  { token: 'gutter-xl', className: 'w-gutter-xl', value: '18px' },
  { token: 'section', className: 'w-section', value: '20px' },
  { token: 'page-margin', className: 'w-page-margin', value: '24px' },
]

const radii = [
  { token: 'rounded-sm', className: 'rounded-sm', value: '8px' },
  { token: 'rounded', className: 'rounded', value: '12px' },
  { token: 'rounded-md', className: 'rounded-md', value: '16px · cards' },
  { token: 'rounded-lg', className: 'rounded-lg', value: '22px · cards de painel' },
  { token: 'rounded-xl', className: 'rounded-xl', value: '28px · janela e modais' },
  { token: 'rounded-full', className: 'rounded-full', value: 'pílulas' },
]

const shadows = [
  { token: 'shadow-sm', className: 'shadow-sm', value: 'botões e chips' },
  { token: 'shadow-card', className: 'shadow-card', value: 'cards da área de trabalho' },
  { token: 'shadow-header', className: 'shadow-header', value: 'cabeçalho das telas' },
  { token: 'shadow-md', className: 'shadow-md', value: 'hover de cards' },
  { token: 'shadow-lg', className: 'shadow-lg', value: 'menus suspensos' },
  { token: 'shadow-2xl', className: 'shadow-2xl', value: 'janela e modais' },
]

export default function FoundationsSection() {
  return (
    <CatalogSection
      id="fundamentos"
      title="Espaçamento, raios, sombras e movimento"
      description="Valores nomeados dos protótipos. A escala numérica padrão do Tailwind (p-4, gap-3...) continua disponível e também é usada nas telas."
    >
      <Specimen title="Espaçamentos nomeados" className="flex flex-col items-start gap-2">
        {spacing.map((item) => (
          <div key={item.token} className="flex items-center gap-3">
            <span className={`h-4 ${item.className} rounded-sm bg-light-primary`} />
            <Caption>
              {item.token} · {item.value}
            </Caption>
          </div>
        ))}
        <div className="flex items-center gap-3">
          <span className="h-4 w-sidebar-width max-w-full rounded-sm bg-eclipse-teal" />
          <Caption>sidebar-width · 244px</Caption>
        </div>
      </Specimen>

      <Specimen title="Raios" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {radii.map((item) => (
          <div key={item.token} className="flex flex-col gap-2">
            <div
              className={`h-20 border border-light-outline-variant bg-light-surface-container-low ${item.className}`}
            />
            <Caption>{item.token}</Caption>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {item.value}
            </span>
          </div>
        ))}
      </Specimen>

      <Specimen
        title="Sombras e elevação"
        className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6"
      >
        {shadows.map((item) => (
          <div key={item.token} className="flex flex-col gap-2">
            <div
              className={`h-20 rounded-md bg-light-surface-container-lowest ${item.className}`}
            />
            <Caption>{item.token}</Caption>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {item.value}
            </span>
          </div>
        ))}
      </Specimen>

      <Specimen
        title="Movimento"
        note="Durações e curvas dos protótipos: duration-state-change (120ms, ease-out) para interações; surface-enter (220ms) e surface-exit (150ms) para entradas e saídas de superfícies."
      >
        <button
          type="button"
          className="rounded-full bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary transition-all duration-state-change ease-state-change hover:bg-brand-burgundy-hover active:scale-[0.97]"
        >
          state-change · 120ms
        </button>
        <div className="group h-10 w-48 overflow-hidden rounded-full bg-light-surface-container-high">
          <div className="h-full w-1/4 rounded-full bg-eclipse-teal transition-[width] duration-surface-enter ease-surface-enter group-hover:w-full" />
        </div>
        <Caption>passe o mouse: surface-enter · 220ms</Caption>
      </Specimen>
    </CatalogSection>
  )
}
