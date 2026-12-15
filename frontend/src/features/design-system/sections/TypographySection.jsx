import { useState } from 'react'
import CatalogSection, { Specimen } from '../CatalogSection'

/*
 * Tipografia oficial de 15/12/2026.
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
    family: 'Plus Jakarta Sans',
    use: 'KPI principal',
    sample: '1.248',
  },
  {
    token: 'kpi-sm',
    variable: '--type-kpi-secondary-*',
    className: 'font-headline text-kpi-sm',
    family: 'Plus Jakarta Sans',
    use: 'KPI secundário',
    sample: '87%',
  },
  {
    token: 'headline-md',
    variable: '--type-h1-*',
    className: 'font-headline text-headline-md',
    family: 'Plus Jakarta Sans',
    use: 'H1 — título de tela e modal',
  },
  {
    token: 'headline-auth',
    variable: '--type-h1-auth-size',
    className: 'font-headline text-headline-auth',
    family: 'Plus Jakarta Sans',
    use: 'H1 — login e telas de sistema',
  },
  {
    token: 'subtitle',
    variable: '--type-subtitle-*',
    className: 'font-body text-subtitle',
    family: 'Plus Jakarta Sans',
    use: 'Subtítulo da página, abaixo do H1',
  },
  {
    token: 'headline-compact',
    variable: '--type-h1-compact-size',
    className: 'font-headline text-headline-compact',
    family: 'Plus Jakarta Sans',
    use: 'Cabeçalhos de detalhe',
  },
  {
    token: 'headline-sm',
    variable: '--type-h2-*',
    className: 'font-headline text-headline-sm',
    family: 'Plus Jakarta Sans',
    use: 'H2 — título de card e seção',
  },
  {
    token: 'headline-xs',
    variable: '--type-h2-sub-size',
    className: 'font-headline text-headline-xs',
    family: 'Plus Jakarta Sans',
    use: 'H3 — subtítulo de grupo',
  },
  {
    token: 'title-lg',
    variable: '--type-h3-*',
    className: 'font-title text-title-lg',
    family: 'Plus Jakarta Sans',
    use: 'H3 — grupos e cards',
  },
  {
    token: 'title-md',
    variable: '--type-h4-*',
    className: 'font-title text-title-md',
    family: 'Plus Jakarta Sans',
    use: 'Título de item e lista',
  },
  {
    token: 'body-md',
    variable: '--type-body-*',
    className: 'font-body text-body-md',
    family: 'Plus Jakarta Sans',
    use: 'Corpo principal e inputs',
  },
  {
    token: 'input-auth',
    variable: '--type-input-auth-size',
    className: 'font-body text-input-auth',
    family: 'Plus Jakarta Sans',
    use: 'Inputs do login e das senhas',
  },
  {
    token: 'body-sm',
    variable: '--type-body-secondary-*',
    className: 'font-body text-body-sm',
    family: 'Plus Jakarta Sans',
    use: 'Apoio — células de tabela e descrições',
  },
  {
    token: 'label-lg',
    variable: '--type-h4-*',
    className: 'font-label text-label-lg',
    family: 'Plus Jakarta Sans',
    use: 'Abas, navegação e botões grandes',
  },
  {
    token: 'label-md',
    variable: '--type-ui-*',
    className: 'font-label text-label-md',
    family: 'Plus Jakarta Sans',
    use: 'Botões, links e valores (600 e altura 1,0 nos botões)',
  },
  {
    token: 'label-sm',
    variable: '--type-label-*',
    className: 'font-label text-label-sm',
    family: 'Plus Jakarta Sans',
    use: 'Rótulos e metadados',
  },
  {
    token: 'badge',
    variable: '--type-badge-*',
    className: 'font-label text-badge',
    family: 'Plus Jakarta Sans',
    use: 'Badges',
  },
  {
    token: 'mono-sm',
    variable: '--type-mono-*',
    className: 'font-mono text-mono-sm',
    family: 'Red Hat Mono',
    use: 'Somente datas, horários/durações de SLA e códigos TK-/DM-',
    sample: 'DM-7811 · TK-2483 · 15/12/2026 · 18:46 · 9h 9m',
  },
  {
    token: 'display-lg',
    variable: '--type-display-size',
    className: 'font-display text-display-lg',
    family: 'Plus Jakarta Sans',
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
    name: 'Plus Jakarta Sans',
    className: 'font-sans text-body-md',
    role: 'display · headline · title · body · label',
    use: 'Toda a interface: títulos, KPIs, corpo, formulários, abas, botões, links, rótulos, badges e e-mails',
  },
  {
    name: 'Red Hat Mono',
    className: 'font-mono text-mono-sm',
    role: 'mono',
    use: 'Somente datas, horários/durações de SLA e códigos TK-/DM-',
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
        <span className="font-label text-label-sm text-light-primary">text-{item.token}</span>
        <span className="font-label text-label-sm text-light-on-surface-variant">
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
        <span className="font-label text-label-sm text-light-on-surface-variant">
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
      description="Tipografia oficial de 15/12/2026: três famílias e a escala centralizada em variáveis --type-* do :root, que acompanham a preferência de tamanho do texto. Cada estilo define tamanho, altura de linha, espaçamento entre letras e peso. Numerais tabulares só em KPIs, contadores e colunas numéricas."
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
            <span className="font-label text-label-sm text-light-on-surface-variant">
              font-{family.role}
            </span>
          </div>
        ))}
      </Specimen>

      <Specimen
        title="Lockup da marca"
        note="Bebas Neue somente na palavra LUFUS; Helpdesk em Plus Jakarta Sans."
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
