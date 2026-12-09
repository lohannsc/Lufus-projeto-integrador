/*
 * Relatório de produtividade de Serviços realizados (Documento Mestre §12.7):
 * períodos e agrupamentos, sem componentes. A tela e as exportações PDF e Excel
 * usam o mesmo resumo, para que os números sejam sempre os mesmos.
 *
 * As linhas vêm da API (GET /relatorios/servicos-realizados), que já aplica as
 * regras de contagem: somente serviços concluídos e confirmados, crédito de
 * quem marcou e classificação atual do Catálogo de serviços.
 */

/** Filtros aprovados (Documento Mestre §12.7; RD §9.4). */
export const PERIODOS_PRODUTIVIDADE = [
  { value: 'hoje', label: 'Hoje' },
  { value: 'ultimos-7-dias', label: 'Últimos 7 dias' },
  { value: 'este-mes', label: 'Este mês' },
  { value: 'mes-anterior', label: 'Mês anterior' },
  { value: 'mes-ano', label: 'Mês e ano' },
  { value: 'personalizado', label: 'Período personalizado' },
]

/** Fuso de Brasília, o mesmo do SLA e dos demais indicadores (UTC−3, sem horário de verão). */
const FUSO_MS = 3 * 60 * 60 * 1000
const DIA_MS = 24 * 60 * 60 * 1000

/** Data civil em Brasília (AAAA-MM-DD). */
const diaDe = (data) => new Date(new Date(data).getTime() - FUSO_MS).toISOString().slice(0, 10)
/** Início (00:00 em Brasília) do dia civil informado. */
const inicioDoDia = (dia) => new Date(new Date(`${dia}T00:00:00.000Z`).getTime() + FUSO_MS)
const somarDias = (dia, n) =>
  new Date(new Date(`${dia}T00:00:00.000Z`).getTime() + n * DIA_MS).toISOString().slice(0, 10)
/** Mês seguinte ('AAAA-MM'). */
function mesSeguinte(mes) {
  const [ano, numero] = mes.split('-').map(Number)
  return numero === 12 ? `${ano + 1}-01` : `${ano}-${String(numero + 1).padStart(2, '0')}`
}

export const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

/** Mês corrente em Brasília ('AAAA-MM'), valor inicial da seleção de mês e ano. */
export const mesAtual = (agora = new Date()) => diaDe(agora).slice(0, 7)

const formatarDia = (dia) => dia.split('-').reverse().join('/')
const DIA_VALIDO = /^\d{4}-\d{2}-\d{2}$/

/**
 * Intervalo [inicio, fim) do período, em dias civis de Brasília:
 * - Hoje: o dia corrente;
 * - Últimos 7 dias: hoje e os 6 dias anteriores;
 * - Este mês: do dia 1º do mês corrente até hoje;
 * - Mês anterior: o mês civil anterior inteiro;
 * - Mês e ano: o mês civil escolhido inteiro (personalizado.mes = 'AAAA-MM');
 * - Período personalizado: da data inicial à data final, inclusive.
 * Devolve { inicio, fim, primeiroDia, ultimoDia, rotulo } ou { erro }.
 */
export function intervaloDoPeriodo(periodo, personalizado = {}, agora = new Date()) {
  const hoje = diaDe(agora)
  let primeiro
  let ultimo
  switch (periodo) {
    case 'hoje':
      primeiro = ultimo = hoje
      break
    case 'ultimos-7-dias':
      primeiro = somarDias(hoje, -6)
      ultimo = hoje
      break
    case 'este-mes':
      primeiro = `${hoje.slice(0, 7)}-01`
      ultimo = hoje
      break
    case 'mes-anterior': {
      ultimo = somarDias(`${hoje.slice(0, 7)}-01`, -1)
      primeiro = `${ultimo.slice(0, 7)}-01`
      break
    }
    case 'mes-ano': {
      const mes = personalizado.mes ?? ''
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return { erro: 'Selecione o mês e o ano.' }
      primeiro = `${mes}-01`
      ultimo = somarDias(`${mesSeguinte(mes)}-01`, -1)
      break
    }
    case 'personalizado': {
      const { inicio, fim } = personalizado
      if (!DIA_VALIDO.test(inicio ?? '') || !DIA_VALIDO.test(fim ?? '')) {
        return { erro: 'Informe a data inicial e a data final.' }
      }
      if (inicio > fim) return { erro: 'A data inicial deve ser anterior ou igual à data final.' }
      primeiro = inicio
      ultimo = fim
      break
    }
    default:
      return { erro: 'Período inválido.' }
  }
  return {
    inicio: inicioDoDia(primeiro).toISOString(),
    fim: inicioDoDia(somarDias(ultimo, 1)).toISOString(),
    primeiroDia: primeiro,
    ultimoDia: ultimo,
    rotulo:
      primeiro === ultimo
        ? formatarDia(primeiro)
        : `${formatarDia(primeiro)} a ${formatarDia(ultimo)}`,
  }
}

/** Nome do Grupo para exibição: serviço sem Grupo está Pendente de classificação. */
export const PENDENTE_CLASSIFICACAO = 'Pendente de classificação'
export const nomeDoGrupo = (grupo) =>
  grupo == null ? PENDENTE_CLASSIFICACAO : grupo.ativo ? grupo.nome : `${grupo.nome} (inativo)`
export const nomeDoServico = (servico) =>
  servico.ativo ? servico.nome : `${servico.nome} (inativo)`

const porQuantidadeENome = (nome) => (a, b) =>
  b.quantidade - a.quantidade || nome(a).localeCompare(nome(b), 'pt-BR')

function contarServicos(linhas) {
  const mapa = new Map()
  for (const linha of linhas) {
    const id = linha.servico.id_servico_catalogo
    const atual = mapa.get(id) ?? { servico: linha.servico, grupo: linha.grupo, quantidade: 0 }
    atual.quantidade += 1
    mapa.set(id, atual)
  }
  return [...mapa.values()].sort(porQuantidadeENome((s) => s.servico.nome))
}

const percentual = (parte, total) => (total ? Math.round((parte / total) * 1000) / 10 : 0)

/**
 * Resumo do período:
 * - porProfissional: total de serviços concluídos e frequência de cada serviço;
 * - porGrupo: total, distribuição (%) e serviços de cada Grupo de serviços;
 * - maisFrequentes: serviços do período, do mais ao menos frequente.
 * Cada linha da API é um serviço concluído e confirmado: contado uma única vez.
 */
export function resumirProdutividade(linhas) {
  const total = linhas.length

  const profissionais = new Map()
  const grupos = new Map()
  for (const linha of linhas) {
    const idProfissional = linha.profissional?.id_usuario ?? null
    if (!profissionais.has(idProfissional)) {
      profissionais.set(idProfissional, { profissional: linha.profissional, linhas: [] })
    }
    profissionais.get(idProfissional).linhas.push(linha)

    const idGrupo = linha.grupo?.id_grupo_servico ?? null
    if (!grupos.has(idGrupo)) grupos.set(idGrupo, { grupo: linha.grupo, linhas: [] })
    grupos.get(idGrupo).linhas.push(linha)
  }

  const porProfissional = [...profissionais.values()]
    .map(({ profissional, linhas: daPessoa }) => ({
      profissional,
      quantidade: daPessoa.length,
      servicos: contarServicos(daPessoa),
    }))
    .sort(porQuantidadeENome((p) => p.profissional?.nome_completo ?? ''))

  const porGrupo = [...grupos.values()]
    .map(({ grupo, linhas: doGrupo }) => ({
      grupo,
      quantidade: doGrupo.length,
      percentual: percentual(doGrupo.length, total),
      servicos: contarServicos(doGrupo),
    }))
    .sort(porQuantidadeENome((g) => nomeDoGrupo(g.grupo)))

  return { total, porProfissional, porGrupo, maisFrequentes: contarServicos(linhas) }
}

export const formatarPercentual = (valor) =>
  `${valor.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`

/**
 * Tabelas do relatório, na mesma organização da tela (por profissional e por
 * Grupo de serviços), usadas pelas exportações PDF e Excel.
 */
export function tabelasProdutividade(resumo) {
  const nome = (p) => p?.nome_completo ?? 'Não identificado'
  return [
    {
      titulo: 'Por profissional',
      cabecalho: ['Profissional', 'Serviço', 'Grupo de serviços', 'Quantidade'],
      linhas: resumo.porProfissional.flatMap((p) => [
        ...p.servicos.map((s) => [
          nome(p.profissional),
          nomeDoServico(s.servico),
          nomeDoGrupo(s.grupo),
          s.quantidade,
        ]),
        [`Total de ${nome(p.profissional)}`, '', '', p.quantidade],
      ]),
      total: ['Total do período', '', '', resumo.total],
    },
    {
      titulo: 'Por Grupo de serviços',
      cabecalho: ['Grupo de serviços', 'Serviços concluídos', 'Distribuição'],
      linhas: resumo.porGrupo.map((g) => [
        nomeDoGrupo(g.grupo),
        g.quantidade,
        formatarPercentual(g.percentual),
      ]),
      total: ['Total do período', resumo.total, resumo.total ? '100,0%' : '0,0%'],
    },
    {
      titulo: 'Serviços mais frequentes',
      cabecalho: ['Serviço', 'Grupo de serviços', 'Quantidade'],
      linhas: resumo.maisFrequentes.map((s) => [
        nomeDoServico(s.servico),
        nomeDoGrupo(s.grupo),
        s.quantidade,
      ]),
      total: ['Total do período', '', resumo.total],
    },
  ]
}

/** Nome dos arquivos exportados, coerente com o período. */
export const nomeArquivoProdutividade = (intervalo, extensao) =>
  `servicos-realizados_${
    intervalo.primeiroDia === intervalo.ultimoDia
      ? intervalo.primeiroDia
      : `${intervalo.primeiroDia}_a_${intervalo.ultimoDia}`
  }.${extensao}`
