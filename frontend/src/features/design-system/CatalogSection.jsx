/** Seção do catálogo com âncora, título e descrição. */
export default function CatalogSection({ id, title, description, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24">
      <header className="mb-4 border-b border-light-outline-variant pb-3">
        <h2 id={`${id}-title`} className="font-headline text-headline-md text-light-on-surface">
          {title}
        </h2>
        {description && (
          <p className="mt-1 max-w-3xl font-body text-body-sm text-light-on-surface-variant">
            {description}
          </p>
        )}
      </header>
      <div className="flex flex-col gap-8">{children}</div>
    </section>
  )
}

/** Bloco nomeado dentro de uma seção. */
export function Specimen({ title, note, className, children }) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="font-title text-title-md text-light-on-surface">{title}</h3>
        {note && <p className="font-body text-body-sm text-light-on-surface-variant">{note}</p>}
      </div>
      <div className={className ?? 'flex flex-wrap items-center gap-3'}>{children}</div>
    </div>
  )
}

/** Rótulo pequeno sob um exemplo. */
export function Caption({ children }) {
  return <span className="font-label text-label-sm text-light-on-surface-variant">{children}</span>
}
