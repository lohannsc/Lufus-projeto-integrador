import { Link } from 'react-router'
import { BrandHero, BrandInlineLockup } from '@/components/brand/BrandLogo'
import EclipseCanvas from '@/components/layout/EclipseCanvas'
import Icon from '@/components/ui/Icon'
import { PATHS } from '@/app/paths'
import { cn } from '@/lib/cn'

/**
 * Estrutura das telas de autenticação (telas 1 a 4): painel translúcido com
 * o formulário à esquerda e painel claro à direita (marca ou ilustração).
 */
export default function AuthLayout({ title, label, aside, compact = false, children }) {
  return (
    <EclipseCanvas className="text-dark-on-surface">
      <title>{`${title} · Lufus Helpdesk`}</title>
      <main className="relative z-10 flex min-h-screen w-full items-center justify-center px-gutter-lg py-section">
        <section
          aria-label={label}
          className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-xl luminous-ring-frame shadow-2xl lg:grid-cols-12"
        >
          <div
            className={cn(
              'flex flex-col items-center justify-center px-8 lg:col-span-7',
              compact ? 'py-10' : 'py-14',
            )}
          >
            <div className="flex w-full max-w-xs flex-col items-center">{children}</div>
          </div>
          {aside}
        </section>
      </main>
    </EclipseCanvas>
  )
}

/**
 * Painel direito do login: logo e nome sobre fundo alabastro.
 * Abaixo de `lg` a identidade aparece primeiro e o formulário logo abaixo (VIS-01).
 */
export function BrandAside() {
  return (
    <div className="order-first flex min-h-[260px] flex-col items-center justify-center gap-5 rounded-xl bg-eclipse-alabaster p-8 text-center text-light-on-surface sm:min-h-[320px] lg:order-none lg:col-span-5 lg:min-h-[440px] lg:p-10">
      <BrandHero />
    </div>
  )
}

/**
 * Painel direito das demais telas: marca, ilustração, título e orientação. Abaixo de
 * `lg` o painel claro fica no topo e o formulário escuro na base.
 */
export function GuidanceAside({ illustration, title, children, width = 'max-w-[230px]' }) {
  return (
    <div className="order-first flex min-h-[260px] flex-col items-center justify-center rounded-xl bg-light-surface-container-lowest p-8 text-center text-light-on-surface sm:min-h-[320px] lg:order-none lg:col-span-5 lg:min-h-[440px] lg:p-10">
      <BrandInlineLockup />
      <div className="my-4 flex flex-col items-center gap-gutter-lg lg:my-8">
        <div className="relative flex h-28 w-36 items-center justify-center" aria-hidden="true">
          {illustration}
        </div>
        <div className={cn('flex flex-col gap-gutter-xs', width)}>
          <h2 className="font-body text-title-md text-light-on-surface">{title}</h2>
          <p className="font-body text-body-sm text-pretty text-light-on-surface-variant">
            {children}
          </p>
        </div>
      </div>
    </div>
  )
}

/** "Voltar para o login". */
export function BackToLogin({ className }) {
  return (
    <Link
      to={PATHS.login}
      className={cn(
        'inline-flex items-center gap-2 rounded-sm font-label text-label-md leading-none font-semibold text-white/80 hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none',
        className,
      )}
    >
      <Icon name="arrow_back" size={18} />
      <span>Voltar para o login</span>
    </Link>
  )
}

// Ilustrações dos protótipos (cores fixas dos SVGs originais).
const nuvem =
  'M36 78h68c12.15 0 22-9.85 22-22 0-11.24-8.43-20.51-19.32-21.84C103.5 19.6 90.6 9 75 9c-16.84 0-30.72 12.66-32.72 28.98C31.02 39.8 22 49.64 22 61.5 22 70.61 28.27 78 36 78Z'

function Svg({ children }) {
  return (
    <svg
      viewBox="0 0 140 100"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={nuvem} fill="#E6F6F7" />
      {children}
    </svg>
  )
}

export const IlustracaoAtivacao = () => (
  <Svg>
    <circle cx="70" cy="48" r="22" fill="#188E98" />
    <path
      d="M62 48l5.5 5.5L79 42"
      stroke="#FFFFFF"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="96" cy="64" r="9" fill="#72D5E0" />
  </Svg>
)

export const IlustracaoEmail = () => (
  <Svg>
    <rect x="40" y="34" width="60" height="42" rx="8" fill="#188E98" />
    <path
      d="M44 40l26 18 26-18"
      stroke="#FFFFFF"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="96" cy="36" r="10" fill="#72D5E0" />
    <path d="M92 36h8M96 32v8" stroke="#141016" strokeWidth="2" strokeLinecap="round" />
  </Svg>
)

export const IlustracaoCadeado = () => (
  <Svg>
    <rect x="48" y="42" width="44" height="36" rx="8" fill="#188E98" />
    <path
      d="M58 42V32c0-6.63 5.37-12 12-12s12 5.37 12 12v10"
      stroke="#72D5E0"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <circle cx="70" cy="60" r="5" fill="#FFFFFF" />
  </Svg>
)
