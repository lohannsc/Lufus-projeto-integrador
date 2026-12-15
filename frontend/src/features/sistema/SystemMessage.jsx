import { Link } from 'react-router'
import { BrandInlineLockup } from '@/components/brand/BrandLogo'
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
 * - `description`: frase, ou lista de frases (uma por linha).
 * - `marca`: exibe a logo no topo do painel branco (tela 7; as demais não a exibem).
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
  marca = false,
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
            'grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-xl shadow-2xl lg:grid-cols-12',
            frames[frame],
          )}
        >
          <div className="flex min-h-[220px] flex-col items-center justify-center px-8 py-14 text-center lg:col-span-5 lg:min-h-[440px]">
            <div className="flex max-w-xs flex-col items-center gap-4">
              <span
                className={cn(
                  'font-label text-label-sm font-semibold uppercase',
                  eyebrowTones[eyebrowTone],
                )}
              >
                {eyebrow}
              </span>
              <h1 className="text-center font-headline text-headline-auth text-balance text-white">
                {title}
              </h1>
            </div>
          </div>

          <div
            className={cn(
              // Abaixo de `lg`: painel claro no topo e painel escuro na base.
              'relative order-first flex min-h-[320px] flex-col items-center rounded-xl bg-light-surface-container-lowest p-8 text-center text-light-on-surface lg:order-none lg:col-span-7 lg:min-h-[440px] lg:p-10',
              'justify-center',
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

            {marca && <BrandInlineLockup />}
            <div className="my-6 flex flex-col items-center gap-gutter-lg">
              <div
                className={cn(
                  'flex h-24 w-24 items-center justify-center rounded-full shadow-sm',
                  iconTones[iconTone],
                )}
              >
                <Icon name={icon} size={44} />
              </div>
              <div className="flex w-full max-w-[560px] flex-col gap-gutter-sm">
                <h2 className="font-headline text-headline-sm text-light-on-surface">{heading}</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {/* Uma frase por linha; em telas estreitas a frase ainda pode quebrar. */}
                  {[description].flat().map((frase, i, todas) => (
                    <span key={frase} className="block">
                      {i < todas.length - 1 ? `${frase} ` : frase}
                    </span>
                  ))}
                </p>
              </div>
              {action}
            </div>
          </div>
        </section>
      </main>
    </EclipseCanvas>
  )
}
