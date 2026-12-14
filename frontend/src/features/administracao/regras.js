/*
 * Regras de exibição da Administração (RN §8, §9, §10.2 e §14), sem componentes.
 *
 * A camada de dados oferece as operações de contas (IS-11, com perfis 0..N) e
 * a Auditoria Geral (IS-13, somente leitura). Estrutura organizacional,
 * permissões de perfis e status seguem apenas para consulta: as ações
 * previstas nos protótipos aparecem desabilitadas (AcaoIndisponivel).
 */

/** Perfil de acesso e função operacional são conceitos distintos (RN §8.1). */
export const nomesDosPerfis = (usuario) => usuario.perfis.map((p) => p.nome).join(', ') || '—'
export const nomeDaFuncao = (usuario) => usuario.funcao?.nome ?? 'Não alocado'

export const contaAtiva = (usuario) => usuario.ativo

/** Filtro de situação das contas. */
export const SITUACOES = [
  { value: 'todos', label: 'Todos' },
  { value: 'ativos', label: 'Ativos' },
  { value: 'inativos', label: 'Inativos' },
]

export function filtrarSituacao(usuarios, situacao) {
  if (situacao === 'ativos') return usuarios.filter(contaAtiva)
  if (situacao === 'inativos') return usuarios.filter((u) => !u.ativo)
  return usuarios
}

/**
 * Usuários vinculados às Equipes informadas e ao Departamento, sem repetição,
 * com o papel no vínculo: supervisão (Departamento ou Equipe) ou membro.
 */
export function usuariosVinculados(equipes, supervisoresDoDepartamento = []) {
  const vinculos = new Map()
  const incluir = (usuario, papel) => {
    if (!vinculos.has(usuario.id_usuario)) vinculos.set(usuario.id_usuario, { ...usuario, papel })
  }
  supervisoresDoDepartamento.forEach((u) => incluir(u, 'Supervisor de departamento'))
  for (const equipe of equipes) {
    equipe.supervisores.forEach((u) => incluir(u, 'Supervisor'))
    equipe.membros.forEach((u) => incluir(u, 'Membro'))
  }
  return [...vinculos.values()]
}

/** Papel do membro na Equipe, pela função operacional da conta. */
export const papelNaEquipe = (usuarios, idUsuario, padrao) =>
  usuarios.find((u) => u.id_usuario === idUsuario)?.funcao?.nome ?? padrao

/** Módulos em que as permissões dos perfis serão organizadas (menu do Lufus; RN §12.1). */
export const MODULOS = [
  'Visão Geral',
  'Triagem',
  'Demandas',
  'Gerenciamento',
  'Administração',
  'Conta',
]
