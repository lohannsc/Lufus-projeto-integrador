import { useState } from 'react'
import { BrandGradientDefs } from '@/components/brand/NavIcons'
import { BrandMark } from '@/components/brand/BrandLogo'
import { cn } from '@/lib/cn'
import ButtonsSection from './sections/ButtonsSection'
import ColorsSection from './sections/ColorsSection'
import DataDisplaySection from './sections/DataDisplaySection'
import EclipseSection from './sections/EclipseSection'
import FeedbackSection from './sections/FeedbackSection'
import FormsSection from './sections/FormsSection'
import FoundationsSection from './sections/FoundationsSection'
import IconsSection from './sections/IconsSection'
import NavigationSection from './sections/NavigationSection'
import OverlaysSection from './sections/OverlaysSection'
import TypographySection from './sections/TypographySection'

const sections = [
  { id: 'cores', label: 'Cores', Component: ColorsSection },
  { id: 'tipografia', label: 'Tipografia', Component: TypographySection },
  { id: 'fundamentos', label: 'Fundamentos', Component: FoundationsSection },
  { id: 'eclipse', label: 'Eclipse', Component: EclipseSection },
  { id: 'icones', label: 'Ícones', Component: IconsSection },
  { id: 'botoes', label: 'Botões', Component: ButtonsSection },
  { id: 'formularios', label: 'Campos', Component: FormsSection },
  { id: 'feedback', label: 'Status', Component: FeedbackSection },
  { id: 'dados', label: 'Dados', Component: DataDisplaySection },
  { id: 'sobreposicoes', label: 'Modais', Component: OverlaysSection },
  { id: 'navegacao', label: 'Navegação', Component: NavigationSection },
]

/**
 * Catálogo do Design System (Etapa 2).
 * Página de referência para desenvolvimento; não faz parte das telas do sistema.
 */
export default function DesignSystemPage() {
  const [scaled, setScaled] = useState(false)

  return (
    <div className="min-h-screen bg-light-surface eclipse-surface-glow">
      <title>Design System · Lufus Helpdesk</title>
      <BrandGradientDefs />

      <header className="sticky top-0 z-20 border-b border-light-outline-variant bg-light-surface/95 shadow-header backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-page-margin py-3">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div className="leading-tight">
              <h1 className="font-headline text-headline-sm text-light-on-surface">
                Design System
              </h1>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Lufus Helpdesk · catálogo de desenvolvimento
              </p>
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 font-label text-label-md text-light-on-surface-variant">
            <input
              type="checkbox"
              checked={scaled}
              onChange={(event) => setScaled(event.target.checked)}
              className="h-4 w-4 rounded border-light-outline text-light-primary focus:ring-light-primary"
            />
            Escala anterior da área de trabalho (85%)
          </label>
        </div>
        <nav
          aria-label="Seções do catálogo"
          className="mx-auto max-w-7xl overflow-x-auto px-page-margin pb-2"
        >
          <ul className="flex gap-1">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="block rounded-full px-3 py-1.5 font-label text-label-md whitespace-nowrap text-light-on-surface-variant transition-colors hover:bg-light-surface-container-low hover:text-light-on-surface focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main
        className={cn(
          'mx-auto flex max-w-7xl flex-col gap-14 px-page-margin py-10',
          scaled && 'workspace-scale',
        )}
      >
        {sections.map(({ id, Component }) => (
          <Component key={id} />
        ))}
      </main>
    </div>
  )
}
