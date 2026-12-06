import { cn } from '@/lib/cn'

const canvases = {
  default: 'eclipse-canvas',
  teal: 'eclipse-canvas-teal', // tela 6
  amber: 'eclipse-canvas-amber', // tela 7
}

/** Fundo Eclipse com textura granulada. `variant` reproduz as variações das telas 6 e 7. */
export default function EclipseCanvas({ variant = 'default', className, children }) {
  return (
    <div
      className={cn('relative min-h-screen font-body antialiased', canvases[variant], className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 eclipse-grain opacity-[0.06] mix-blend-overlay"
      />
      {children}
    </div>
  )
}
