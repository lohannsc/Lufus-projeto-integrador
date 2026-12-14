import { slaPadrao } from '../data/configuracoes'
import { registrarEvento, rotuloUsuario } from './auditoria'
import { byId, forbidden, insert, invalid, requireById, temPerfil } from './base'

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

  const anterior = equipe.limite_demandas_simultaneas
  equipe.limite_demandas_simultaneas = valor
  if (anterior !== valor) registrarLimite(db, equipe, anterior, valor, usuario.id_usuario, agora)
  return equipe
}

/**
 * Alteração do limite na origem canônica de eventos (PA-14.3). O histórico
 * do limite exibido em Configurações é a projeção desses eventos.
 */
export function registrarLimite(db, equipe, anterior, valor, idUsuario, agora) {
  return registrarEvento(db, {
    tipo: 'LIMITE_DEMANDAS_ALTERADO',
    idUsuario,
    agora,
    descricao: `Limite de Demandas simultâneas da Equipe ${equipe.nome} alterado de ${anterior} para ${valor}`,
    entidade: { tipo: 'Equipe', id: equipe.id_equipe, rotulo: `Equipe ${equipe.nome}` },
    chaves: { id_equipe: equipe.id_equipe, valor_anterior: anterior, valor_novo: valor },
    metadados: {
      valoresAnteriores: { 'Limite simultâneo': String(anterior) },
      valoresNovos: { 'Limite simultâneo': String(valor) },
    },
  })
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

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

/** Parâmetros de SLA em pares rótulo → valor legível, para comparar versões. */
function parametrosLegiveis(db, config) {
  const { calendario } = config
  const valores = {
    'Dias de expediente': [...calendario.dias_semana]
      .sort()
      .map((d) => DIAS[d])
      .join(', '),
    Expediente: `${calendario.hora_inicio}–${calendario.hora_fim}`,
    Intervalos:
      (calendario.intervalos ?? []).map((i) => `${i.inicio}–${i.fim}`).join(', ') || 'Nenhum',
  }
  for (const prazo of config.prazos) {
    // O Tipo de Serviço se repete por Subcategoria: a chave inclui as duas.
    const tipo = byId(db, 'tiposServico', prazo.id_tipo_servico)
    const subcategoria = byId(db, 'subcategorias', tipo.id_subcategoria)
    const prioridade = byId(db, 'prioridades', prazo.id_prioridade)
    valores[`Prazo ${subcategoria.nome} › ${tipo.nome} / ${prioridade.nome}`] =
      `${prazo.prazo_resolucao_horas} h`
  }
  return valores
}

/** Somente os parâmetros que mudaram entre duas configurações. */
function diferencas(db, antes, depois) {
  const a = parametrosLegiveis(db, antes)
  const b = parametrosLegiveis(db, depois)
  const chaves = Object.keys(b).filter((k) => a[k] !== b[k])
  return {
    valoresAnteriores: Object.fromEntries(chaves.map((k) => [k, a[k]])),
    valoresNovos: Object.fromEntries(chaves.map((k) => [k, b[k]])),
  }
}

/** Grava uma nova versão da configuração de SLA (RN §6: versões e autor). */
function novaVersao(db, usuario, agora, config, descricao, tipo) {
  const sla = db.configuracaoSla
  const atual = db.versoesSla.find((v) => v.data_fim == null)
  if (atual) atual.data_fim = agora

  const numero = sla.numero_versao + 1
  const { valoresAnteriores, valoresNovos } = diferencas(db, sla, config)
  registrarEvento(db, {
    tipo,
    idUsuario: usuario.id_usuario,
    agora,
    descricao: `${descricao} (versão ${numero} publicada)`,
    entidade: { tipo: 'Configuração de SLA', id: numero, rotulo: `Versão ${numero} do SLA` },
    metadados: {
      valoresAnteriores,
      valoresNovos,
      registrosRelacionados: [`Versão ${sla.numero_versao} do SLA (encerrada)`],
      detalhes: 'Os novos prazos valem para as Demandas criadas a partir desta versão.',
    },
  })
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
    'SLA_ATUALIZADO',
  )
}

export function restaurarSlaPadrao({ db, usuario, agora }) {
  exigirGerente(db, usuario)
  return novaVersao(
    db,
    usuario,
    agora,
    slaPadrao(),
    'Configuração padrão restaurada',
    'SLA_RESTAURADO',
  )
}

/** Meu Perfil: o usuário edita apenas o próprio nome completo e a foto (RN §12.2). */
export function atualizarMeuPerfil({ db, usuario, agora }, { nome_completo: nome, avatar }) {
  const texto = nome === undefined ? undefined : nome?.trim()
  if (texto !== undefined && !texto) throw invalid('Informe o nome completo.')
  const anterior = usuario.nome_completo
  const fotoAnterior = usuario.avatar ?? null
  if (texto !== undefined) usuario.nome_completo = texto
  if (avatar !== undefined) usuario.avatar = avatar || null

  const nomeMudou = usuario.nome_completo !== anterior
  const fotoMudou = (usuario.avatar ?? null) !== fotoAnterior
  if (nomeMudou || fotoMudou) {
    registrarEvento(db, {
      tipo: 'USUARIO_EDITADO',
      idUsuario: usuario.id_usuario,
      agora,
      descricao: `${usuario.nome_completo} atualizou os próprios dados em Meu Perfil`,
      entidade: { tipo: 'Usuário', id: usuario.id_usuario, rotulo: rotuloUsuario(usuario) },
      metadados: {
        valoresAnteriores: nomeMudou ? { 'Nome completo': anterior } : null,
        valoresNovos: nomeMudou ? { 'Nome completo': usuario.nome_completo } : null,
        origemOperacao: 'Meu Perfil',
        // A imagem não é copiada para a auditoria; registra-se só o fato.
        detalhes: fotoMudou
          ? usuario.avatar
            ? 'Foto de perfil alterada.'
            : 'Foto de perfil removida.'
          : null,
      },
    })
  }
  return usuario
}
