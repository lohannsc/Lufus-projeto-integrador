import Icon from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/*
 * Indicadores de requisitos de senha, nas três apresentações dos protótipos.
 * Somente apresentação: a avaliação da senha não está implementada. Os
 * componentes recebem o resultado pronto, se houver:
 * - `checks`: { tamanho, maiuscula, numero, simbolo } (booleanos);
 * - `score`: segmentos preenchidos da barra de força (0 a 4).
 * Sem esses valores, todos os requisitos aparecem como pendentes.
 */

/** Primeiro acesso: dois grupos compactos. */
export function CompactRequirements({ checks = {} }) {
  const itens = [
    { id: 'tamanho', ok: checks.tamanho, texto: '8+ caracteres' },
    {
      id: 'composicao',
      ok: checks.maiuscula && checks.numero && checks.simbolo,
      texto: 'Maiúscula, número e símbolo',
    },
  ]
  return (
    <ul className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-label-sm">
      {itens.map((item) => (
        <Requirement
          key={item.id}
          ok={item.ok}
          dark
          compact
          icons={['radio_button_unchecked', 'check_circle']}
        >
          {item.texto}
        </Requirement>
      ))}
    </ul>
  )
}

const ROTULOS_CURTOS = {
  tamanho: '8+ caract.',
  maiuscula: '1 maiúscula',
  numero: '1 número',
  simbolo: '1 símbolo',
}

const ROTULOS = {
  maiuscula: 'Pelo menos 1 letra maiúscula',
  numero: 'Pelo menos 1 número',
  simbolo: 'Pelo menos 1 símbolo',
  tamanho: 'Pelo menos 8 caracteres',
}

const CORES_BARRA = {
  dark: (score) =>
    score <= 1 ? 'bg-dark-error' : score <= 3 ? 'bg-eclipse-amber' : 'bg-eclipse-teal',
  light: (score) =>
    score <= 1 ? 'bg-light-error' : score <= 3 ? 'bg-light-warning' : 'bg-light-success',
}

function StrengthBar({ score, dark }) {
  const cor = CORES_BARRA[dark ? 'dark' : 'light'](score)
  return (
    <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={cn(
            'h-1 rounded-full transition-colors',
            i <= score ? cor : dark ? 'bg-white/15' : 'bg-light-outline-variant/40',
          )}
        />
      ))}
    </div>
  )
}

/** Redefinição: barra de força e requisitos em linha (fundo escuro). */
export function InlineRequirements({ checks = {}, score = 0 }) {
  return (
    <div className="flex flex-col gap-1.5 px-1">
      <StrengthBar score={score} dark />
      <ul className="flex flex-wrap items-center justify-between gap-2 text-label-sm">
        {['tamanho', 'maiuscula', 'numero', 'simbolo'].map((id) => (
          <Requirement key={id} ok={checks[id]} dark compact>
            {ROTULOS_CURTOS[id]}
          </Requirement>
        ))}
      </ul>
    </div>
  )
}

/** Alteração de senha: barra de força e lista "A senha deve conter" (fundo claro). */
export function RequirementsList({ checks = {}, score = 0 }) {
  return (
    <div className="flex flex-col gap-2 pt-1">
      <StrengthBar score={score} />
      <span className="font-body text-body-sm text-light-on-surface-variant">
        A senha deve conter:
      </span>
      <ul className="flex flex-col gap-1">
        {['maiuscula', 'numero', 'simbolo', 'tamanho'].map((id) => (
          <Requirement key={id} ok={checks[id]}>
            {ROTULOS[id]}
          </Requirement>
        ))}
      </ul>
    </div>
  )
}

function Requirement({
  ok,
  dark = false,
  compact = false,
  icons = ['cancel', 'check_circle'],
  children,
}) {
  const tone = dark
    ? ok
      ? 'text-eclipse-teal'
      : 'text-white/65'
    : ok
      ? 'text-light-success'
      : 'text-light-on-surface-variant'
  return (
    <li
      className={cn(
        'inline-flex items-center',
        compact ? 'gap-1' : 'gap-1.5 font-body text-body-sm',
        tone,
      )}
    >
      <Icon name={ok ? icons[1] : icons[0]} size={compact ? 14 : 16} />
      {children}
      <span className="sr-only">{ok ? '(atendido)' : '(pendente)'}</span>
    </li>
  )
}
