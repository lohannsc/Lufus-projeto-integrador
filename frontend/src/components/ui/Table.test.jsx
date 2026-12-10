// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Table, TBody, TD, TH, THead, TR } from './Table'

/*
 * Tabela compartilhada (Etapas 1 e 3 da adaptação visual): coluna de ações
 * marcada para ficar fixa à direita e modo empilhado para o celular.
 */
afterEach(cleanup)

function Exemplo({ empilhar }) {
  return (
    <Table empilhar={empilhar}>
      <THead>
        <tr>
          <TH>Equipe</TH>
          <TH>Vencidas</TH>
          <TH align="right">Ações</TH>
        </tr>
      </THead>
      <TBody>
        <TR>
          <TD>Infraestrutura</TD>
          <TD rotulo="Vencidas">1</TD>
          <TD rotulo="Ações" align="right">
            <button type="button">Abrir</button>
          </TD>
        </TR>
      </TBody>
    </Table>
  )
}

describe('Table', () => {
  it('marca a coluna "Ações" para ficar fixa e não altera as demais', () => {
    render(<Exemplo />)
    expect(screen.getByRole('columnheader', { name: 'Ações' }).dataset.acoes).toBe('true')
    expect(screen.getByRole('columnheader', { name: 'Equipe' }).dataset.acoes).toBeUndefined()
    expect(screen.getByRole('table').parentElement.hasAttribute('data-empilhar')).toBe(false)
  })

  it('no modo empilhado, cada célula leva o nome da coluna e nada é omitido', () => {
    render(<Exemplo empilhar />)
    const tabela = screen.getByRole('table')
    expect(tabela.parentElement.hasAttribute('data-empilhar')).toBe(true)
    expect(screen.getByRole('cell', { name: '1' }).dataset.rotulo).toBe('Vencidas')
    // Cabeçalho continua no documento (leitores de tela) e a ação continua acessível.
    expect(screen.getAllByRole('columnheader')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Abrir' })).toBeTruthy()
  })
})
