import { describe, expect, it } from 'vitest'
import { getDb } from '@/mocks/db'
import { usuarioView } from '@/mocks/domain/views'
import { U } from '@/test/fixtures'
import { vinculosDaSessao } from './vinculos'

/* Vínculos da sessão real com os dados operacionais simulados. */

const semVinculo = { equipes: [], supervisao: { equipes: [], departamentos: [] } }
const contaSimulada = (id) => {
  const db = getDb()
  return usuarioView(
    db,
    db.usuarios.find((u) => u.id_usuario === id),
  )
}

describe('vinculosDaSessao', () => {
  it('associa a equipe real à simulada pelo nome, trocando só os IDs', () => {
    const real = {
      ...semVinculo,
      equipes: [
        {
          id_equipe: 91,
          nome: 'Suporte Interno',
          id_departamento: 40,
          departamento_nome: 'TI (real)',
        },
      ],
    }
    const { equipes } = vinculosDaSessao(real, contaSimulada(U.camila), getDb())
    expect(equipes).toEqual([
      { id_equipe: 5, nome: 'Suporte Interno', id_departamento: 2, departamento_nome: 'TI (real)' },
    ])
  })

  it('sem equipe correspondente, usa o vínculo da conta simulada equivalente', () => {
    const { equipes } = vinculosDaSessao(semVinculo, contaSimulada(U.camila), getDb())
    expect(equipes.map((e) => [e.id_equipe, e.departamento_nome])).toEqual([
      [3, 'Tecnologia da Informação'],
    ])
    const { supervisao } = vinculosDaSessao(semVinculo, contaSimulada(U.bruno), getDb())
    expect(supervisao.equipes.map((e) => e.id_equipe)).toEqual([3])
  })

  it('sem conta simulada, mantém os vínculos reais', () => {
    const real = { ...semVinculo, equipes: [{ id_equipe: 91, nome: 'Outra' }] }
    expect(vinculosDaSessao(real, null, null)).toEqual(real)
  })
})
