/*
 * Indicadores da Visão Geral (tela 10 a 16), calculados no cliente a partir
 * das listas que a API da Etapa 4 já devolve (GET /demandas, /tickets,
 * /usuarios, /equipes, /configuracoes/limites e /referencias).
 *
 * Nenhum valor é estimado: um indicador sem base nos dados devolve `null` e a
 * interface mostra "—". O escopo (organização, Departamento, Equipe ou o
 * próprio usuário) é definido pelos filtros das consultas, conforme RN §9.2.
 *
 * Situação de SLA: `demanda.sla.situacao` (no-prazo | proximo | vencido),
 * calculada pela API em horas úteis (RN §6). Para Demandas encerradas, a
 * situação é a do momento do encerramento.
 */

const DIA_MS = 24 * 60 * 60 * 1000

/** Valor ausente: o indicador não tem fonte de dados (não é zero). */
export const SEM_DADOS = '—'

/** Percentual no prazo ("94%") ou traço quando não há Demandas no escopo. */
export const textoPercentual = (resumo) => (resumo ? `${resumo.percentual}%` : SEM_DADOS)

/**
 * Equipes do escopo do Supervisor: supervisionadas diretamente ou
 * pertencentes aos Departamentos supervisionados (mesma regra da API; RN §9.1).
 */
export function equipesDoEscopo(supervisao, equipes) {
  const diretas = supervisao.equipes.map((e) => e.id_equipe)
  const departamentos = supervisao.departamentos.map((d) => d.id_departamento)
  return equipes.filter(
    (e) => diretas.includes(e.id_equipe) || departamentos.includes(e.id_departamento),
  )
}

/** Códigos dos status finalizadores (tabela de referência). */
export const codigosFinalizadores = (statusLista = []) =>
  new Set(statusLista.filter((s) => s.finalizador).map((s) => s.codigo))

/** Registro não finalizado. Ticket com status NULL (Sem status; M-01) conta como ativo. */
export const estaAtiva = (finalizadores) => (registro) =>
  !finalizadores.has(registro.status?.codigo)

export const comStatus = (lista, ...codigos) =>
  lista.filter((registro) => codigos.includes(registro.status?.codigo))

export const emAtraso = (demandas) => demandas.filter((d) => d.sla.situacao === 'vencido')

/** Ativas que pedem atenção de prazo: próximas do vencimento (alerta) ou vencidas. */
export const emAlertaDeSla = (demandas) =>
  demandas.filter((d) => d.sla.situacao === 'proximo' || d.sla.situacao === 'vencido')

export const semResponsavel = (demandas) => demandas.filter((d) => d.responsavel == null)

/**
 * Percentual de Demandas dentro do prazo (não vencidas) sobre o total
 * informado. `null` quando não há Demandas, para não exibir 0% ou 100% sem base.
 */
export function percentualNoPrazo(demandas) {
  if (!demandas.length) return null
  const noPrazo = demandas.filter((d) => d.sla.situacao !== 'vencido').length
  return {
    percentual: Math.round((noPrazo / demandas.length) * 100),
    noPrazo,
    total: demandas.length,
  }
}

/** Registros com a data informada a partir de `dias` atrás. */
export function nosUltimosDias(lista, campo, dias, agora = new Date()) {
  const desde = agora.getTime() - dias * DIA_MS
  return lista.filter((r) => r[campo] && new Date(r[campo]).getTime() >= desde)
}

/** Registros com a data no mês corrente (fuso de Brasília, como o SLA). */
export function noMesCorrente(lista, campo, agora = new Date()) {
  const mes = (data) =>
    new Date(new Date(data).getTime() - 3 * 60 * 60 * 1000).toISOString().slice(0, 7)
  const atual = mes(agora)
  return lista.filter((r) => r[campo] && mes(r[campo]) === atual)
}

/** Quantidade de registros distintos por um campo (ex.: técnicos responsáveis). */
export const distintos = (lista, chave) => new Set(lista.map(chave).filter((v) => v != null)).size

/**
 * Resumo por grupo (Departamento ou Equipe): Demandas ativas, em atraso e
 * percentual no prazo considerando todas as Demandas do grupo.
 */
export function resumoPorGrupo(grupos, demandas, finalizadores, campo) {
  const ativa = estaAtiva(finalizadores)
  return grupos.map((grupo) => {
    const doGrupo = demandas.filter((d) => d[campo]?.[`id_${campo}`] === grupo[`id_${campo}`])
    const ativas = doGrupo.filter(ativa)
    return {
      id: grupo[`id_${campo}`],
      nome: grupo.nome,
      ativas: ativas.length,
      emAtraso: emAtraso(ativas).length,
      emAlerta: ativas.filter((d) => d.sla.situacao === 'proximo').length,
      sla: percentualNoPrazo(doGrupo),
    }
  })
}

/**
 * Contas por perfil de acesso (Administração), separando ativas e inativas.
 * A última linha conta as contas sem função operacional (Usuário não alocado,
 * conforme as decisões de nomenclatura), que os protótipos listam junto aos perfis.
 */
export function contasPorPerfil(perfis, usuarios) {
  const contar = (lista) => ({
    ativos: lista.filter((u) => u.ativo).length,
    inativos: lista.filter((u) => !u.ativo).length,
  })
  return [
    ...perfis.map((perfil) => ({
      id: perfil.codigo,
      nome: perfil.nome,
      ...contar(usuarios.filter((u) => u.perfis.some((p) => p.codigo === perfil.codigo))),
    })),
    {
      id: 'nao-alocado',
      nome: 'Usuário não alocado',
      ...contar(usuarios.filter((u) => u.funcao == null)),
    },
  ]
}

/**
 * Contas por função operacional (Administração). Cada conta tem no máximo uma
 * função; as sem função formam o grupo "Usuário não alocado". Considera todas
 * as contas cadastradas (ativas e inativas). Grupos vazios são omitidos.
 */
export function contasPorFuncao(funcoes, usuarios) {
  const grupos = [
    ...funcoes.map((funcao) => ({
      id: funcao.codigo,
      nome: funcao.nome,
      total: usuarios.filter((u) => u.funcao?.codigo === funcao.codigo).length,
    })),
    {
      id: 'nao-alocado',
      nome: 'Usuário não alocado',
      total: usuarios.filter((u) => u.funcao == null).length,
    },
  ]
  return grupos.filter((grupo) => grupo.total > 0)
}

/**
 * Ocupação dos Atendentes Técnicos das Equipes do escopo (GET
 * /configuracoes/limites), com as Demandas em revisão de cada um.
 */
export function ocupacaoDosMembros(limites, idsEquipes, demandas) {
  return limites.equipes
    .filter((e) => idsEquipes.includes(e.id_equipe))
    .flatMap((equipe) =>
      equipe.atendentes.map((atendente) => ({
        id: `${equipe.id_equipe}-${atendente.id_usuario}`,
        nome: atendente.nome_completo,
        equipe: equipe.nome,
        ativas: atendente.demandas_ativas,
        limite: equipe.limite_demandas_simultaneas,
        emRevisao: demandas.filter(
          (d) =>
            d.status.codigo === 'em-revisao' && d.responsavel?.id_usuario === atendente.id_usuario,
        ).length,
      })),
    )
}

/** "48 min", "3h 20min", "2h" — minutos úteis. */
export function duracao(minutos) {
  const total = Math.abs(Math.round(minutos))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (!h) return `${m} min`
  return m ? `${h}h ${m}min` : `${h}h`
}

/** Texto do prazo de uma Demanda ativa, em horas úteis. */
export function textoPrazo(sla) {
  const consumido = `${sla.percentual_consumido}% consumido`
  return sla.minutos_restantes >= 0
    ? `${consumido} · ${duracao(sla.minutos_restantes)} restantes`
    : `${consumido} · vencido há ${duracao(sla.minutos_restantes)}`
}

const FORMATO_HORA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
})
const FORMATO_DATA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** "Hoje, 10:15", "Ontem, 17:15" ou "02/12/2026" (como nos protótipos). */
export function dataRelativa(data, agora = new Date()) {
  const dia = (d) => FORMATO_DATA.format(d)
  const valor = new Date(data)
  if (dia(valor) === dia(agora)) return `Hoje, ${FORMATO_HORA.format(valor)}`
  if (dia(valor) === dia(new Date(agora.getTime() - DIA_MS))) {
    return `Ontem, ${FORMATO_HORA.format(valor)}`
  }
  return dia(valor)
}

/** "1 demanda" / "2 demandas". */
export const plural = (n, singular, pluralForma = `${singular}s`) =>
  `${n} ${n === 1 ? singular : pluralForma}`

/*
 * Indicadores de tempo padronizados (revisão do Lote 1, 08/12/2026):
 * - Idade do registro: dias corridos desde a criação.
 * - Prazo restante: tempo útil até o vencimento do SLA.
 * - Tempo fora do SLA: tempo útil desde o vencimento.
 * Prazo e tempo fora do SLA vêm do cálculo de SLA existente (`sla.minutos_restantes`,
 * calendário da PA-8); nada é recalculado aqui.
 */
export function diasDesde(data, agora = new Date()) {
  return Math.max(0, Math.floor((agora.getTime() - new Date(data).getTime()) / DIA_MS))
}

/** "Aberto hoje" / "Criada há 3 dias". */
export function textoIdade(prefixo, data, agora = new Date()) {
  const dias = diasDesde(data, agora)
  return dias === 0 ? `${prefixo} hoje` : `${prefixo} há ${plural(dias, 'dia')}`
}

/** "Prazo restante: 2h 30min" ou "Fora do SLA há 1h". */
export function textoPrazoRestante(sla) {
  return sla.minutos_restantes >= 0
    ? `Prazo restante: ${duracao(sla.minutos_restantes)}`
    : `Fora do SLA há ${duracao(sla.minutos_restantes)}`
}

/** Conta itens por uma chave e devolve [{ rotulo, valor }] em ordem decrescente. */
export function contarPor(lista, chave, limite = 5) {
  const mapa = new Map()
  lista.forEach((item) => {
    const rotulo = chave(item)
    if (rotulo) mapa.set(rotulo, (mapa.get(rotulo) ?? 0) + 1)
  })
  return [...mapa.entries()]
    .map(([rotulo, valor]) => ({ rotulo, valor }))
    .sort((a, b) => b.valor - a.valor || a.rotulo.localeCompare(b.rotulo))
    .slice(0, limite)
}
