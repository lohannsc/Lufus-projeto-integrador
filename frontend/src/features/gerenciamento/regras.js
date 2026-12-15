import { equipesDoEscopo } from '@/features/visao-geral/indicadores'

/*
 * Regras de exibição do Gerenciamento (RN §9, §10.1, §11 e §12.3), sem componentes.
 *
 * Estas condições só decidem o que a interface mostra. A API
 * (src/mocks/domain/configuracoes.js) continua aceitando ou recusando cada
 * alteração: SLA e Limite de Demandas exigem o perfil Gerente.
 */

/** Texto das ações previstas nos protótipos que ainda não têm operação na camada de dados. */
export const OPERACAO_INDISPONIVEL = 'Operação ainda não disponível na camada de dados.'

/** Configurações Gerenciais (SLA e Limite): responsabilidade do perfil Gerente (RN §10.1). */
export const ehGerente = (user) => user?.perfis.includes('gerente') ?? false

/** Gestão (alocação e estrutura operacional): Gerente e Supervisor, no seu escopo (PA-12). */
export const fazGestao = (user) => ['gerente', 'supervisor'].includes(user?.visao)

/** Relatórios: Gerente (consolidado) e Supervisor (próprio escopo); atendentes não (RN §11). */
export const veRelatorios = (user) =>
  ehGerente(user) || ['gerente', 'supervisor'].includes(user?.funcao)

/**
 * Equipes cujos indicadores operacionais o usuário pode ver (RN §9.2):
 * Gerente, todas; Supervisor, as do próprio escopo;
 * atendentes, nenhuma (consultam apenas a estrutura).
 * Devolve `null` quando não há restrição.
 */
export function equipesComIndicadores(user, equipes) {
  if (user?.visao === 'gerente') return null
  if (user?.funcao === 'supervisor') {
    return new Set(equipesDoEscopo(user.supervisao, equipes).map((e) => e.id_equipe))
  }
  return new Set()
}

export const veIndicadoresDaEquipe = (escopo, idEquipe) => escopo == null || escopo.has(idEquipe)

/** Departamento com indicadores visíveis: todas as Equipes dele estão no escopo. */
export function veIndicadoresDoDepartamento(escopo, departamento, equipes) {
  if (escopo == null) return true
  const doDepartamento = equipes.filter((e) => e.id_departamento === departamento.id_departamento)
  return doDepartamento.length > 0 && doDepartamento.every((e) => escopo.has(e.id_equipe))
}

/**
 * Recorte do Gerenciamento: devolve funções que dizem se a equipe, o
 * departamento ou o usuário está no escopo. Gerente: tudo. Supervisor: as
 * equipes que supervisiona, os departamentos delas e as pessoas vinculadas.
 */
export function escopoDaGestao(user, equipes) {
  const ids = equipesComIndicadores(user, equipes)
  if (ids == null) return { equipe: () => true, departamento: () => true, usuario: () => true }
  const supervisionados = new Set(user.supervisao.departamentos.map((d) => d.id_departamento))
  const departamentos = new Set([
    ...supervisionados,
    ...equipes.filter((e) => ids.has(e.id_equipe)).map((e) => e.id_departamento),
  ])
  return {
    equipe: (id) => ids.has(id),
    departamento: (id) => departamentos.has(id),
    usuario: (u) =>
      u.id_usuario === user.id ||
      [...u.equipes, ...u.supervisao.equipes].some((e) => ids.has(e.id_equipe)) ||
      u.supervisao.departamentos.some((d) => supervisionados.has(d.id_departamento)),
  }
}

/** Busca simples, sem diferenciar maiúsculas e minúsculas. */
export function contem(termo, ...campos) {
  const texto = termo.trim().toLocaleLowerCase('pt-BR')
  if (!texto) return true
  return campos.filter(Boolean).join(' ').toLocaleLowerCase('pt-BR').includes(texto)
}

/** Nomes separados por vírgula ("Bruno Santos, Rafael Lima") ou traço. */
export const nomes = (lista, campo = 'nome') =>
  lista.length ? lista.map((item) => item[campo]).join(', ') : '—'

/** Usuários distintos vinculados às Equipes (membros e supervisores) e ao Departamento. */
export function usuariosAlocados(equipes, supervisoresDoDepartamento = []) {
  const ids = new Set()
  for (const equipe of equipes) {
    for (const u of [...equipe.membros, ...equipe.supervisores]) ids.add(u.id_usuario)
  }
  for (const u of supervisoresDoDepartamento) ids.add(u.id_usuario)
  return ids.size
}

/**
 * Departamento / Equipe da Alocação de Usuários, conforme a função (RN §8.2 e §9):
 * técnico e triagem pelas Equipes vinculadas; supervisor pelo escopo de supervisão.
 * Descrições conforme o Documento Mestre §5.1 e §5.3.
 * `pendente` marca obrigatoriedades não cumpridas (função sem a Equipe exigida).
 */
export function descreverAlocacao(usuario, departamentos) {
  const departamento = (id) => departamentos.find((d) => d.id_departamento === id)?.nome
  const porEquipe = usuario.equipes.map((e) => `${departamento(e.id_departamento)} · ${e.nome}`)

  switch (usuario.funcao?.codigo) {
    case undefined:
      return { texto: 'Sem vínculo', pendente: true }
    case 'tecnico':
      return porEquipe.length
        ? { texto: porEquipe.join('; ') }
        : { texto: 'Sem Equipe vinculada (obrigatória)', pendente: true }
    case 'triagem':
      return porEquipe.length
        ? { texto: 'Central' }
        : { texto: 'Sem vínculo com a Central (obrigatório)', pendente: true }
    case 'supervisor': {
      const escopo = [
        ...usuario.supervisao.departamentos.map((d) => `Departamento ${d.nome}`),
        ...usuario.supervisao.equipes.map((e) => `Equipe ${e.nome}`),
      ]
      return escopo.length
        ? { texto: `Supervisão: ${escopo.join('; ')}` }
        : { texto: 'Sem escopo de supervisão', pendente: true }
    }
    case 'gerente':
    case 'administrador':
      return { texto: 'Toda a operação' }
    default:
      return { texto: '—' }
  }
}

/** Períodos dos Relatórios. */
export const PERIODOS = [
  { value: '7', label: 'Últimos 7 dias' },
  { value: '30', label: 'Últimos 30 dias' },
  { value: '90', label: 'Últimos 90 dias' },
]

/**
 * Tempo útil de atendimento de uma Demanda encerrada, em minutos: o prazo
 * menos o saldo que a API calculou no encerramento (horas úteis; RN §6).
 */
export const minutosUteis = (demanda) =>
  demanda.sla.prazo_horas * 60 - demanda.sla.minutos_restantes

/** Média de tempo útil das encerradas, ou `null` sem base. */
export function tempoMedioUtil(encerradas) {
  if (!encerradas.length) return null
  return encerradas.reduce((soma, d) => soma + minutosUteis(d), 0) / encerradas.length
}

export const DIAS_SEMANA = [
  { value: 1, label: 'Seg' },
  { value: 2, label: 'Ter' },
  { value: 3, label: 'Qua' },
  { value: 4, label: 'Qui' },
  { value: 5, label: 'Sex' },
  { value: 6, label: 'Sáb' },
  { value: 0, label: 'Dom' },
]
