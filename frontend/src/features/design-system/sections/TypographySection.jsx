import { useState } from 'react'
import CatalogSection, { Specimen } from '../CatalogSection'

/*
 * Tipografia oficial aprovada em 13/12/2026 (Documento Mestre revisado, seção A).
 * Cada linha da escala é renderizada com a classe real usada pela aplicação, e a
 * coluna "Medida real" lê o estilo calculado pelo navegador (tamanho, peso e
 * altura de linha), de modo que o catálogo reflete os tokens `--type-*` do :root
 * e a preferência `--escala-texto`, e não valores escritos à mão.
 */

// Classes escritas por extenso para que o Tailwind as detecte.
const scale = [
  {
    token: 'brand',
    variable: '--text-brand (fixo)',
    className: 'font-brand text-brand uppercase',
    family: 'Bebas Neue',
    use: 'Somente a palavra LUFUS',
    sample: 'Lufus',
  },
  {
    token: 'headline-lg',
    variable: '--type-kpi-*',
    className: 'font-headline text-headline-lg',
    family: 'Mulish',
    use: 'KPI principal',
    sample: '1.248',
  },
  {
    token: 'kpi-sm',
    variable: '--type-kpi-secondary-*',
    className: 'font-headline text-kpi-sm',
    family: 'Mulish',
    use: 'KPI secundário',
    sample: '87%',
  },
  {
    token: 'headline-md',
    variable: '--type-h1-*',
    className: 'font-headline text-headline-md',
    family: 'Mulish',
    use: 'H1 — título da página',
  },
  {
    token: 'headline-compact',
    variable: '--type-h1-compact-size',
    className: 'font-headline text-headline-compact',
    family: 'Mulish',
    use: 'H1 compacto — páginas de detalhes',
  },
  {
    token: 'headline-sm',
    variable: '--type-h2-*',
    className: 'font-headline text-headline-sm',
    family: 'Mulish',
    use: 'H2 — seção e modal',
  },
  {
    token: 'headline-xs',
    variable: '--type-h2-sub-size',
    className: 'font-headline text-headline-xs',
    family: 'Mulish',
    use: 'H2 interno — subníveis',
  },
  {
    token: 'title-lg',
    variable: '--type-h3-*',
    className: 'font-title text-title-lg',
    family: 'Mulish',
    use: 'H3 — títulos de grupos e cards',
  },
  {
    token: 'title-md',
    variable: '--type-h4-*',
    className: 'font-title text-title-md',
    family: 'Mulish',
    use: 'Título de item e lista',
  },
  {
    token: 'body-md',
    variable: '--type-body-*',
    className: 'font-body text-body-md',
    family: 'Radio Canada Big',
    use: 'Corpo principal, valores e inputs',
  },
  {
    token: 'body-sm',
    variable: '--type-body-secondary-*',
    className: 'font-body text-body-sm',
    family: 'Radio Canada Big',
    use: 'Corpo secundário — descrições',
  },
  {
    token: 'label-lg',
    variable: '--type-h4-*',
    className: 'font-label text-label-lg',
    family: 'Radio Canada Big',
    use: 'Abas e navegação',
  },
  {
    token: 'label-md',
    variable: '--type-ui-*',
    className: 'font-label text-label-md',
    family: 'Radio Canada Big',
    use: 'Botões, tabelas e menus',
  },
  {
    token: 'label-sm',
    variable: '--type-label-*',
    className: 'font-label text-label-sm',
    family: 'Radio Canada Big',
    use: 'Labels e metadados',
  },
  {
    token: 'badge',
    variable: '--type-badge-*',
    className: 'font-label text-badge',
    family: 'Radio Canada Big',
    use: 'Badges e microtexto',
  },
  {
    token: 'mono-sm',
    variable: '--type-mono-*',
    className: 'font-mono text-mono-sm',
    family: 'Red Hat Mono',
    use: 'Protocolos, datas, e-mails, SLA e contadores',
    sample: 'DM-2026-00412 · 13/12/2026 14:05',
  },
  {
    token: 'display-lg',
    variable: '--type-display-size',
    className: 'font-display text-display-lg',
    family: 'Mulish',
    use: 'Legado — alinhado ao KPI principal',
    sample: '1.248',
  },
]

const families = [
  {
    name: 'Bebas Neue',
    className: 'font-brand text-brand uppercase',
    sample: 'Lufus',
    role: 'brand',
    use: 'Exclusivamente a palavra LUFUS nos lockups',
  },
  {
    name: 'Mulish',
    className: 'font-display text-headline-sm',
    role: 'display · headline · title',
    use: 'Títulos, KPIs e hierarquia de destaque',
  },
  {
    name: 'Radio Canada Big',
    className: 'font-sans text-body-md',
    role: 'sans · body · label',
    use: 'Corpo, valores, formulários, abas, botões, labels e metadados',
  },
  {
    name: 'Red Hat Mono',
    className: 'font-mono text-mono-sm',
    role: 'mono',
    use: 'Protocolos, códigos e dados técnicos',
  },
]

/** Lê o estilo calculado do exemplo: tamanho · peso · altura de linha. */
function useMedidaReal() {
  const [medida, setMedida] = useState(null)
  const ref = (node) => {
    if (!node || medida) return
    const estilo = window.getComputedStyle(node)
    if (!estilo.fontSize) return
    const tamanho = parseFloat(estilo.fontSize)
    const linha = parseFloat(estilo.lineHeight)
    setMedida({
      tamanho: `${Math.round(tamanho * 10) / 10}px`,
      peso: estilo.fontWeight,
      linha: Number.isFinite(linha) ? (Math.round((linha / tamanho) * 100) / 100).toString() : '—',
    })
  }
  return [ref, medida]
}

function LinhaEscala({ item }) {
  const [ref, medida] = useMedidaReal()
  return (
    <div className="grid grid-cols-1 items-baseline gap-1 px-5 py-3 md:grid-cols-[170px_1fr_220px] md:gap-4">
      <div className="flex flex-col">
        <span className="font-mono text-mono-sm text-light-primary">text-{item.token}</span>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          {item.variable}
        </span>
      </div>
      <span ref={ref} className={`${item.className} min-w-0 break-words text-light-on-surface`}>
        {item.sample ?? 'Lufus Helpdesk — Demandas'}
      </span>
      <div className="flex flex-col">
        <span className="font-body text-body-sm text-light-on-surface-variant">
          {item.family} · {item.use}
        </span>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          {medida ? `${medida.tamanho} · ${medida.peso} · ${medida.linha}` : '—'}
        </span>
      </div>
    </div>
  )
}

export default function TypographySection() {
  return (
    <CatalogSection
      id="tipografia"
      title="Tipografia"
      description="Tipografia oficial de 13/12/2026: quatro famílias e a escala centralizada em variáveis --type-* do :root, que acompanham a preferência de tamanho do texto. Cada estilo define tamanho, altura de linha, espaçamento entre letras e peso. Numerais tabulares em toda a aplicação."
    >
      <Specimen title="Famílias" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {families.map((family) => (
          <div
            key={family.name}
            className="flex flex-col gap-1 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl"
          >
            <span className={family.className}>{family.sample ?? family.name}</span>
            <span className="font-label text-label-sm text-light-on-surface">{family.name}</span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {family.use}
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              font-{family.role}
            </span>
          </div>
        ))}
      </Specimen>

      <Specimen
        title="Lockup da marca"
        note="Bebas Neue somente na palavra LUFUS; Helpdesk em Radio Canada Big."
      >
        <span className="flex items-baseline gap-2 text-light-on-surface">
          <span className="font-brand text-brand uppercase">Lufus</span>
          <span className="font-label text-title-md">Helpdesk</span>
        </span>
      </Specimen>

      <Specimen
        title="Escala"
        note="Medida real: tamanho · peso · altura de linha calculados pelo navegador."
        className="block"
      >
        <div className="divide-y divide-light-outline-variant overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
          {scale.map((item) => (
            <LinhaEscala key={item.token} item={item} />
          ))}
        </div>
      </Specimen>
    </CatalogSection>
  )
}
