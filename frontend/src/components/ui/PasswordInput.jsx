import { useState } from 'react'
import Icon from './Icon'
import Input from './Input'
import { cn } from '@/lib/cn'

/**
 * Campo de senha com o botão de mostrar/ocultar dos protótipos.
 * `toggleLabel`: nome acessível do botão (ex.: "Mostrar ou ocultar nova senha").
 * Os demais atributos vão para o Input (inclusive `variant="dark"`).
 */
export default function PasswordInput({ toggleLabel = 'Mostrar senha', variant, ...props }) {
  const [visible, setVisible] = useState(false)
  const dark = variant === 'dark'

  return (
    <Input
      {...props}
      variant={variant}
      type={visible ? 'text' : 'password'}
      endAdornment={
        <button
          type="button"
          aria-label={toggleLabel}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
          className={cn(
            'rounded-full p-1.5 transition-colors duration-state-change ease-state-change focus-visible:ring-2 focus-visible:outline-none',
            dark
              ? 'text-white/65 hover:text-white focus-visible:ring-white/50'
              : 'text-light-on-surface-variant hover:text-light-on-surface focus-visible:ring-light-primary/40',
          )}
        >
          <Icon name={visible ? 'visibility_off' : 'visibility'} size={18} />
        </button>
      }
    />
  )
}
