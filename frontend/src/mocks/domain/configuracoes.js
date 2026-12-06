import { slaPadrao } from '../data/configuracoes'
import { forbidden, insert, invalid, requireById, temPerfil } from './base'

/*
 * Configurações Gerenciais (RN §6, §7 e §10.1) — responsabilidade do Gerente —
 * e dados editáveis em Meu Perfil (RN §12.2).
 */

function exigirGerente(db, usuario) {
  if (!temPerfil(db, usuario, 'gerente')) {
    throw forbidden('Configuração disponível apenas para o perfil Gerente.')
  }
}

/** Limite simultâneo por Equipe, com histórico (RN §7). */
export function atualizarLimite({ db, usuario, agora }, idEquipe, { limite }) {
  exigirGerente(db, usuario)
  const equipe = requireById(db, 'equipes', idEquipe, 'Equipe')
  if (equipe.limite_demandas_simultaneas == null) {
    throw invalid('O limite simultâneo não se aplica a esta Equipe.')
  }
  const valor = Number(limite)
  if (!Number.isInteger(valor) || valor < 1) {
    throw invalid('O limite deve ser um número inteiro maior que zero.')
  }

  insert(db, 'historicoLimites', {
    id_equipe: equipe.id_equipe,
    valor_anterior: equipe.limite_demandas_simultaneas,
    valor_novo: valor,
    id_usuario: usuario.id_usuario,
    data_hora: agora,
  })
  equipe.limite_demandas_simultaneas = valor
  return equipe
}

function validarSla(db, { calendario, prazos }) {
  const { dias_semana: dias, hora_inicio: inicio, hora_fim: fim } = calendario
  const hora = /^([01]\d|2[0-3]):[0-5]\d$/
  if (!dias?.length || dias.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
    throw invalid('Informe ao menos um dia de expediente.')
  }
  if (!hora.test(inicio) || !hora.test(fim) || inicio >= fim) {
    throw invalid('O horário de início deve ser anterior ao de término.')
  }
  for (const intervalo of calendario.intervalos ?? []) {
    if (
      !hora.test(intervalo.inicio) ||
      !hora.test(intervalo.fim) ||
      intervalo.inicio >= intervalo.fim
    ) {
      throw invalid('Intervalo de expediente inválido.')
    }
  }
  for (const prazo of prazos) {
    requireById(db, 'tiposServico', prazo.id_tipo_servico, 'Tipo de Serviço')
    requireById(db, 'prioridades', prazo.id_prioridade, 'Prioridade')
    if (!(Number(prazo.prazo_resolucao_horas) > 0)) {
      throw invalid('Os prazos devem ser maiores que zero.')
    }
  }
}

/** Grava uma nova versão da configuração de SLA (RN §6: versões e autor). */
function novaVersao(db, usuario, agora, config, descricao) {
  const sla = db.configuracaoSla
  const atual = db.versoesSla.find((v) => v.data_fim == null)
  if (atual) atual.data_fim = agora

  const numero = sla.numero_versao + 1
  insert(db, 'versoesSla', {
    numero_versao: numero,
    descricao,
    id_usuario_autor: usuario.id_usuario,
    data_inicio: agora,
    data_fim: null,
    ...structuredClone(config),
  })
  Object.assign(sla, structuredClone(config), { numero_versao: numero })
  return sla
}

/**
 * Atualiza calendário e prazos. O alerta de 80% foi aprovado e não é
 * configurável. Os novos prazos valem para as Demandas classificadas depois
 * da alteração; as existentes mantêm o SLA já atribuído.
 */
export function atualizarSla({ db, usuario, agora }, dados) {
  exigirGerente(db, usuario)
  const atual = db.configuracaoSla
  const prazos = atual.prazos.map((p) => {
    const alterado = dados.prazos?.find(
      (n) =>
        Number(n.id_tipo_servico) === p.id_tipo_servico &&
        Number(n.id_prioridade) === p.id_prioridade,
    )
    return alterado ? { ...p, prazo_resolucao_horas: Number(alterado.prazo_resolucao_horas) } : p
  })
  const config = {
    calendario: { ...atual.calendario, ...dados.calendario },
    alerta_percentual: atual.alerta_percentual,
    prazos,
  }
  validarSla(db, config)
  return novaVersao(
    db,
    usuario,
    agora,
    config,
    dados.descricao?.trim() || 'Parâmetros de SLA atualizados',
  )
}

export function restaurarSlaPadrao({ db, usuario, agora }) {
  exigirGerente(db, usuario)
  return novaVersao(db, usuario, agora, slaPadrao(), 'Configuração padrão restaurada')
}

/** Meu Perfil: o usuário edita apenas o próprio nome completo e a foto (RN §12.2). */
export function atualizarMeuPerfil({ usuario }, { nome_completo: nome, avatar }) {
  if (nome !== undefined) {
    const texto = nome?.trim()
    if (!texto) throw invalid('Informe o nome completo.')
    usuario.nome_completo = texto
  }
  if (avatar !== undefined) usuario.avatar = avatar || null
  return usuario
}
