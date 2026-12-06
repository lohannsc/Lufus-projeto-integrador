/*
 * Catálogo de classificação (RN §3.2): Departamento → Categoria → Subcategoria
 * → Tipo de Serviço → Serviço. A Subcategoria é vinculada a uma única Equipe,
 * do mesmo Departamento da Categoria. Estrutura equivalente à do banco.
 */

export const categorias = [
  { id_categoria: 1, id_departamento: 2, nome: 'Redes e Conectividade', ativo: true },
  { id_categoria: 2, id_departamento: 2, nome: 'Estações de Trabalho', ativo: true },
  { id_categoria: 3, id_departamento: 3, nome: 'Sistemas Corporativos', ativo: true },
]

export const subcategorias = [
  { id_subcategoria: 1, id_categoria: 1, id_equipe: 3, nome: 'VPN Corporativa', ativo: true },
  { id_subcategoria: 2, id_categoria: 1, id_equipe: 3, nome: 'Wi-Fi Corporativo', ativo: true },
  { id_subcategoria: 3, id_categoria: 1, id_equipe: 3, nome: 'Switches e Cabeamento', ativo: true },
  { id_subcategoria: 4, id_categoria: 1, id_equipe: 3, nome: 'Firewall', ativo: true },
  { id_subcategoria: 5, id_categoria: 2, id_equipe: 3, nome: 'Certificados Digitais', ativo: true },
  { id_subcategoria: 6, id_categoria: 2, id_equipe: 4, nome: 'Sistema Operacional', ativo: true },
  { id_subcategoria: 7, id_categoria: 2, id_equipe: 5, nome: 'Periféricos', ativo: true },
  { id_subcategoria: 8, id_categoria: 2, id_equipe: 5, nome: 'Equipamentos', ativo: true },
  { id_subcategoria: 9, id_categoria: 3, id_equipe: 6, nome: 'Permissões ERP', ativo: true },
  { id_subcategoria: 10, id_categoria: 3, id_equipe: 6, nome: 'Emissão Fiscal', ativo: true },
  {
    id_subcategoria: 11,
    id_categoria: 3,
    id_equipe: 7,
    nome: 'Pastas Compartilhadas',
    ativo: true,
  },
]

/** Cada Subcategoria tem os tipos Incidente e Requisição (ids 2n−1 e 2n). */
export const tiposServico = subcategorias.flatMap(({ id_subcategoria }) => [
  {
    id_tipo_servico: id_subcategoria * 2 - 1,
    id_subcategoria,
    nome: 'Incidente',
    ativo: true,
  },
  {
    id_tipo_servico: id_subcategoria * 2,
    id_subcategoria,
    nome: 'Requisição',
    ativo: true,
  },
])

/** Tipo de Serviço "Incidente" (ímpar) ou "Requisição" (par) de uma Subcategoria. */
export const tipo = (idSubcategoria, nome) =>
  nome === 'Incidente' ? idSubcategoria * 2 - 1 : idSubcategoria * 2

export const servicos = [
  { id_servico: 1, id_tipo_servico: tipo(1, 'Incidente'), nome: 'Reinstalação de cliente VPN' },
  { id_servico: 2, id_tipo_servico: tipo(1, 'Requisição'), nome: 'Liberação de acesso à VPN' },
  {
    id_servico: 3,
    id_tipo_servico: tipo(2, 'Requisição'),
    nome: 'Configuração de certificado Wi-Fi',
  },
  { id_servico: 4, id_tipo_servico: tipo(3, 'Incidente'), nome: 'Troca de porta de switch' },
  { id_servico: 5, id_tipo_servico: tipo(4, 'Requisição'), nome: 'Ajuste de regra de firewall' },
  { id_servico: 6, id_tipo_servico: tipo(5, 'Requisição'), nome: 'Instalação de certificado A3' },
  { id_servico: 7, id_tipo_servico: tipo(7, 'Incidente'), nome: 'Substituição de periférico' },
  { id_servico: 8, id_tipo_servico: tipo(8, 'Requisição'), nome: 'Entrega de equipamento' },
  {
    id_servico: 9,
    id_tipo_servico: tipo(9, 'Requisição'),
    nome: 'Concessão de perfil fiscal ERP',
  },
  { id_servico: 10, id_tipo_servico: tipo(10, 'Incidente'), nome: 'Correção de emissão de NF-e' },
  {
    id_servico: 11,
    id_tipo_servico: tipo(11, 'Requisição'),
    nome: 'Liberação de pasta compartilhada',
  },
].map((servico) => ({ descricao: null, ativo: true, ...servico }))
