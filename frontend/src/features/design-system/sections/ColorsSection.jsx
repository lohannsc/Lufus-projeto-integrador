import CatalogSection from '../CatalogSection'
import { useCssVariable } from '../useCssVariable'

const groups = [
  {
    title: 'Marca e Eclipse',
    tokens: [
      'brand-burgundy',
      'brand-burgundy-hover',
      'brand-blush',
      'eclipse-obsidian',
      'eclipse-coral',
      'eclipse-teal',
      'eclipse-amber',
      'eclipse-alabaster',
    ],
  },
  {
    title: 'Papéis principais',
    tokens: [
      'light-primary',
      'light-on-primary',
      'light-primary-container',
      'light-on-primary-container',
      'light-secondary',
      'light-on-secondary',
      'light-secondary-container',
      'light-on-secondary-container',
      'light-tertiary',
      'light-tertiary-container',
    ],
  },
  {
    title: 'Estados e feedback',
    tokens: [
      'light-success',
      'light-success-container',
      'light-on-success-container',
      'light-warning',
      'light-warning-container',
      'light-on-warning-container',
      'light-error',
      'light-error-container',
      'light-on-error-container',
      'light-info',
      'light-info-container',
      'light-on-info-container',
    ],
  },
  {
    title: 'Superfícies e texto',
    tokens: [
      'light-surface',
      'light-surface-dim',
      'light-surface-container-lowest',
      'light-surface-container-low',
      'light-surface-container',
      'light-surface-container-high',
      'light-surface-container-highest',
      'light-on-surface',
      'light-on-surface-variant',
      'light-surface-variant',
    ],
  },
  {
    title: 'Contornos e inversos',
    tokens: [
      'light-outline',
      'light-outline-variant',
      'light-inverse-surface',
      'light-inverse-on-surface',
      'light-inverse-primary',
    ],
  },
]

function Swatch({ token }) {
  const value = useCssVariable(`--color-${token}`)
  return (
    <div className="flex flex-col overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-lowest">
      <div
        className="h-14 border-b border-light-outline-variant"
        style={{ background: `var(--color-${token})` }}
      />
      <div className="flex flex-col gap-0.5 px-2.5 py-2">
        <span className="font-label text-label-sm break-all text-light-on-surface">{token}</span>
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
          {value}
        </span>
      </div>
    </div>
  )
}

export default function ColorsSection() {
  return (
    <CatalogSection
      id="cores"
      title="Cores"
      description="Paleta convertida do tailwind.config dos protótipos. Os nomes seguem os papéis do Material 3 e são usados diretamente nas classes (ex.: bg-light-primary, text-light-on-surface-variant). O tema escuro (dark-*) também está disponível, mas nenhuma tela o utiliza."
    >
      {groups.map((group) => (
        <div key={group.title} className="flex flex-col gap-3">
          <h3 className="font-title text-title-md text-light-on-surface">{group.title}</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {group.tokens.map((token) => (
              <Swatch key={token} token={token} />
            ))}
          </div>
        </div>
      ))}
    </CatalogSection>
  )
}
