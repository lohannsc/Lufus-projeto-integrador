// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import Button from './Button'
import Field from './Field'
import Input from './Input'
import Modal from './Modal'
import Select from './Select'
import Textarea from './Textarea'

/*
 * Formulários e modais (Etapa 4 da adaptação visual): a aparência mudou
 * (cantos, título do modal, rodapé), mas estados e comportamento continuam.
 */
afterEach(cleanup)

describe('Campos', () => {
  it('mantêm rótulo, erro associado e estado inválido', () => {
    render(
      <Field label="Título" error="Informe o título." required>
        {({ id, describedBy, invalid }) => (
          <Input id={id} aria-describedby={describedBy} invalid={invalid} />
        )}
      </Field>,
    )
    const campo = screen.getByLabelText(/Título/)
    expect(campo.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(campo.getAttribute('aria-describedby')).textContent).toBe(
      'Informe o título.',
    )
  })

  it('Input, Select e Textarea têm cantos arredondados e o mesmo corpo de texto', () => {
    render(
      <>
        <Input aria-label="Nome" />
        <Select aria-label="Status" options={[{ value: 'a', label: 'Ativo' }]} />
        <Textarea aria-label="Descrição" />
      </>,
    )
    for (const nome of ['Nome', 'Status', 'Descrição']) {
      const el = screen.getByLabelText(nome)
      expect(el.className).toContain('rounded-sm')
      expect(el.className).toContain('text-body-md')
    }
  })
})

describe('Modal', () => {
  it('tem título como H2, rodapé de ações e fecha com Esc', () => {
    const fechar = vi.fn()
    render(
      <Modal
        open
        onClose={fechar}
        title="Nova demanda"
        description="Classifique a necessidade."
        footer={<Button>Criar</Button>}
      >
        <Input aria-label="Título da demanda" />
      </Modal>,
    )
    const dialogo = screen.getByRole('dialog', { name: 'Nova demanda' })
    expect(screen.getByRole('heading', { level: 2, name: 'Nova demanda' })).toBeTruthy()
    expect(dialogo.getAttribute('aria-describedby')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Criar' })).toBeTruthy()
    // Foco inicial no primeiro controle do conteúdo.
    expect(document.activeElement).toBe(screen.getByLabelText('Título da demanda'))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(fechar).toHaveBeenCalledTimes(1)
  })
})
