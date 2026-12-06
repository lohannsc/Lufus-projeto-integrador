import { Link } from 'react-router'
import { BrandMark } from '@/components/brand/BrandLogo'
import EclipseCanvas from '@/components/layout/EclipseCanvas'
import Icon from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

const iconTones = {
  error: 'bg-light-error-container text-light-on-error-container',
  secondary: 'bg-light-secondary-container text-light-on-secondary-container',
  warning: 'bg-light-warning-container text-light-on-warning-container',
}

// Cada página de sistema tem fundo e moldura próprios nos protótipos.
const frames = {
  soft: 'luminous-ring-frame-soft', // tela 5
  teal: 'luminous-ring-frame-teal', // tela 6
  amber: 'luminous-ring-frame-amber', // tela 7
}

const eyebrowTones = {
  amber: 'text-eclipse-amber',
  secondary: 'text-dark-secondary',
}

/**
 * Estrutura comum das páginas de sistema (telas 5, 6 e 7): painel translúcido
 * com código e título à esquerda e cartão branco explicativo à direita.
 *
 * - `close`: { to, label } — botão de fechar no canto do cartão (telas 5 e 6).
 * - `canvas`: variação do fundo Eclipse (default | teal | amber).
 * - `frame`: variação da moldura luminosa (soft | teal | amber).
 * - `brand`: exibe a marca no topo do cartão e o domínio no rodapé (tela 7).
 * - `action`: elemento exibido abaixo da descrição (tela 7: voltar ao login).
 */
export default function SystemMessage({
  label,
  eyebrow,
  eyebrowTone = 'amber',
  title,
  icon,
  iconTone,
  heading,
  description,
  close,
  action,
  brand = false,
  canvas = 'default',
  frame = 'soft',
}) {
  return (
    <EclipseCanvas variant={canvas} className="text-dark-on-surface">
      <title>{`${title} · Lufus Helpdesk`}</title>
      <main className="relative z-10 flex min-h-screen w-full items-center justify-center px-gutter-lg py-section">
        <section
          aria-label={label}
          className={cn(
            'grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-xl shadow-2xl lg:grid-cols-12',
            frames[frame],
          )}
        >
          <div className="flex min-h-[220px] flex-col items-center justify-center px-8 py-14 text-center lg:col-span-7 lg:min-h-[440px]">
            <div className="flex max-w-xs flex-col items-center gap-4">
              <span
                className={cn(
                  'font-mono text-mono-sm tracking-wider uppercase',
                  eyebrowTones[eyebrowTone],
                )}
              >
                {eyebrow}
              </span>
              <h1 className="text-center font-headline text-headline-lg text-balance text-white">
                {title}
              </h1>
            </div>
          </div>

          <div
            className={cn(
              'relative flex min-h-[440px] flex-col items-center rounded-xl bg-light-surface-container-lowest p-10 text-center text-light-on-surface lg:col-span-5',
              brand ? 'justify-between' : 'justify-center',
            )}
          >
            {close && (
              <Link
                to={close.to}
                aria-label={close.label}
                title={close.label}
                className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-light-on-surface-variant transition-colors duration-state-change hover:bg-light-surface-container-low hover:text-light-on-surface focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:outline-none"
              >
                <Icon name="close" />
              </Link>
            )}

            {brand && (
              <div className="flex items-center gap-2.5">
                <BrandMark variant="dark" />
                <span className="font-title text-title-lg text-light-on-surface">
                  Lufus Helpdesk
                </span>
              </div>
            )}

            <div
              className={cn('flex flex-col items-center gap-gutter-lg', brand ? 'my-6' : 'my-4')}
            >
              <div
                className={cn(
                  'flex h-24 w-24 items-center justify-center rounded-full shadow-sm',
                  iconTones[iconTone],
                )}
              >
                <Icon name={icon} size={44} />
              </div>
              <div className="flex max-w-[240px] flex-col gap-gutter-xs">
                <h2 className="font-body text-title-md text-light-on-surface">{heading}</h2>
                <p className="font-body text-body-sm text-pretty text-light-on-surface-variant">
                  {description}
                </p>
              </div>
              {action}
            </div>

            {brand && (
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                lufus.com.br
              </span>
            )}
          </div>
        </section>
      </main>
    </EclipseCanvas>
  )
}
