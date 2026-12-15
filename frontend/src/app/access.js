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
 * A "visão" é o papel do usuário: escolhe as áreas, a Visão Geral e os textos
 * do cabeçalho (ver papelDoUsuario).
 * Este arquivo controla somente a navegação; as permissões de cada operação
 * são verificadas pela API (camada de serviços/mocks).
 */

import { caminhoTicket, caminhoTicketConsulta } from './paths'

export const VISOES = {
  administrador: { label: 'Administrador', home: 'Visão Geral — Administrador' },
  gerente: { label: 'Gerente', home: 'Visão Geral — Gerente' },
  supervisor: { label: 'Supervisor', home: 'Visão Geral — Supervisor' },
  triagem: { label: 'Atendente de Triagem', home: 'Visão Geral — Atendente de Triagem' },
  // Na Visão Geral, o papel aparece na forma curta (`naVisaoGeral`).
  tecnico: {
    label: 'Atendente Técnico',
    naVisaoGeral: 'Atendente',
    home: 'Visão Geral — Atendente',
  },
  'nao-atribuido': { label: 'Não alocado', home: 'Visão Geral' },
}

/** Papel exibido no topo da Visão Geral (trilha e subtítulo). */
export const papelNaVisaoGeral = (user) =>
  VISOES[user.visao]?.naVisaoGeral ?? VISOES[user.visao]?.label

/**
 * Papel único do usuário. O perfil Administrador prevalece sobre qualquer
 * função operacional; em seguida, o perfil Gerente. Nos demais casos vale a
 * função: o perfil sozinho não aloca ninguém (RN §8.1).
 */
function papelDoUsuario(usuario) {
  const funcao = usuario.funcao?.codigo
  const tem = (codigo) => funcao === codigo || usuario.perfis.some((p) => p.codigo === codigo)
  if (tem('administrador')) return 'administrador'
  if (tem('gerente')) return 'gerente'
  return funcao ?? 'nao-atribuido'
}

/** Rótulo do cabeçalho (chip do usuário), conforme os protótipos. */
function describeRole(usuario) {
  const funcao = papelDoUsuario(usuario)
  if (['administrador', 'gerente', 'nao-atribuido'].includes(funcao)) return VISOES[funcao].label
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
    cadastro: usuario.data_criacao ?? null,
    subtitle: describeRole(usuario),
    visao: papelDoUsuario(usuario),
    perfis: usuario.perfis.map((perfil) => perfil.codigo),
    perfisNomes: usuario.perfis.map((perfil) => perfil.nome),
    funcaoNome: usuario.funcao?.nome ?? null,
    funcao: usuario.funcao?.codigo ?? null,
    equipes: usuario.equipes,
    supervisao: usuario.supervisao,
  }
}

/**
 * Matriz de acesso (PA-12): áreas do menu e das rotas de cada papel. O menu
 * (areasVisiveis) e os guards (RequireArea) leem somente esta tabela.
 * O Administrador cuida do sistema e não participa da operação.
 */
export const AREAS_POR_PAPEL = {
  administrador: ['visao-geral', 'administracao'],
  gerente: ['visao-geral', 'triagem', 'demandas', 'consulta', 'gerenciamento'],
  supervisor: ['visao-geral', 'demandas', 'consulta', 'gerenciamento'],
  triagem: ['visao-geral', 'triagem', 'demandas', 'consulta'],
  tecnico: ['visao-geral', 'demandas', 'consulta'],
  'nao-atribuido': ['visao-geral'],
}

export function canAccessArea(user, area) {
  if (!user) return false
  if (area === 'visao-geral') return true
  // Conta real ainda sem dados operacionais integrados.
  if (user.real && !user.mockAvailable) return false
  return AREAS_POR_PAPEL[user.visao]?.includes(area) ?? false
}

/**
 * Detalhes do Ticket para o usuário: na Triagem, para quem tem essa área; na
 * Consulta (mesma página, somente leitura), para Supervisor e Técnico.
 */
export const caminhoTicketPara = (user, idTicket) =>
  canAccessArea(user, 'triagem') ? caminhoTicket(idTicket) : caminhoTicketConsulta(idTicket)
