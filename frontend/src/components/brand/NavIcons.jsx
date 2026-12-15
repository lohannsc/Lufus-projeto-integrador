/*
 * Ícones próprios da navegação principal, copiados dos protótipos.
 * No estado ativo, os traços e preenchimentos usam os gradientes da marca
 * (definidos uma única vez por <BrandGradientDefs />).
 */

const OBSIDIAN = '#141016'
const ON_SURFACE = '#1E1A22'

/** Definições de gradiente usadas pelos ícones ativos. Renderizar uma vez na página. */
export function BrandGradientDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lufus-star-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8E24AA" />
          <stop offset="48%" stopColor="#FF5C26" />
          <stop offset="100%" stopColor="#FFB067" />
        </linearGradient>
        <linearGradient id="lufus-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B1188E" />
          <stop offset="38%" stopColor="#FF5C26" />
          <stop offset="70%" stopColor="#FFB067" />
          <stop offset="100%" stopColor="#188E98" />
        </linearGradient>
        <linearGradient id="lufus-teal-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#188E98" />
          <stop offset="100%" stopColor="#72D5E0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

const star = 'url(#lufus-star-grad)'
const ring = 'url(#lufus-ring-grad)'
const teal = 'url(#lufus-teal-grad)'

function Svg({ children }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className="h-[18px] w-[18px]"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function VisaoGeralIcon({ active }) {
  return (
    <Svg>
      <rect x="4" y="4" width="10" height="10" rx="3.5" fill={active ? star : 'currentColor'} />
      <rect x="18" y="4" width="10" height="10" rx="5" fill={active ? teal : 'currentColor'} />
      <rect
        x="4"
        y="18"
        width="10"
        height="10"
        rx="5"
        fill={active ? teal : 'currentColor'}
        opacity="0.85"
      />
      <path
        d="M23 17C23 20.5 25.5 23 29 23C25.5 23 23 25.5 23 29C23 25.5 20.5 23 17 23C20.5 23 23 20.5 23 17Z"
        fill={active ? star : 'currentColor'}
      />
    </Svg>
  )
}

export function TriagemIcon({ active }) {
  return (
    <Svg>
      <path
        d="M5 10C5 8.3 6.3 7 8 7H24C25.7 7 27 8.3 27 10V22C27 23.7 25.7 25 24 25H8C6.3 25 5 23.7 5 22V10Z"
        stroke={active ? ring : 'currentColor'}
        strokeWidth="2.5"
      />
      <path
        d="M5 17H11.5L13.5 20H18.5L20.5 17H27"
        stroke={active ? star : 'currentColor'}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

export function DemandasIcon({ active }) {
  return (
    <Svg>
      <path
        d="M5 9C5 7.3 6.3 6 8 6H24C25.7 6 27 7.3 27 9V13C25.3 13 24 14.3 24 16C24 17.7 25.3 19 27 19V23C27 24.7 25.7 26 24 26H8C6.3 26 5 24.7 5 23V19C6.7 19 8 17.7 8 16C8 14.3 6.7 13 5 13V9Z"
        fill={active ? star : 'currentColor'}
      />
      <path
        d="M16 11C16 14 18 16 21 16C18 16 16 18 16 21C16 18 14 16 11 16C14 16 16 14 16 11Z"
        fill={active ? OBSIDIAN : ON_SURFACE}
      />
    </Svg>
  )
}

/** Consulta: lupa sobre a ficha (mesmo traço e paleta dos demais ícones). */
export function ConsultaIcon({ active }) {
  return (
    <Svg>
      <circle
        cx="14"
        cy="14"
        r="7.5"
        stroke={active ? star : 'currentColor'}
        strokeWidth="2.5"
        fill="none"
      />
      <path
        d="M19.5 19.5L26 26"
        stroke={active ? ring : 'currentColor'}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </Svg>
  )
}

export function GerenciamentoIcon({ active }) {
  return (
    <Svg>
      <path
        d="M5 10H27M5 22H27"
        stroke={active ? teal : 'currentColor'}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="11" cy="10" r="3.5" fill={active ? star : 'currentColor'} />
      <circle cx="21" cy="22" r="3.5" fill={active ? ring : 'currentColor'} />
    </Svg>
  )
}

export function AdministracaoIcon({ active }) {
  return (
    <Svg>
      <path
        d="M16 4L18.6 7.5L23 6.8L23.2 11.2L27.2 13L25.4 17L27.2 21L23.2 22.8L23 27.2L18.6 26.5L16 30L13.4 26.5L9 27.2L8.8 22.8L4.8 21L6.6 17L4.8 13L8.8 11.2L9 6.8L13.4 7.5L16 4Z"
        fill={active ? star : 'currentColor'}
      />
      <circle cx="16" cy="17" r="4" fill={active ? OBSIDIAN : ON_SURFACE} />
    </Svg>
  )
}
