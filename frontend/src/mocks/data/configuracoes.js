import { tiposServico } from './catalogo'

/*
 * Configurações gerenciais (RN §6, §7 e §10.1).
 *
 * - SLA: prazo de resolução em horas úteis por Tipo de Serviço + Prioridade;
 *   calendário (dias, horário e intervalos); alerta em 80%; versões com autor
 *   e restauração do padrão (M-05, M-06, M-07).
 * - Feriados: importados pelo sistema, sem cadastro manual (RN §6).
 * - Limite de Demandas: valor por Equipe (em `equipes`) e histórico (M-08).
 */

/** Horas úteis por prioridade (baixa, media, alta, critica) de cada tipo. */
const PRAZOS_POR_TIPO = {
  Incidente: { baixa: 16, media: 8, alta: 6, critica: 2 },
  Requisição: { baixa: 24, media: 16, alta: 8, critica: 4 },
}
const PRIORIDADE_IDS = { baixa: 1, media: 2, alta: 3, critica: 4 }

function prazosPadrao() {
  return tiposServico.flatMap((tipo) =>
    Object.entries(PRAZOS_POR_TIPO[tipo.nome]).map(([prioridade, horas]) => ({
      id_tipo_servico: tipo.id_tipo_servico,
      id_prioridade: PRIORIDADE_IDS[prioridade],
      prazo_resolucao_horas: horas,
    })),
  )
}

/** Expediente exibido nos protótipos: Seg–Sex • 08h às 18h. */
const CALENDARIO_PADRAO = {
  dias_semana: [1, 2, 3, 4, 5],
  hora_inicio: '08:00',
  hora_fim: '18:00',
  intervalos: [],
}

/** Configuração padrão do sistema, usada em "restaurar padrão". */
export function slaPadrao() {
  return {
    calendario: structuredClone(CALENDARIO_PADRAO),
    alerta_percentual: 80,
    prazos: prazosPadrao(),
  }
}

/** Configuração vigente e versões (versão 2 = ajuste registrado no protótipo). */
export function configuracaoSlaInicial() {
  const v1 = { ...slaPadrao(), id_versao_sla: 1, numero_versao: 1 }
  const v2 = { ...slaPadrao(), id_versao_sla: 2, numero_versao: 2 }
  v2.prazos = v2.prazos.map((p) =>
    p.id_prioridade === PRIORIDADE_IDS.alta && p.id_tipo_servico % 2 === 1
      ? { ...p, prazo_resolucao_horas: 4 }
      : p,
  )

  return {
    configuracaoSla: {
      id_configuracao_sla: 1,
      nome: 'Configuração de SLA',
      numero_versao: v2.numero_versao,
      calendario: structuredClone(v2.calendario),
      alerta_percentual: v2.alerta_percentual,
      prazos: structuredClone(v2.prazos),
    },
    versoesSla: [
      {
        ...v1,
        descricao: 'Configuração padrão do sistema',
        id_usuario_autor: null,
        data_inicio: '2025-01-06T11:00:00.000Z',
        data_fim: '2026-11-18T14:00:00.000Z',
      },
      {
        ...v2,
        descricao: 'Prioridade Alta ajustada para 4h úteis',
        id_usuario_autor: 2,
        data_inicio: '2026-11-18T14:00:00.000Z',
        data_fim: null,
      },
    ],
  }
}

/** Feriados nacionais importados (RN §6). */
export const feriados = [
  { data: '2026-10-12', nome: 'Nossa Senhora Aparecida', origem: 'importacao' },
  { data: '2026-11-02', nome: 'Finados', origem: 'importacao' },
  { data: '2026-11-15', nome: 'Proclamação da República', origem: 'importacao' },
  {
    data: '2026-11-20',
    nome: 'Dia Nacional de Zumbi e da Consciência Negra',
    origem: 'importacao',
  },
  { data: '2026-12-25', nome: 'Natal', origem: 'importacao' },
  { data: '2027-01-01', nome: 'Confraternização Universal', origem: 'importacao' },
]

/** Histórico de alterações do limite por Equipe (RN §7). */
export const historicoLimites = [
  {
    id_historico_limite: 1,
    id_equipe: 5,
    valor_anterior: 5,
    valor_novo: 4,
    id_usuario: 2,
    data_hora: '2026-10-02T13:10:00.000Z',
  },
]
