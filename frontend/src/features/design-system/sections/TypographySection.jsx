import CatalogSection, { Specimen } from '../CatalogSection'

// Classes escritas por extenso para que o Tailwind as detecte.
const scale = [
  {
    token: 'display-lg',
    className: 'font-display text-display-lg',
    family: 'Plus Jakarta Sans',
    use: 'Números de destaque',
  },
  {
    token: 'headline-lg',
    className: 'font-headline text-headline-lg',
    family: 'Plus Jakarta Sans',
    use: 'Valores de indicadores',
  },
  {
    token: 'headline-md',
    className: 'font-headline text-headline-md',
    family: 'Plus Jakarta Sans',
    use: 'Título da página',
  },
  {
    token: 'headline-sm',
    className: 'font-headline text-headline-sm',
    family: 'Plus Jakarta Sans',
    use: 'Subtítulos de destaque',
  },
  {
    token: 'title-lg',
    className: 'font-title text-title-lg',
    family: 'Plus Jakarta Sans',
    use: 'Título de card',
  },
  {
    token: 'title-md',
    className: 'font-title text-title-md',
    family: 'Plus Jakarta Sans',
    use: 'Título de item e lista',
  },
  {
    token: 'body-md',
    className: 'font-body text-body-md',
    family: 'Inter',
    use: 'Texto e campos',
  },
  {
    token: 'body-sm',
    className: 'font-body text-body-sm',
    family: 'Inter',
    use: 'Descrições e tabelas',
  },
  {
    token: 'label-lg',
    className: 'font-label text-label-lg',
    family: 'Inter',
    use: 'Navegação e abas',
  },
  {
    token: 'label-md',
    className: 'font-label text-label-md',
    family: 'Inter',
    use: 'Botões e rótulos',
  },
  {
    token: 'label-sm',
    className: 'font-label text-label-sm',
    family: 'Inter',
    use: 'Labels e legendas',
  },
  {
    token: 'badge',
    className: 'font-label text-badge',
    family: 'Inter',
    use: 'Badges, metadados e datas',
  },
  {
    token: 'mono-sm',
    className: 'font-mono text-mono-sm',
    family: 'Mono do sistema',
    use: 'Códigos, e-mails e horários',
  },
]

const families = [
  {
    name: 'Plus Jakarta Sans',
    className: 'font-display text-headline-sm',
    role: 'display (headline, title)',
  },
  { name: 'Inter', className: 'font-sans text-body-md', role: 'sans (body, label)' },
  { name: 'ui-monospace (sistema)', className: 'font-mono text-mono-sm', role: 'mono' },
  {
    name: 'Bebas Neue',
    className: 'font-brand text-[2rem] leading-none tracking-wider uppercase',
    role: 'brand',
  },
]

export default function TypographySection() {
  return (
    <CatalogSection
      id="tipografia"
      title="Tipografia"
      description="Quatro famílias e treze estilos, com a escala centralizada em variáveis do :root. Cada estilo define tamanho, altura de linha, espaçamento entre letras e peso."
    >
      <Specimen title="Famílias" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {families.map((family) => (
          <div
            key={family.name}
            className="flex flex-col gap-1 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl"
          >
            <span className={family.className}>{family.name}</span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              font-{family.role}
            </span>
          </div>
        ))}
      </Specimen>

      <Specimen title="Escala" className="block">
        <div className="divide-y divide-light-outline-variant overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
          {scale.map((item) => (
            <div
              key={item.token}
              className="grid grid-cols-1 items-baseline gap-1 px-5 py-3 md:grid-cols-[180px_1fr_200px] md:gap-4"
            >
              <span className="font-mono text-mono-sm text-light-primary">text-{item.token}</span>
              <span className={`${item.className} text-light-on-surface`}>
                Lufus Helpdesk — Demandas
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {item.family} · {item.use}
              </span>
            </div>
          ))}
        </div>
      </Specimen>
    </CatalogSection>
  )
}
