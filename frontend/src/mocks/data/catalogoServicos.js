/*
 * Catálogo de serviços e Grupos de serviços (Documento Mestre §12.7; RD §9.4).
 *
 * Origem dos itens do tipo Serviço Realizado do Checklist. É independente da
 * classificação das Demandas (Categoria → Subcategoria → Tipo de Serviço →
 * Serviço, em `catalogo.js`): nenhum registro daqui referencia aquela estrutura.
 *
 * - Grupo de serviços: nome e situação.
 * - Serviço do catálogo: nome, Grupo (nulo = Pendente de classificação), situação e
 *   prioridade (tabela de prioridades; nula quando ainda não classificado). A
 *   prioridade é usada somente para ordenar os serviços no Checklist (§9; M-29).
 *
 * Dados de demonstração. Não há tabela equivalente no banco atual.
 */

export const gruposServicos = [
  { id_grupo_servico: 1, nome: 'Redes e conectividade', ativo: true },
  { id_grupo_servico: 2, nome: 'Estações de trabalho e periféricos', ativo: true },
  { id_grupo_servico: 3, nome: 'Acessos e permissões', ativo: true },
  { id_grupo_servico: 4, nome: 'Sistemas corporativos', ativo: true },
  { id_grupo_servico: 5, nome: 'Impressão', ativo: false },
]

/** Prioridade de cada serviço: 1 Baixa, 2 Média, 3 Alta, 4 Crítica (dados de demonstração). */
const PRIORIDADE = {
  1: 3,
  2: 2,
  3: 3,
  4: 2,
  5: 3,
  6: 1,
  7: 2,
  8: 1,
  9: 2,
  10: 2,
  11: 3,
  12: 4,
  13: 1,
  14: null,
}

export const servicosCatalogo = [
  { id_servico_catalogo: 1, nome: 'Reinicialização de switch de acesso', id_grupo_servico: 1 },
  { id_servico_catalogo: 2, nome: 'Substituição de cabo de rede', id_grupo_servico: 1 },
  { id_servico_catalogo: 3, nome: 'Reconfiguração de cliente VPN', id_grupo_servico: 1 },
  { id_servico_catalogo: 4, nome: 'Atualização de certificado do Wi-Fi', id_grupo_servico: 1 },
  {
    id_servico_catalogo: 5,
    nome: 'Reinstalação do sistema operacional',
    id_grupo_servico: 2,
  },
  { id_servico_catalogo: 6, nome: 'Substituição de teclado ou mouse', id_grupo_servico: 2 },
  { id_servico_catalogo: 7, nome: 'Atualização de drivers', id_grupo_servico: 2 },
  {
    id_servico_catalogo: 8,
    nome: 'Limpeza de cache do navegador',
    id_grupo_servico: 2,
    ativo: false,
  },
  { id_servico_catalogo: 9, nome: 'Concessão de perfil de acesso no ERP', id_grupo_servico: 3 },
  {
    id_servico_catalogo: 10,
    nome: 'Ajuste de permissões de pasta compartilhada',
    id_grupo_servico: 3,
  },
  { id_servico_catalogo: 11, nome: 'Correção de cadastro fiscal no ERP', id_grupo_servico: 4 },
  { id_servico_catalogo: 12, nome: 'Reprocessamento de NF-e', id_grupo_servico: 4 },
  { id_servico_catalogo: 13, nome: 'Troca de toner', id_grupo_servico: 5 },
  { id_servico_catalogo: 14, nome: 'Ajuste de configuração de proxy', id_grupo_servico: null },
].map((servico) => ({
  ativo: true,
  id_prioridade: PRIORIDADE[servico.id_servico_catalogo],
  ...servico,
}))

/*
 * Unificações de serviços do Catálogo (Documento Mestre §12.7): o serviço
 * unificado passa a ser apresentado como o serviço principal nos registros
 * históricos e relatórios. Dados fixos, sem operação de gerenciamento: o CRUD
 * da unificação fica para a etapa do Catálogo. Usado somente pelo relatório de
 * produtividade; não altera a busca do Catálogo nem o Checklist.
 * Formato: { id_servico_unificado, id_servico_principal }.
 */
export const unificacoesServicos = []
