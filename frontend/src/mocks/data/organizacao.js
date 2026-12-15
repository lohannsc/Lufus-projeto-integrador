/*
 * Estrutura organizacional e usuários (RN §8 e §9).
 *
 * Operação → Departamento → Equipe. A estrutura padrão (Central de Triagem com as
 * equipes Triagem, Validação e Vencimento) é protegida (`padrao`, M-21). Nomes de pessoas,
 * departamentos e equipes vêm dos protótipos.
 *
 * Vínculos de atendente e de supervisão têm início e fim, preservando o
 * histórico (RN §9). O limite de Demandas simultâneas é configurado por Equipe
 * e só se aplica aos Atendentes Técnicos (RN §7; M-08).
 */

export const operacao = {
  id_operacao: 1,
  nome: 'Lufus Helpdesk',
  email_atendimento: 'suporte@empresa.com.br',
  data_criacao: '2025-01-06T11:00:00.000Z',
  ativo: true,
}

export const departamentos = [
  {
    id_departamento: 1,
    id_operacao: 1,
    nome: 'Central de Triagem',
    padrao: true,
    ativo: true,
    data_criacao: '2025-01-06T11:00:00.000Z',
  },
  {
    id_departamento: 2,
    id_operacao: 1,
    nome: 'Tecnologia da Informação',
    padrao: false,
    ativo: true,
    data_criacao: '2025-01-08T12:00:00.000Z',
  },
  {
    id_departamento: 3,
    id_operacao: 1,
    nome: 'Sistemas Corporativos',
    padrao: false,
    ativo: true,
    data_criacao: '2025-01-08T12:30:00.000Z',
  },
]

const equipe = (id_equipe, id_departamento, nome, limite, padrao = false) => ({
  id_equipe,
  id_departamento,
  nome,
  padrao,
  ativo: true,
  // Equipes da Central não têm Atendentes Técnicos: o limite não se aplica.
  limite_demandas_simultaneas: limite,
  data_criacao: '2025-01-08T13:00:00.000Z',
})

export const equipes = [
  equipe(1, 1, 'Triagem', null, true),
  equipe(2, 1, 'Validação', null, true),
  equipe(8, 1, 'Vencimento', null, true),
  equipe(3, 2, 'Infraestrutura & Redes', 5),
  equipe(4, 2, 'Suporte Estações de Trabalho', 5),
  equipe(5, 2, 'Suporte Interno', 4),
  equipe(6, 3, 'ERP & Fiscal', 5),
  equipe(7, 3, 'Acessos e Permissões', 5),
]

/*
 * `ids_perfil_acesso` é uma lista porque uma conta pode acumular Administrador e
 * Gerente (RN §8.1); o banco atual tem um único `id_perfil_acesso` (M-17).
 * `id_funcao_operacional` nulo = Não alocado (RN §8.1; M-16).
 * `username` segue nomeSobrenomeNNN com numeração global (RN §8.3; M-14).
 */
const usuario = (id, nome, username, perfil, funcao, extra = {}) => ({
  id_usuario: id,
  id_operacao: 1,
  nome_completo: nome,
  username,
  email: `${nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ /g, '.')}@empresa.com.br`,
  avatar: null,
  ids_perfil_acesso: [perfil],
  id_funcao_operacional: funcao,
  ativo: true,
  alteracao_senha_obrigatoria: false,
  data_criacao: '2025-02-03T12:00:00.000Z',
  ...extra,
})

export const usuarios = [
  usuario(1, 'Renata Almeida', 'renataAlmeida001', 1, 1),
  usuario(2, 'Helena Oliveira', 'helenaOliveira002', 2, 2),
  usuario(3, 'Bruno Santos', 'brunoSantos003', 3, 3),
  usuario(4, 'Lucas Ferreira', 'lucasFerreira004', 5, 5),
  usuario(5, 'Camila Duarte', 'camilaDuarte005', 4, 4),
  // Perfil definido e função ainda não alocada pela Gerência (tela de Alocação).
  usuario(6, 'Beatriz Costa', 'beatrizCosta006', 4, null, {
    alteracao_senha_obrigatoria: true,
    data_criacao: '2026-11-30T13:00:00.000Z',
  }),
  usuario(7, 'Rafael Lima', 'rafaelLima007', 3, 3),
  usuario(8, 'Marina Costa', 'marinaCosta008', 4, 4),
  // Inativo: o número 009 permanece reservado (RN §8.3 e §8.5).
  usuario(9, 'Thiago Mendes', 'thiagoMendes009', 4, null, { ativo: false }),
  usuario(10, 'Paulo Henrique', 'pauloHenrique010', 4, 4),
  usuario(11, 'Fernanda Alves', 'fernandaAlves011', 5, 5),
  usuario(12, 'Carlos Menezes', 'carlosMenezes012', 3, 3),
]

const desde = '2025-02-10T11:00:00.000Z'

/** Atendentes (técnicos e de triagem) por Equipe. */
export const equipeAtendentes = [
  {
    id_equipe_atendente: 1,
    id_equipe: 1,
    id_usuario: 4,
    data_inicio_vinculo: desde,
    data_fim_vinculo: null,
  },
  {
    id_equipe_atendente: 2,
    id_equipe: 2,
    id_usuario: 11,
    data_inicio_vinculo: desde,
    data_fim_vinculo: null,
  },
  {
    id_equipe_atendente: 3,
    id_equipe: 3,
    id_usuario: 5,
    data_inicio_vinculo: desde,
    data_fim_vinculo: null,
  },
  {
    id_equipe_atendente: 4,
    id_equipe: 5,
    id_usuario: 8,
    data_inicio_vinculo: desde,
    data_fim_vinculo: null,
  },
  {
    id_equipe_atendente: 5,
    id_equipe: 5,
    id_usuario: 10,
    data_inicio_vinculo: desde,
    data_fim_vinculo: null,
  },
  // Vínculo encerrado antes da inativação de Thiago Mendes: histórico preservado.
  {
    id_equipe_atendente: 6,
    id_equipe: 3,
    id_usuario: 9,
    data_inicio_vinculo: desde,
    data_fim_vinculo: '2026-08-14T20:00:00.000Z',
  },
]

/** Supervisão no nível de Equipe (RN §9). */
export const equipeSupervisores = [
  {
    id_equipe_supervisor: 1,
    id_equipe: 3,
    id_usuario: 3,
    data_inicio_vinculo: desde,
    data_fim_vinculo: null,
  },
  {
    id_equipe_supervisor: 2,
    id_equipe: 6,
    id_usuario: 7,
    data_inicio_vinculo: desde,
    data_fim_vinculo: null,
  },
  {
    id_equipe_supervisor: 3,
    id_equipe: 7,
    id_usuario: 7,
    data_inicio_vinculo: desde,
    data_fim_vinculo: null,
  },
]

/** Supervisão no nível de Departamento (RN §9 e §9.1). */
export const departamentoSupervisores = [
  {
    id_departamento_supervisor: 1,
    id_departamento: 2,
    id_usuario: 12,
    data_inicio_vinculo: desde,
    data_fim_vinculo: null,
  },
]
