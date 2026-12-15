import { beforeEach, describe, expect, it } from 'vitest'
import { getDb } from '@/mocks/db'
import { byId } from '@/mocks/domain/base'
import { U } from '@/test/fixtures'
import { cadastros, salvarPermissoes } from './administracao'
import { setSessionUser } from './http'

/*
 * Regras da Administração pela API simulada: proteção da estrutura, dos perfis
 * e dos status do sistema, dependências na inativação, exclusividade do
 * Administrador e registro na Auditoria.
 */

const { departamentos, equipes, perfis, statusDemanda } = cadastros
const db = () => getDb()
const ultimoEvento = () => db().eventos.at(-1)

beforeEach(() => {
  setSessionUser(U.renata)
})

describe('Acesso exclusivo do Administrador', () => {
  it.each([
    ['Gerente', U.helena],
    ['Supervisor', U.bruno],
    ['Atendente de Triagem', U.lucas],
  ])('%s é recusado em todas as operações, sem gravar eventos', async (_, id) => {
    const antes = db().eventos.length
    setSessionUser(id)
    const recusa = { status: 403 }
    for (const cadastro of Object.values(cadastros)) {
      await expect(cadastro.criar({ nome: 'X' })).rejects.toMatchObject(recusa)
      await expect(cadastro.editar({ id: 3, nome: 'X' })).rejects.toMatchObject(recusa)
      await expect(cadastro.inativar(3)).rejects.toMatchObject(recusa)
      await expect(cadastro.reativar(3)).rejects.toMatchObject(recusa)
    }
    await expect(salvarPermissoes({ id: 3, permissoes: [] })).rejects.toMatchObject(recusa)
    expect(db().eventos).toHaveLength(antes)
  })
})

describe('Estrutura protegida', () => {
  it('Central de Triagem não é editada nem inativada', async () => {
    const recusa = { status: 409, codigo: 'ESTRUTURA_PROTEGIDA' }
    await expect(departamentos.editar({ id: 1, nome: 'Outra' })).rejects.toMatchObject(recusa)
    await expect(departamentos.inativar(1)).rejects.toMatchObject(recusa)
    expect(byId(db(), 'departamentos', 1)).toMatchObject({
      nome: 'Central de Triagem',
      ativo: true,
    })
  })

  it('as três equipes padrão não são editadas nem inativadas, e a Central não recebe outras', async () => {
    const recusa = { status: 409, codigo: 'ESTRUTURA_PROTEGIDA' }
    const padrao = db().equipes.filter((e) => e.padrao)
    expect(padrao.map((e) => e.nome)).toEqual(['Triagem', 'Validação', 'Vencimento'])
    for (const { id_equipe: id } of padrao) {
      await expect(equipes.editar({ id, nome: 'Outra' })).rejects.toMatchObject(recusa)
      await expect(equipes.inativar(id)).rejects.toMatchObject(recusa)
    }
    await expect(
      equipes.criar({ nome: 'Quarta equipe', id_departamento: 1 }),
    ).rejects.toMatchObject(recusa)
    await expect(
      equipes.editar({ id: 7, nome: 'Acessos e Permissões', id_departamento: 1 }),
    ).rejects.toMatchObject(recusa)
  })
})

describe('Departamentos e Equipes', () => {
  it('cadastra, edita, inativa e reativa, com um evento por alteração', async () => {
    const antes = db().eventos.length
    const depto = await departamentos.criar({ nome: '  Recursos   Humanos ' })
    expect(depto).toMatchObject({ nome: 'Recursos Humanos', padrao: false, ativo: true })
    expect(depto).toMatchObject({ equipes: [], supervisores: [] })

    const equipe = await equipes.criar({ nome: 'Folha', id_departamento: depto.id_departamento })
    expect(equipe).toMatchObject({ membros: [], supervisores: [], limite_demandas_simultaneas: 5 })

    // O departamento só é inativado depois da equipe.
    await expect(departamentos.inativar(depto.id_departamento)).rejects.toMatchObject({
      codigo: 'DEPENDENCIAS_ATIVAS',
      message: expect.stringContaining('1 equipe ativa (Folha)'),
    })
    await equipes.inativar(equipe.id_equipe)
    await departamentos.inativar(depto.id_departamento)
    await expect(equipes.reativar(equipe.id_equipe)).rejects.toMatchObject({
      codigo: 'DEPARTAMENTO_INATIVO',
    })
    await departamentos.reativar(depto.id_departamento)
    await equipes.reativar(equipe.id_equipe)
    await equipes.editar({ id: equipe.id_equipe, nome: 'Folha e Ponto' })

    expect(
      db()
        .eventos.slice(antes)
        .map((e) => e.tipo),
    ).toEqual([
      'DEPARTAMENTO_CADASTRADO',
      'EQUIPE_CADASTRADA',
      'EQUIPE_INATIVADA',
      'DEPARTAMENTO_INATIVADO',
      'DEPARTAMENTO_REATIVADO',
      'EQUIPE_REATIVADA',
      'EQUIPE_EDITADA',
    ])
    expect(ultimoEvento()).toMatchObject({
      id_usuario: U.renata,
      modulo: 'estrutura-organizacional',
      metadados: {
        valoresAnteriores: { Nome: 'Folha' },
        valoresNovos: { Nome: 'Folha e Ponto' },
        origemOperacao: 'Administração › Equipes',
      },
    })
  })

  it('equipe com vínculos não é inativada e a recusa lista as dependências', async () => {
    await expect(equipes.inativar(3)).rejects.toMatchObject({
      status: 409,
      codigo: 'DEPENDENCIAS_ATIVAS',
      message: expect.stringMatching(
        /Demandas? ativas?.*1 membro alocado.*1 supervisor vinculado.*subcategorias? atendidas?/,
      ),
    })
    expect(byId(db(), 'equipes', 3).ativo).toBe(true)
  })

  it('equipe com Demandas ativas não muda de departamento, mas pode ser renomeada', async () => {
    await expect(
      equipes.editar({ id: 3, nome: 'Infraestrutura & Redes', id_departamento: 3 }),
    ).rejects.toMatchObject({ codigo: 'DEMANDAS_ATIVAS' })
    expect(byId(db(), 'equipes', 3).id_departamento).toBe(2)
    await equipes.editar({ id: 3, nome: 'Redes', id_departamento: 2 })
    expect(byId(db(), 'equipes', 3).nome).toBe('Redes')
  })

  it('nomes vazios e repetidos são recusados, sem diferenciar acentos e maiúsculas', async () => {
    await expect(departamentos.criar({ nome: '  ' })).rejects.toMatchObject({ status: 422 })
    await expect(departamentos.criar({ nome: 'central de TRIAGEM' })).rejects.toMatchObject({
      codigo: 'NOME_EM_USO',
    })
    await expect(equipes.criar({ nome: 'validacao', id_departamento: 2 })).rejects.toMatchObject({
      codigo: 'NOME_EM_USO',
    })
  })

  it('salvar sem mudanças não grava evento', async () => {
    const antes = db().eventos.length
    await departamentos.editar({ id: 2, nome: 'Tecnologia da Informação' })
    expect(db().eventos).toHaveLength(antes)
  })
})

describe('Perfis de Acesso', () => {
  it('Administrador, Gerente e Atendente de Triagem são protegidos', async () => {
    const protegidos = db().perfisAcesso.filter((p) => p.protegido)
    expect(protegidos.map((p) => p.codigo)).toEqual(['administrador', 'gerente', 'triagem'])
    const recusa = { status: 409, codigo: 'PERFIL_PROTEGIDO' }
    for (const { id_perfil_acesso: id, permissoes } of protegidos) {
      await expect(perfis.editar({ id, nome: 'Outro' })).rejects.toMatchObject(recusa)
      await expect(perfis.inativar(id)).rejects.toMatchObject(recusa)
      await expect(salvarPermissoes({ id, permissoes: [] })).rejects.toMatchObject(recusa)
      expect(byId(db(), 'perfisAcesso', id).permissoes).toEqual(permissoes)
    }
  })

  it('perfil personalizado recebe permissões, menos as exclusivas do Administrador', async () => {
    const perfil = await perfis.criar({ nome: 'Auditor externo', descricao: 'Somente consulta.' })
    const id = perfil.id_perfil_acesso
    expect(perfil).toMatchObject({ protegido: false, personalizado: true, permissoes: [] })

    await salvarPermissoes({ id, permissoes: ['CON_DEMANDAS_VIEW', 'VIS_GERAL_VIEW'] })
    expect(byId(db(), 'perfisAcesso', id).permissoes).toEqual([
      'VIS_GERAL_VIEW',
      'CON_DEMANDAS_VIEW',
    ])
    expect(ultimoEvento()).toMatchObject({
      tipo: 'PERMISSOES_ALTERADAS',
      metadados: {
        valoresNovos: { 'Permissões concedidas': 'Acessar a Visão Geral, Consultar Demandas' },
      },
    })
    await expect(
      salvarPermissoes({ id, permissoes: ['ADM_USUARIOS_MANAGE'] }),
    ).rejects.toMatchObject({ codigo: 'MODULO_EXCLUSIVO' })
    await expect(salvarPermissoes({ id, permissoes: ['INEXISTENTE'] })).rejects.toMatchObject({
      status: 422,
    })

    await perfis.inativar(id)
    expect(byId(db(), 'perfisAcesso', id).ativo).toBe(false)
    await perfis.reativar(id)
    expect(byId(db(), 'perfisAcesso', id).ativo).toBe(true)
  })

  it('perfil com contas ativas não é inativado', async () => {
    await expect(perfis.inativar(3)).rejects.toMatchObject({
      codigo: 'DEPENDENCIAS_ATIVAS',
      message: expect.stringContaining('3 contas ativas vinculadas'),
    })
  })
})

describe('Status de Demanda', () => {
  it('os 6 nativos e os 2 automáticos são protegidos', async () => {
    const porOrigem = (origem) => db().statusDemanda.filter((s) => s.origem === origem)
    expect(porOrigem('nativo')).toHaveLength(6)
    expect(porOrigem('automatico').map((s) => s.codigo)).toEqual(['cancelado', 'vencida'])
    const recusa = { status: 409, codigo: 'STATUS_PROTEGIDO' }
    for (const { id_status_demanda: id } of db().statusDemanda) {
      await expect(statusDemanda.editar({ id, nome: 'Outro' })).rejects.toMatchObject(recusa)
      await expect(statusDemanda.inativar(id)).rejects.toMatchObject(recusa)
    }
  })

  it('personalizado com Demandas ativas não é inativado; sem elas, é inativado e reativado', async () => {
    const { id_status_demanda: id } = await statusDemanda.criar({ nome: 'Aguardando fornecedor' })
    const demanda = db().demandas.find(
      (d) => !byId(db(), 'statusDemanda', d.id_status_demanda).finalizador,
    )
    const original = demanda.id_status_demanda
    demanda.id_status_demanda = id
    await expect(statusDemanda.inativar(id)).rejects.toMatchObject({
      codigo: 'DEPENDENCIAS_ATIVAS',
      message: expect.stringContaining('1 Demanda ativa'),
    })
    demanda.id_status_demanda = original
    expect(await statusDemanda.inativar(id)).toMatchObject({ ativo: false, finalizador: false })
    expect(await statusDemanda.reativar(id)).toMatchObject({ ativo: true })
  })

  it('não repete nomes internos nem rótulos oficiais', async () => {
    for (const nome of ['Pendente', 'em validacao', 'Validada', 'Para retomada']) {
      await expect(statusDemanda.criar({ nome })).rejects.toMatchObject({ codigo: 'NOME_EM_USO' })
    }
  })
})
