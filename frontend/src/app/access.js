/*
 * Visão de navegação e acesso visual às áreas do menu principal.
 *
 * Fontes:
 * - RN §12.1 e §10.2: interface única; Administração exclusiva do perfil
 *   Administrador, visível e bloqueada para os demais.
 * - RN §8.1 e §12.3: perfil de acesso e função operacional são distintos; sem
 *   função operacional o usuário é Não Atribuído e não opera Triagem, Demandas
 *   nem Gerenciamento.
 * - Tela 16 (Visão Geral — usuário não alocado): Triagem, Demandas,
 *   Gerenciamento e Administração aparecem bloqueados.
 *
 * A "visão" escolhe a Visão Geral e os textos do cabeçalho: é a função
 * operacional do usuário, ou "nao-atribuido" quando não há função.
 * Este arquivo controla somente a navegação; as permissões de cada operação
 * são verificadas pela API (camada de serviços/mocks).
 */

export const VISOES = {
  administrador: { label: 'Administrador', home: 'Visão Geral — Administrador' },
  gerente: { label: 'Gerente', home: 'Visão Geral — Gerente' },
  supervisor: { label: 'Supervisor', home: 'Visão Geral — Supervisor' },
  triagem: { label: 'Atendente de Triagem', home: 'Visão Geral — Atendente de Triagem' },
  tecnico: { label: 'Atendente Técnico', home: 'Visão Geral — Atendente Técnico' },
  'nao-atribuido': { label: 'Não Atribuído', home: 'Visão Geral' },
}

/** Dica exibida no item bloqueado. Só a Administração tem texto nos protótipos. */
export const LOCKED_HINTS = {
  administracao: 'Disponível apenas para o perfil Administrador',
}

/** Rótulo do cabeçalho (chip do usuário), conforme os protótipos. */
function describeRole(usuario) {
  const funcao = usuario.funcao?.codigo
  if (!funcao) return 'Sem alocação operacional'
  if (funcao === 'gerente') return 'Gerente Operacional'
  if (funcao === 'supervisor') {
    const escopo = usuario.supervisao.equipes[0] ?? usuario.supervisao.departamentos[0]
    return escopo ? `Supervisor • ${escopo.nome}` : usuario.funcao.nome
  }
  return usuario.funcao.nome
}

/**
 * Converte o usuário da API (GET /sessao) no formato usado pela interface,
 * para que os componentes não dependam dos campos da API.
 */
export function toSessionUser(usuario) {
  return {
    id: usuario.id_usuario,
    name: usuario.nome_completo,
    email: usuario.email,
    avatar: usuario.avatar ?? null,
    subtitle: describeRole(usuario),
    visao: usuario.funcao?.codigo ?? 'nao-atribuido',
    perfis: usuario.perfis.map((perfil) => perfil.codigo),
    perfisNomes: usuario.perfis.map((perfil) => perfil.nome),
    funcaoNome: usuario.funcao?.nome ?? null,
    funcao: usuario.funcao?.codigo ?? null,
    equipes: usuario.equipes,
    supervisao: usuario.supervisao,
  }
}

export function canAccessArea(user, area) {
  if (!user) return false
  if (area === 'visao-geral') return true
  if (user.real && !user.mockAvailable) return false
  if (area === 'administracao') return user.perfis.includes('administrador')
  return user.funcao != null
}
