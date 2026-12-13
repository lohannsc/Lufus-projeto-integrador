import { describe, expect, it } from 'vitest'
import { getDb } from '@/mocks/db'
import { byId } from '@/mocks/domain/base'
import { alocarUsuario } from '@/mocks/domain/usuarios'
import { AGORA, U } from '@/test/fixtures'
import * as demandas from './demandas'
import { ApiError, setSessionUser } from './http'
import * as organizacao from './organizacao'

/*
 * Administração de usuários (IS-11) e Alocação pelo Gerente (IS-12 + IS-6),
 * pela API simulada (cliente HTTP real + handlers do MSW).
 */

const como = (idUsuario) => setSessionUser(idUsuario)
const db = () => getDb()
const idDemanda = (numero) => db().demandas.find((d) => d.numero_demanda === numero).id_demanda
const vigentes = (colecao, idUsuario) =>
  db()[colecao].filter((v) => v.id_usuario === idUsuario && v.data_fim_vinculo == null)

async function falha(promise) {
  try {
    await promise
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError)
    return { status: error.status, codigo: error.codigo, mensagem: error.message }
  }
  throw new Error('A operação deveria ter falhado.')
}

describe('Administração de usuários — cadastro (IS-11)', () => {
  it('cria a conta Não alocada, sem perfil definido e com nomeSobrenomeNNN sequencial', async () => {
    como(U.renata)
    const total = db().usuarios.length
    const criado = await organizacao.criarUsuario({
      nome_completo: '  Ana Paula   Ribeiro ',
      email: 'Ana.Ribeiro@empresa.com.br',
    })
    expect(criado).toMatchObject({
      nome_completo: 'Ana Paula Ribeiro',
      username: 'anaRibeiro013',
      email: 'ana.ribeiro@empresa.com.br',
      ativo: true,
      funcao: null,
      perfis: [],
      equipes: [],
      supervisao: { equipes: [], departamentos: [] },
    })
    expect(db().usuarios).toHaveLength(total + 1)
    // Aparece na listagem e nos detalhes.
    expect((await organizacao.listarUsuarios()).map((u) => u.username)).toContain('anaRibeiro013')
    expect((await organizacao.obterUsuario(criado.id_usuario)).email).toBe(
      'ana.ribeiro@empresa.com.br',
    )
  })

  it('remove acentos, nunca reutiliza números (nem de contas inativas) e garante unicidade', async () => {
    como(U.renata)
    // thiagoMendes009 está inativo: o 009 continua reservado.
    const a = await organizacao.criarUsuario({
      nome_completo: 'João Conceição',
      email: 'joao.conceicao@empresa.com.br',
    })
    const b = await organizacao.criarUsuario({
      nome_completo: 'João Conceição',
      email: 'joao.conceicao2@empresa.com.br',
    })
    expect(a.username).toBe('joaoConceicao013')
    expect(b.username).toBe('joaoConceicao014')
    const usernames = db().usuarios.map((u) => u.username)
    expect(new Set(usernames).size).toBe(usernames.length)
    for (const username of usernames) expect(username).toMatch(/^[a-z]+[A-Z][a-zA-Z]*\d{3}$/)

    // Nem a inativação libera o número: o próximo continua a sequência.
    await organizacao.inativarUsuario(b.id_usuario)
    const c = await organizacao.criarUsuario({
      nome_completo: 'Clara Nunes',
      email: 'clara.nunes@empresa.com.br',
    })
    expect(c.username).toBe('claraNunes015')
  })

  it('valida nome completo e e-mail, inclusive e-mail em uso', async () => {
    como(U.renata)
    expect(
      await falha(organizacao.criarUsuario({ nome_completo: 'Ana', email: 'ana@empresa.com.br' })),
    ).toMatchObject({ status: 422, mensagem: 'Informe nome e sobrenome.' })
    expect(
      await falha(organizacao.criarUsuario({ nome_completo: 'Ana Souza', email: 'ana' })),
    ).toMatchObject({ status: 422, mensagem: 'Informe um e-mail válido.' })
    expect(
      await falha(
        organizacao.criarUsuario({
          nome_completo: 'Camila Outra',
          email: 'CAMILA.DUARTE@empresa.com.br',
        }),
      ),
    ).toMatchObject({ status: 409, codigo: 'EMAIL_EM_USO' })
  })

  it('apenas o Administrador administra contas', async () => {
    for (const id of [U.helena, U.bruno, U.camila]) {
      como(id)
      expect(
        (await falha(organizacao.criarUsuario({ nome_completo: 'X Y', email: 'x.y@e.com' })))
          .status,
      ).toBe(403)
      expect((await falha(organizacao.inativarUsuario(U.beatriz))).status).toBe(403)
      expect((await falha(organizacao.reativarUsuario(U.thiago))).status).toBe(403)
      expect(
        (
          await falha(
            organizacao.editarUsuario(U.beatriz, { nome_completo: 'X Y', email: 'x.y@e.com' }),
          )
        ).status,
      ).toBe(403)
    }
  })
})

describe('Administração de usuários — edição, inativação e reativação (IS-11)', () => {
  it('edição básica altera nome e e-mail, sem mudar o nome de usuário', async () => {
    como(U.renata)
    const editado = await organizacao.editarUsuario(U.beatriz, {
      nome_completo: 'Beatriz Costa Lima',
      email: 'beatriz.lima@empresa.com.br',
    })
    expect(editado).toMatchObject({
      nome_completo: 'Beatriz Costa Lima',
      email: 'beatriz.lima@empresa.com.br',
      username: 'beatrizCosta006',
      perfis: [{ codigo: 'tecnico' }],
    })
    expect(
      (
        await falha(
          organizacao.editarUsuario(U.beatriz, {
            nome_completo: 'Beatriz Costa',
            email: 'camila.duarte@empresa.com.br',
          }),
        )
      ).codigo,
    ).toBe('EMAIL_EM_USO')
  })

  it('inativação é bloqueada com Demandas ativas e nada é alterado', async () => {
    como(U.renata)
    const r = await falha(organizacao.inativarUsuario(U.camila))
    expect(r).toMatchObject({ status: 409, codigo: 'DEMANDAS_ATIVAS' })
    expect(r.mensagem).toContain('Camila Duarte tem 4 Demandas ativas atribuídas')
    const camila = byId(db(), 'usuarios', U.camila)
    expect(camila.ativo).toBe(true)
    expect(vigentes('equipeAtendentes', U.camila)).toHaveLength(1)
  })

  it('inativação permitida encerra vínculos sem excluir conta nem histórico', async () => {
    como(U.renata)
    const vinculosAntes = db().equipeAtendentes.filter((v) => v.id_usuario === U.paulo).length
    const historico = db().historicoFluxo.length
    const usuarios = db().usuarios.length
    const inativo = await organizacao.inativarUsuario(U.paulo)
    expect(inativo).toMatchObject({ ativo: false, equipes: [] })
    expect(db().usuarios).toHaveLength(usuarios)
    // Vínculo encerrado (data de fim), não apagado.
    const vinculos = db().equipeAtendentes.filter((v) => v.id_usuario === U.paulo)
    expect(vinculos).toHaveLength(vinculosAntes)
    expect(vinculos.every((v) => v.data_fim_vinculo != null)).toBe(true)
    expect(db().historicoFluxo).toHaveLength(historico)
    expect((await falha(organizacao.inativarUsuario(U.paulo))).codigo).toBe('CONTA_INATIVA')
  })

  it('reativação devolve a conta sem função e sem vínculos, mantendo perfil e identificador', async () => {
    como(U.renata)
    const antes = byId(db(), 'usuarios', U.paulo)
    const perfis = [...antes.ids_perfil_acesso]
    await organizacao.inativarUsuario(U.paulo)
    const reativado = await organizacao.reativarUsuario(U.paulo)
    expect(reativado).toMatchObject({
      ativo: true,
      username: 'pauloHenrique010',
      funcao: null,
      equipes: [],
      supervisao: { equipes: [], departamentos: [] },
    })
    expect(byId(db(), 'usuarios', U.paulo).ids_perfil_acesso).toEqual(perfis)
    // Os vínculos anteriores continuam encerrados (não são restaurados).
    expect(vigentes('equipeAtendentes', U.paulo)).toEqual([])
    expect((await falha(organizacao.reativarUsuario(U.paulo))).codigo).toBe('CONTA_ATIVA')

    // Seed: Thiago (inativo) volta sem função.
    expect((await organizacao.reativarUsuario(U.thiago)).funcao).toBeNull()
  })
})

describe('Alocação pelo Gerente (IS-12)', () => {
  it('Alocar função: Técnico em uma Equipe técnica, com vínculo novo', async () => {
    como(U.helena)
    const { usuario, desatribuidas } = await organizacao.alocarUsuario(U.beatriz, {
      funcao: 'tecnico',
      id_equipe: 4,
    })
    expect(desatribuidas).toEqual([])
    expect(usuario).toMatchObject({
      funcao: { codigo: 'tecnico' },
      equipes: [{ id_equipe: 4, nome: 'Suporte Estações de Trabalho' }],
    })
    expect(vigentes('equipeAtendentes', U.beatriz)).toHaveLength(1)
  })

  it('Gerente e Administrador não são atribuíveis, mesmo chamando o domínio diretamente', async () => {
    const ctx = { db: db(), usuario: byId(db(), 'usuarios', U.helena), agora: AGORA.toISOString() }
    for (const funcao of ['gerente', 'administrador']) {
      expect(() => alocarUsuario(ctx, U.beatriz, { funcao })).toThrow(
        'Gerente e Administrador não são atribuídos pela Alocação.',
      )
    }
    // Conta sem perfil também não recebe função de Gestão (sem elevação de acesso).
    como(U.renata)
    const nova = await organizacao.criarUsuario({
      nome_completo: 'Nova Conta',
      email: 'nova.conta@empresa.com.br',
    })
    como(U.helena)
    expect(
      await falha(organizacao.alocarUsuario(nova.id_usuario, { funcao: 'gerente' })),
    ).toMatchObject({ status: 409, codigo: 'FUNCAO_NAO_ATRIBUIVEL' })
    // A função de Gestão já existente também não é alterada pela Alocação.
    expect(
      await falha(organizacao.alocarUsuario(U.renata, { funcao: 'tecnico', id_equipe: 4 })),
    ).toMatchObject({ status: 409 })
    expect(byId(db(), 'usuarios', U.renata).id_funcao_operacional).toBe(1)
    expect(byId(db(), 'usuarios', nova.id_usuario).id_funcao_operacional).toBeNull()
  })

  it('perfil de acesso incompatível com a função bloqueia a alocação, sem alterar nada', async () => {
    como(U.helena)
    // Beatriz tem perfil Atendente Técnico.
    for (const dados of [
      { funcao: 'triagem', id_equipe: 1 },
      { funcao: 'supervisor', ids_equipes_supervisao: [4] },
    ]) {
      expect(await falha(organizacao.alocarUsuario(U.beatriz, dados))).toMatchObject({
        status: 409,
        codigo: 'PERFIL_INCOMPATIVEL',
      })
    }
    // Camila (perfil Técnico) não muda para Triagem: nenhuma Demanda é desatribuída.
    const r = await falha(organizacao.alocarUsuario(U.camila, { funcao: 'triagem', id_equipe: 1 }))
    expect(r.mensagem).toContain('não corresponde ao perfil de acesso de Camila Duarte')
    expect(byId(db(), 'usuarios', U.beatriz).id_funcao_operacional).toBeNull()
    expect(byId(db(), 'usuarios', U.camila).id_funcao_operacional).toBe(4)
    expect(db().demandas.filter((d) => d.id_usuario_responsavel === U.camila)).not.toHaveLength(0)
  })

  it('conta sem perfil recebe função operacional básica', async () => {
    como(U.renata)
    const nova = await organizacao.criarUsuario({
      nome_completo: 'Sem Perfil',
      email: 'sem.perfil@empresa.com.br',
    })
    como(U.helena)
    const { usuario } = await organizacao.alocarUsuario(nova.id_usuario, {
      funcao: 'triagem',
      id_equipe: 1,
    })
    expect(usuario).toMatchObject({ perfis: [], funcao: { codigo: 'triagem' } })
  })

  it('valida Equipe técnica, Equipe da Central e escopo de Supervisor em um único nível', async () => {
    como(U.helena)
    expect(
      (await falha(organizacao.alocarUsuario(U.beatriz, { funcao: 'tecnico' }))).mensagem,
    ).toBe('O Atendente Técnico precisa de uma Equipe.')
    expect(
      (await falha(organizacao.alocarUsuario(U.beatriz, { funcao: 'tecnico', id_equipe: 1 })))
        .mensagem,
    ).toContain('Equipe técnica')
    expect(
      (await falha(organizacao.alocarUsuario(U.lucas, { funcao: 'triagem', id_equipe: 3 })))
        .mensagem,
    ).toContain('Central de Atendimento')
    expect(
      (
        await falha(
          organizacao.alocarUsuario(U.bruno, {
            funcao: 'supervisor',
            ids_equipes_supervisao: [3],
            ids_departamentos_supervisao: [2],
          }),
        )
      ).mensagem,
    ).toContain('único nível')
    expect(
      (await falha(organizacao.alocarUsuario(U.bruno, { funcao: 'supervisor' }))).mensagem,
    ).toContain('escopo de supervisão')
    expect((await falha(organizacao.alocarUsuario(U.beatriz, { funcao: 'xyz' }))).status).toBe(422)
    // Nada foi gravado.
    expect(byId(db(), 'usuarios', U.beatriz).id_funcao_operacional).toBeNull()
    expect(vigentes('equipeAtendentes', U.beatriz)).toEqual([])
  })

  it('Supervisor com vários vínculos no mesmo nível; trocar o nível encerra os anteriores', async () => {
    como(U.helena)
    const { usuario } = await organizacao.alocarUsuario(U.bruno, {
      funcao: 'supervisor',
      ids_equipes_supervisao: [3, 4],
    })
    expect(usuario.supervisao.equipes.map((e) => e.id_equipe).sort()).toEqual([3, 4])

    const depois = await organizacao.alocarUsuario(U.bruno, {
      funcao: 'supervisor',
      ids_departamentos_supervisao: [3],
    })
    expect(depois.usuario.supervisao).toMatchObject({
      equipes: [],
      departamentos: [{ id_departamento: 3 }],
    })
    const encerrados = db().equipeSupervisores.filter((v) => v.id_usuario === U.bruno)
    expect(encerrados).toHaveLength(2)
    expect(encerrados.every((v) => v.data_fim_vinculo != null)).toBe(true)
  })

  it('movimentar o atendente para outra Equipe mantendo a função depende de decisão (RN §9.1)', async () => {
    como(U.helena)
    const r = await falha(organizacao.alocarUsuario(U.paulo, { funcao: 'tecnico', id_equipe: 5 }))
    expect(r).toMatchObject({ status: 409, codigo: 'MOVIMENTACAO_PENDENTE' })
    // Mesma Equipe: Editar alocação é aceito sem mudanças.
    const { usuario } = await organizacao.alocarUsuario(U.paulo, {
      funcao: 'tecnico',
      id_equipe: vigentes('equipeAtendentes', U.paulo)[0].id_equipe,
    })
    expect(usuario.equipes).toHaveLength(1)
  })

  it('apenas o Gerente aloca; contas inativas não são alocadas', async () => {
    for (const id of [U.renata, U.bruno, U.carlos, U.lucas, U.camila]) {
      como(id)
      expect(
        (await falha(organizacao.alocarUsuario(U.beatriz, { funcao: 'tecnico', id_equipe: 4 })))
          .status,
      ).toBe(403)
    }
    como(U.helena)
    expect(
      (await falha(organizacao.alocarUsuario(U.thiago, { funcao: 'tecnico', id_equipe: 4 })))
        .codigo,
    ).toBe('CONTA_INATIVA')
  })
})

/*
 * Mudança de função entre funções básicas exige perfil compatível com a nova
 * função. Contas com mais de um perfil (ids_perfil_acesso é uma lista no
 * modelo) e contas sem perfil são os casos em que a função muda.
 */
const comPerfis = (idUsuario, ...idsPerfil) => {
  byId(db(), 'usuarios', idUsuario).ids_perfil_acesso = idsPerfil
}
const PERFIL = { supervisor: 3, tecnico: 4, triagem: 5 }

describe('Mudança de função pela Alocação (IS-12 + IS-6)', () => {
  it('Técnico para Triagem: Demandas desatribuídas pela regra existente; em validação preservadas', async () => {
    comPerfis(U.camila, PERFIL.tecnico, PERFIL.triagem)
    como(U.helena)
    const historicoAntes = db().historicoFluxo.length
    const atribuicoesAntes = db().atribuicoesDemanda.map((a) => ({ ...a }))
    const { usuario, desatribuidas } = await organizacao.alocarUsuario(U.camila, {
      funcao: 'triagem',
      id_equipe: 1,
    })
    expect(desatribuidas.sort()).toEqual(['DM-7799', 'DM-7811', 'DM-7814', 'DM-7815'])
    expect(usuario).toMatchObject({ funcao: { codigo: 'triagem' }, equipes: [{ id_equipe: 1 }] })

    const validacao = await demandas.obterDemanda(idDemanda(7799))
    expect(validacao).toMatchObject({
      status: { codigo: 'aguardando-validacao' },
      responsavel: null,
    })
    for (const numero of [7811, 7814, 7815]) {
      expect(await demandas.obterDemanda(idDemanda(numero))).toMatchObject({
        status: { codigo: 'pendente-em-atendimento' },
        responsavel: null,
        equipe: { nome: 'Infraestrutura & Redes' },
      })
    }
    // Histórico de responsabilidade: registros anteriores mantidos (só a data de fim
    // da atribuição vigente é preenchida) e novos registros acrescentados.
    const atuais = db().atribuicoesDemanda
    expect(atuais.length).toBeGreaterThan(atribuicoesAntes.length)
    for (const antes of atribuicoesAntes) {
      const agora = atuais.find((a) => a.id_atribuicao_demanda === antes.id_atribuicao_demanda)
      expect({ ...agora, data_fim: antes.data_fim }).toEqual(antes)
    }
    expect(db().historicoFluxo.length).toBeGreaterThan(historicoAntes)
    expect(
      db().historicoFluxo.filter(
        (h) => h.evento === 'DEMANDA_DESATRIBUIDA' && h.id_usuario === U.helena,
      ),
    ).toHaveLength(4)
    const vinculos = db().equipeAtendentes.filter((v) => v.id_usuario === U.camila)
    expect(vinculos.find((v) => v.id_equipe === 3).data_fim_vinculo).not.toBeNull()
    expect(vinculos.find((v) => v.id_equipe === 1).data_fim_vinculo).toBeNull()
  })

  it('sem mudança de função não há desatribuição', async () => {
    como(U.helena)
    const { desatribuidas } = await organizacao.alocarUsuario(U.marina, {
      funcao: 'tecnico',
      id_equipe: vigentes('equipeAtendentes', U.marina)[0].id_equipe,
    })
    expect(desatribuidas).toEqual([])
    expect((await demandas.obterDemanda(idDemanda(7816))).responsavel?.id_usuario).toBe(U.marina)
  })

  it('Supervisor para Triagem: Demanda em validação continua na validação', async () => {
    comPerfis(U.rafael, PERFIL.supervisor, PERFIL.triagem)
    como(U.helena)
    const { desatribuidas, usuario } = await organizacao.alocarUsuario(U.rafael, {
      funcao: 'triagem',
      id_equipe: 1,
    })
    expect(desatribuidas).toEqual(['DM-7804'])
    expect(usuario.supervisao).toEqual({ equipes: [], departamentos: [] })
    expect(await demandas.obterDemanda(idDemanda(7804))).toMatchObject({
      status: { codigo: 'aguardando-validacao' },
      responsavel: null,
    })
  })
})

describe('Movimentação indireta entre Equipes (IS-12 + IS-6)', () => {
  it('Técnico com Demandas não vira Supervisor de outra Equipe: nada é alterado', async () => {
    comPerfis(U.camila, PERFIL.tecnico, PERFIL.supervisor)
    como(U.helena)
    const snapshot = JSON.stringify({
      demandas: db().demandas,
      atribuicoes: db().atribuicoesDemanda,
      historico: db().historicoFluxo,
      vinculos: db().equipeAtendentes,
      supervisao: db().equipeSupervisores,
    })
    const r = await falha(
      organizacao.alocarUsuario(U.camila, { funcao: 'supervisor', ids_equipes_supervisao: [5] }),
    )
    expect(r).toMatchObject({ status: 409, codigo: 'DEMANDAS_FORA_DO_ESCOPO' })
    // Inclui a Demanda Em validação, preservada integralmente.
    expect(r.mensagem).toContain('DM-7799')
    expect(
      JSON.stringify({
        demandas: db().demandas,
        atribuicoes: db().atribuicoesDemanda,
        historico: db().historicoFluxo,
        vinculos: db().equipeAtendentes,
        supervisao: db().equipeSupervisores,
      }),
    ).toBe(snapshot)
    expect(byId(db(), 'usuarios', U.camila).id_funcao_operacional).toBe(4)
  })

  it('Supervisor da própria Equipe mantém as Demandas; trocar o escopo depois é recusado', async () => {
    comPerfis(U.camila, PERFIL.tecnico, PERFIL.supervisor)
    como(U.helena)
    const { desatribuidas } = await organizacao.alocarUsuario(U.camila, {
      funcao: 'supervisor',
      ids_equipes_supervisao: [3],
    })
    expect(desatribuidas).toEqual([])
    expect((await demandas.obterDemanda(idDemanda(7799))).status.codigo).toBe(
      'aguardando-validacao',
    )
    expect(
      (
        await falha(
          organizacao.alocarUsuario(U.camila, {
            funcao: 'supervisor',
            ids_equipes_supervisao: [5],
          }),
        )
      ).codigo,
    ).toBe('DEMANDAS_FORA_DO_ESCOPO')
  })

  it('Técnico (Equipe A) → Supervisor (Equipe B) → Técnico (Equipe B) é recusado', async () => {
    // Conta nova (sem perfil), sem Demandas: o único obstáculo é a movimentação.
    como(U.renata)
    const nova = await organizacao.criarUsuario({
      nome_completo: 'Teste Movimentacao',
      email: 'teste.mov@empresa.com.br',
    })
    como(U.helena)
    await organizacao.alocarUsuario(nova.id_usuario, { funcao: 'tecnico', id_equipe: 3 })
    await organizacao.alocarUsuario(nova.id_usuario, {
      funcao: 'supervisor',
      ids_equipes_supervisao: [5],
    })
    const r = await falha(
      organizacao.alocarUsuario(nova.id_usuario, { funcao: 'tecnico', id_equipe: 5 }),
    )
    expect(r).toMatchObject({ status: 409, codigo: 'MOVIMENTACAO_PENDENTE' })
    expect(r.mensagem).toContain('Infraestrutura & Redes')
    // Também com Triagem como etapa intermediária.
    await organizacao.alocarUsuario(nova.id_usuario, { funcao: 'triagem', id_equipe: 1 })
    expect(
      (await falha(organizacao.alocarUsuario(nova.id_usuario, { funcao: 'tecnico', id_equipe: 4 })))
        .codigo,
    ).toBe('MOVIMENTACAO_PENDENTE')
    // Voltar à Equipe de origem continua possível.
    const { usuario } = await organizacao.alocarUsuario(nova.id_usuario, {
      funcao: 'tecnico',
      id_equipe: 3,
    })
    expect(usuario.equipes).toEqual([expect.objectContaining({ id_equipe: 3 })])
  })

  it('Técnico com Demandas e perfil de Triagem segue a desatribuição existente (sem bloqueio)', async () => {
    comPerfis(U.marina, PERFIL.tecnico, PERFIL.triagem)
    como(U.helena)
    const { desatribuidas } = await organizacao.alocarUsuario(U.marina, {
      funcao: 'triagem',
      id_equipe: 2,
    })
    expect(desatribuidas).toEqual(['DM-7816'])
    expect(await demandas.obterDemanda(idDemanda(7816))).toMatchObject({
      status: { codigo: 'pendente-em-atendimento' },
      responsavel: null,
      equipe: { id_equipe: 5 },
    })
  })
})
