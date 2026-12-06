import { BrandHero, BrandMark, BrandSidebarLockup } from '@/components/brand/BrandLogo'
import CatalogSection, { Caption, Specimen } from '../CatalogSection'

const surfaces = [
  {
    name: 'eclipse-canvas + eclipse-grain',
    note: 'Fundo de todas as telas',
    className: 'eclipse-canvas',
    grain: true,
  },
  { name: 'eclipse-sidebar', note: 'Barra lateral', className: 'eclipse-sidebar' },
  {
    name: 'luminous-ring-frame',
    note: 'Moldura luminosa da janela e do login',
    className: 'eclipse-canvas',
    frame: true,
  },
  {
    name: 'eclipse-surface-glow',
    note: 'Brilho das áreas claras',
    className: 'bg-light-surface eclipse-surface-glow',
  },
  { name: 'eclipse-top-accent', note: 'Faixa de destaque', className: 'eclipse-top-accent' },
  { name: 'luminous-pill-gradient', note: 'Ação de destaque', className: 'luminous-pill-gradient' },
]

export default function EclipseSection() {
  return (
    <CatalogSection
      id="eclipse"
      title="Identidade Eclipse"
      description="Superfícies, gradientes e efeitos copiados dos blocos de estilo dos protótipos. Disponíveis como utilitários do Tailwind."
    >
      <Specimen
        title="Superfícies e gradientes"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {surfaces.map((surface) => (
          <div key={surface.name} className="flex flex-col gap-2">
            <div className={`relative h-32 overflow-hidden rounded-md ${surface.className}`}>
              {surface.grain && (
                <div className="pointer-events-none absolute inset-0 eclipse-grain opacity-[0.06] mix-blend-overlay" />
              )}
              {surface.frame && (
                <div className="absolute inset-5 rounded-xl luminous-ring-frame shadow-2xl" />
              )}
            </div>
            <Caption>{surface.name}</Caption>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {surface.note}
            </span>
          </div>
        ))}
      </Specimen>

      <Specimen
        title="Marca"
        note="Logo da pasta references/logo. O arquivo tem fundo preto sem transparência; nos protótipos ele aparece sobre fundo claro. Limitação registrada, aguardando asset adequado."
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <div className="flex h-40 items-center justify-center rounded-md eclipse-sidebar p-4">
          <BrandSidebarLockup />
        </div>
        <div className="flex h-40 items-center justify-center rounded-md bg-eclipse-alabaster p-4">
          <BrandHero className="scale-75" />
        </div>
        <div className="flex h-40 items-center justify-center gap-6 rounded-md bg-eclipse-obsidian p-4">
          <BrandMark />
          <span className="flex h-10 w-10 items-center justify-center rounded-full eclipse-mark">
            <span className="h-2 w-2 rounded-full bg-eclipse-coral" />
          </span>
          <Caption>eclipse-mark</Caption>
        </div>
      </Specimen>
    </CatalogSection>
  )
}
