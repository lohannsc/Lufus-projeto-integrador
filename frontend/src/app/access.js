/*
 * Visão de navegação e acesso visual às áreas do menu principal.
 *
 * Fontes:
 * - RN §12.1 e §10.2: interface única; Administração exclusiva do perfil
 *   Administrador.
 * - Decisão da PA-12 (08/12/2026): o menu exibe somente as áreas que o usuário
 *   pode acessar, sem itens bloqueados com cadeado. A regra é a mesma
 *   `canAccessArea` usada pelos guards das rotas (RequireArea), que continuam
 *   barrando o acesso direto pela URL.
 * - RN §8.1 e §12.3: perfil de acesso e função operacional são distintos; sem
 *   função operacional o usuário é Não alocado e não opera Triagem, Demandas
 *   nem Gerenciamento.
 * - Tela 16 (Visão Geral — usuário não alocado): o protótipo mostra Triagem,
 *   Demandas, Gerenciamento e Administração bloqueados; pela PA-12 essas áreas
 *   deixam de aparecer no menu desse usuário.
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
  'nao-atribuido': { label: 'Não alocado', home: 'Visão Geral' },
}

/** Rótulo do cabeçalho (chip do usuário), conforme os protótipos. */
function describeRole(usuario) {
  const funcao = usuario.funcao?.codigo
  if (!funcao) return 'Não alocado'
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
  if (area === 'triagem' && user.real) return user.funcao != null
  if (user.real && !user.mockAvailable) return false
  if (area === 'administracao') return user.perfis.includes('administrador')
  return user.funcao != null
}
