import { categorias, servicos, subcategorias, tipo, tiposServico } from './data/catalogo'
import { gruposServicos, servicosCatalogo, unificacoesServicos } from './data/catalogoServicos'
import { configuracaoSlaInicial, historicoLimites } from './data/configuracoes'
import { registrarLimite } from './domain/configuracoes'
import {
  departamentoSupervisores,
  departamentos,
  equipeAtendentes,
  equipeSupervisores,
  equipes,
  operacao,
  usuarios,
} from './data/organizacao'
import {
  funcoesOperacionais,
  perfisAcesso,
  prioridades,
  statusDemanda,
  statusTicket,
} from './data/referencias'
import { byId } from './domain/base'
import {
  assumirDemanda,
  enviarParaValidacao,
  registrarAssentamentoDemanda,
  retirarDemanda,
  validarDemanda,
  processarVencimentos,
} from './domain/demandas'
import { adicionarServicoRealizado, marcarServicoRealizado } from './domain/checklist'
import {
  cancelarTicket,
  criarDemanda,
  atribuirTicket,
  receberTicket,
  registrarAssentamentoTicket,
  encerrarTicket,
} from './domain/tickets'
import { iniciarTriagem } from './domain/statusTicket'

/*
 * Monta o banco simulado. Tabelas de referência e estrutura são copiadas dos
 * arquivos em data/; Tickets e Demandas são produzidos executando as mesmas
 * operações de domínio usadas pelos handlers, em ordem cronológica, o que
 * garante histórico, atribuições, status e SLA coerentes entre si.
 *
 * As datas são relativas a `agora` (minutos atrás), para que a demonstração
 * mantenha prazos plausíveis em qualquer dia.
 */

const U = {
  renata: 1,
  helena: 2,
  bruno: 3,
  lucas: 4,
  camila: 5,
  rafael: 7,
  marina: 8,
  paulo: 10,
  fernanda: 11,
}
const P = { baixa: 1, media: 2, alta: 3, critica: 4 }

function baseDb() {
  const { configuracaoSla, versoesSla } = configuracaoSlaInicial()
  return structuredClone({
    operacao,
    departamentos,
    equipes,
    usuarios,
    equipeAtendentes,
    equipeSupervisores,
    departamentoSupervisores,
    perfisAcesso,
    funcoesOperacionais,
    statusTicket,
    statusDemanda,
    prioridades,
    categorias,
    subcategorias,
    tiposServico,
    servicos,
    gruposServicos,
    servicosCatalogo,
    unificacoesServicos: structuredClone(unificacoesServicos),
    configuracaoSla,
    versoesSla,
    tickets: [],
    mensagens: [],
    demandas: [],
    atribuicoesDemanda: [],
    atribuicoesTicket: [],
    assentamentos: [],
    checklists: [],
    itensChecklist: [],
    // Origem canônica de eventos auditáveis (PA-14.3): Histórico do Fluxo,
    // Serviços Realizados, limites e demais módulos leem esta coleção.
    eventos: [],
  })
}

export function createSeed(agora = new Date()) {
  const db = baseDb()
  // Alterações de limite já existentes na carga inicial, gravadas como eventos.
  for (const h of historicoLimites) {
    registrarLimite(
      db,
      byId(db, 'equipes', h.id_equipe),
      h.valor_anterior,
      h.valor_novo,
      h.id_usuario,
      h.data_hora,
    )
  }
  const now = new Date(agora).getTime()
  const at = (minutosAtras) => new Date(now - minutosAtras * 60_000).toISOString()
  const ctx = (idUsuario, minutosAtras) => ({
    db,
    usuario: byId(db, 'usuarios', idUsuario),
    agora: at(minutosAtras),
  })

  /** Inclui serviços do Catálogo no registro do responsável: [id_servico_catalogo, marcado]. */
  const servicosRealizados = (contexto, idDemanda, servicos) => {
    for (const [idServico, marcado] of servicos) {
      const item = adicionarServicoRealizado(contexto, idDemanda, {
        id_servico_catalogo: idServico,
      })
      if (marcado) marcarServicoRealizado(contexto, item.id_item_checklist, { marcado: true })
    }
  }

  /** Cria a Demanda com o número exibido nos protótipos (DM-xxxx; M-10). */
  const demanda = (idTicket, numero, minutos, dados) =>
    criarDemanda(ctx(U.lucas, minutos), idTicket, dados, { numero }).id_demanda

  const ticket = (minutos, dados, triagem = U.lucas) => {
    // Recebido por e-mail: nasce Na fila (PA-3.1). Com responsável na Central,
    // a triagem foi iniciada (PA-3.2: Em triagem).
    const t = receberTicket(db, dados, at(minutos))
    if (triagem != null) {
      atribuirTicket(db, t, triagem, at(minutos))
      iniciarTriagem(db, t, { agora: at(minutos), idUsuario: triagem })
    }
    return t
  }

  // TK-2461 — encerrado pela Triagem após a validação da única Demanda.
  const t2461 = ticket(4320, {
    numero_ticket: 2461,
    nome_solicitante: 'Ana Paula Souza',
    email_solicitante: 'ana.paula@empresa.com.br',
    assunto: 'Instalação de leitor de certificado digital A3',
    descricao_inicial:
      'Bom dia. Recebi o leitor de certificado digital A3, mas a estação não reconhece o dispositivo. Podem instalar o driver?',
  })
  const d7788 = demanda(t2461.id_ticket, 7788, 4280, {
    titulo: 'Instalar driver do leitor de certificado A3',
    descricao:
      'Instalar e testar o driver do leitor de certificado digital A3 na estação da solicitante.',
    id_subcategoria: 5,
    id_tipo_servico: tipo(5, 'Requisição'),
    id_servico: 6,
    id_prioridade: P.baixa,
  })
  assumirDemanda(ctx(U.camila, 4200), d7788)
  servicosRealizados(ctx(U.camila, 3000), d7788, [[7, true]])
  enviarParaValidacao(ctx(U.camila, 2990), d7788)
  validarDemanda(ctx(U.fernanda, 2900), d7788, { decisao: 'aprovar' })
  // Encerramento por ação da Triagem (nunca automático).
  encerrarTicket(ctx(U.lucas, 2880), t2461.id_ticket, {
    mensagem_final:
      'Olá, Ana Paula. O leitor de certificado foi instalado e testado. Atendimento encerrado.',
  })

  // TK-2459 — cancelado antes de qualquer encaminhamento.
  const t2459 = ticket(3900, {
    numero_ticket: 2459,
    nome_solicitante: 'Roberto Lima',
    email_solicitante: 'roberto.lima@empresa.com.br',
    assunto: 'Encaminhamento: convite de reunião',
    descricao_inicial: 'Segue o convite da reunião de planejamento.',
  })
  cancelarTicket(ctx(U.lucas, 3880), t2459.id_ticket, {
    justificativa: 'Mensagem enviada ao suporte por engano.',
  })

  // TK-2472 — Demanda validada; Ticket Em andamento, pronto para a Triagem encerrar.
  const t2472 = ticket(2700, {
    numero_ticket: 2472,
    nome_solicitante: 'Carla Nunes',
    email_solicitante: 'carla.nunes@empresa.com.br',
    assunto: 'Substituição de teclado com defeito na recepção',
    descricao_inicial: 'O teclado da recepção está com várias teclas sem funcionar.',
  })
  const d7790 = demanda(t2472.id_ticket, 7790, 2680, {
    titulo: 'Substituir teclado da recepção',
    descricao: 'Substituir o teclado com defeito da estação da recepção.',
    id_subcategoria: 7,
    id_tipo_servico: tipo(7, 'Incidente'),
    id_servico: 7,
    id_prioridade: P.media,
  })
  assumirDemanda(ctx(U.marina, 2600), d7790)
  servicosRealizados(ctx(U.marina, 2400), d7790, [[6, true]])
  enviarParaValidacao(ctx(U.marina, 2390), d7790)
  validarDemanda(ctx(U.fernanda, 1500), d7790, { decisao: 'aprovar' })

  // TK-2476 — Demanda em atendimento na equipe ERP & Fiscal.
  const t2476 = ticket(2000, {
    numero_ticket: 2476,
    nome_solicitante: 'Sérgio Araújo',
    email_solicitante: 'sergio.araujo@empresa.com.br',
    assunto: 'Erro na emissão de nota fiscal',
    descricao_inicial: 'O ERP retorna rejeição 539 ao transmitir a NF-e de saída.',
  })
  const d7797 = demanda(t2476.id_ticket, 7797, 1980, {
    titulo: 'Corrigir rejeição na transmissão de NF-e',
    descricao: 'Analisar a rejeição 539 retornada na transmissão da NF-e de saída.',
    id_subcategoria: 10,
    id_tipo_servico: tipo(10, 'Incidente'),
    id_servico: 10,
    id_prioridade: P.alta,
  })
  // A demanda fiscal permanece na equipe ERP & Fiscal, sob supervisão de Rafael.
  assumirDemanda(ctx(U.rafael, 1900), d7797)

  // TK-2480 — Demanda de Suporte Interno atribuída ao Paulo.
  const t2480 = ticket(1850, {
    numero_ticket: 2480,
    nome_solicitante: 'Juliana Martins',
    email_solicitante: 'juliana.martins@empresa.com.br',
    assunto: 'Teclado da estação de trabalho com falha',
    descricao_inicial: 'Algumas teclas do teclado da estação de trabalho não respondem.',
  })
  const d7820 = demanda(t2480.id_ticket, 7820, 1800, {
    titulo: 'Substituir teclado da estação de trabalho',
    descricao: 'Verificar e substituir o teclado com falha na estação de trabalho.',
    id_subcategoria: 7,
    id_tipo_servico: tipo(7, 'Incidente'),
    id_servico: 7,
    id_prioridade: P.media,
  })
  assumirDemanda(ctx(U.paulo, 1750), d7820)

  // TK-2478 — Demanda aguardando validação na fila da Central.
  const t2478 = ticket(1700, {
    numero_ticket: 2478,
    nome_solicitante: 'Patrícia Gomes',
    email_solicitante: 'patricia.gomes@empresa.com.br',
    assunto: 'Certificado digital A3 para emissão de notas',
    descricao_inicial:
      'Preciso configurar meu certificado digital A3 para assinar as notas fiscais.',
  })
  const d7799 = demanda(t2478.id_ticket, 7799, 1680, {
    titulo: 'Configurar certificado digital A3',
    descricao: 'Configurar o certificado digital A3 da solicitante na estação de trabalho.',
    id_subcategoria: 5,
    id_tipo_servico: tipo(5, 'Requisição'),
    id_servico: 6,
    id_prioridade: P.baixa,
  })
  assumirDemanda(ctx(U.camila, 1600), d7799)
  servicosRealizados(ctx(U.camila, 420), d7799, [[7, true]])
  enviarParaValidacao(ctx(U.camila, 410), d7799)

  // TK-2481 — Demanda retirada pelo Supervisor: Pendente em atendimento.
  const t2481 = ticket(1500, {
    numero_ticket: 2481,
    nome_solicitante: 'Eduardo Martins',
    email_solicitante: 'eduardo.martins@empresa.com.br',
    assunto: 'Regra de firewall para o ERP',
    descricao_inicial: 'O novo servidor do ERP precisa de liberação de porta no firewall.',
  })
  const d7802 = demanda(t2481.id_ticket, 7802, 1480, {
    titulo: 'Liberar regra de firewall do ERP',
    descricao: 'Criar regra de firewall para o novo servidor do ERP.',
    id_subcategoria: 4,
    id_tipo_servico: tipo(4, 'Requisição'),
    id_servico: 5,
    id_prioridade: P.media,
  })
  assumirDemanda(ctx(U.camila, 1400), d7802)
  // Registro de Camila, preservado como somente leitura após a retirada (§12.2).
  servicosRealizados(ctx(U.camila, 1350), d7802, [
    [2, true],
    [4, false],
  ])
  registrarAssentamentoDemanda(ctx(U.camila, 1300), d7802, {
    conteudo: 'Aguardando a janela de manutenção para aplicar a regra.',
  })
  retirarDemanda(ctx(U.bruno, 600), d7802, {
    observacao: 'Redistribuição de carga da equipe.',
  })

  // TK-2483 — duas Demandas independentes (protótipo Detalhes do Ticket).
  const t2483 = ticket(1110, {
    numero_ticket: 2483,
    nome_solicitante: 'Marcos Silva',
    email_solicitante: 'marcos.silva@empresa.com.br',
    assunto: 'Falha de autenticação na VPN corporativa',
    descricao_inicial:
      'Olá equipe de suporte, após a atualização do sistema operacional hoje pela manhã não consigo autenticar na VPN corporativa nem acessar o diretório compartilhado do setor financeiro. Preciso de apoio urgente para voltar a operar remotamente.',
  })
  const d7811 = demanda(t2483.id_ticket, 7811, 1070, {
    titulo: 'Restabelecer acesso à VPN corporativa',
    descricao:
      'Verificar e restabelecer o acesso do solicitante à VPN corporativa. Usuário relata falha na autenticação desde a manhã, mesmo após reiniciar a estação de trabalho.',
    id_subcategoria: 1,
    id_tipo_servico: tipo(1, 'Incidente'),
    id_servico: 1,
    id_prioridade: P.alta,
  })
  const d7804 = demanda(t2483.id_ticket, 7804, 1069, {
    titulo: 'Liberação de acesso ao compartilhamento financeiro',
    descricao: 'Liberar o acesso do solicitante ao diretório compartilhado do setor financeiro.',
    id_subcategoria: 11,
    id_tipo_servico: tipo(11, 'Requisição'),
    id_servico: 11,
    id_prioridade: P.baixa,
  })
  registrarAssentamentoTicket(ctx(U.lucas, 1068), t2483.id_ticket, {
    conteudo:
      'Ticket classificado e desdobrado em duas demandas independentes: VPN (Infraestrutura) e permissão de pasta (Sistemas Corporativos).',
  })
  assumirDemanda(ctx(U.camila, 120), d7811)
  // Um serviço realizado (marcado) e um ainda não realizado (desmarcado).
  servicosRealizados(ctx(U.camila, 10), d7811, [
    [3, true],
    [1, false],
  ])
  registrarAssentamentoDemanda(ctx(U.camila, 5), d7811, {
    conteudo:
      'Cliente VPN atualizado. Aguardando confirmação de teste de ping interno com o solicitante.',
  })
  assumirDemanda(ctx(U.rafael, 900), d7804)
  servicosRealizados(ctx(U.rafael, 300), d7804, [[10, true]])
  enviarParaValidacao(ctx(U.rafael, 290), d7804)

  // TK-2486 — Demanda devolvida pela Central: Em revisão.
  const t2486 = ticket(1000, {
    numero_ticket: 2486,
    nome_solicitante: 'Juliana Rocha',
    email_solicitante: 'juliana.rocha@empresa.com.br',
    assunto: 'Acesso ao compartilhamento de projetos',
    descricao_inicial: 'Não consigo acessar a pasta de projetos pela VPN.',
  })
  const d7815 = demanda(t2486.id_ticket, 7815, 980, {
    titulo: 'Liberar acesso à VPN para pasta de projetos',
    descricao: 'Liberar o perfil de VPN que permite o acesso à pasta de projetos.',
    id_subcategoria: 1,
    id_tipo_servico: tipo(1, 'Requisição'),
    id_servico: 2,
    id_prioridade: P.baixa,
  })
  assumirDemanda(ctx(U.camila, 900), d7815)
  enviarParaValidacao(ctx(U.camila, 500), d7815)
  validarDemanda(ctx(U.fernanda, 300), d7815, {
    decisao: 'devolver',
    parecer: 'A solicitante informou que o acesso ainda falha. Verificar o perfil de VPN aplicado.',
  })

  // TK-2487 — Demanda em atendimento na equipe Suporte Interno.
  const t2487 = ticket(800, {
    numero_ticket: 2487,
    nome_solicitante: 'Daniel Pereira',
    email_solicitante: 'daniel.pereira@empresa.com.br',
    assunto: 'Solicitar novo equipamento',
    descricao_inicial:
      'Novo colaborador do comercial precisa de notebook a partir de segunda-feira.',
  })
  const d7816 = demanda(t2487.id_ticket, 7816, 780, {
    titulo: 'Entregar notebook para novo colaborador',
    descricao: 'Preparar e entregar notebook para o novo colaborador do comercial.',
    id_subcategoria: 8,
    id_tipo_servico: tipo(8, 'Requisição'),
    id_servico: 8,
    id_prioridade: P.baixa,
  })
  assumirDemanda(ctx(U.marina, 700), d7816)

  // TK-2489 — Demanda em atendimento (Minha Fila de Demandas).
  const t2489 = ticket(600, {
    numero_ticket: 2489,
    nome_solicitante: 'Fábio Teixeira',
    email_solicitante: 'fabio.teixeira@empresa.com.br',
    assunto: 'Certificado Wi-Fi corporativo',
    descricao_inicial: 'Meu notebook não conecta mais ao Wi-Fi corporativo após a troca de senha.',
  })
  const d7814 = demanda(t2489.id_ticket, 7814, 590, {
    titulo: 'Reinstalar certificado do Wi-Fi corporativo',
    descricao: 'Reinstalar o certificado do Wi-Fi corporativo no notebook do solicitante.',
    id_subcategoria: 2,
    id_tipo_servico: tipo(2, 'Requisição'),
    id_servico: 3,
    id_prioridade: P.media,
  })
  assumirDemanda(ctx(U.camila, 400), d7814)

  // TK-2493 — Demanda nova, Pendente na fila da equipe.
  const t2493 = ticket(150, {
    numero_ticket: 2493,
    nome_solicitante: 'Vanessa Ribeiro',
    email_solicitante: 'vanessa.ribeiro@empresa.com.br',
    assunto: 'Troca de porta no switch',
    descricao_inicial: 'O ponto de rede da sala 12 parou de funcionar.',
  })
  demanda(t2493.id_ticket, 7818, 140, {
    titulo: 'Trocar porta do switch da sala 12',
    descricao: 'Testar o ponto de rede e trocar a porta do switch da sala 12.',
    id_subcategoria: 3,
    id_tipo_servico: tipo(3, 'Incidente'),
    id_servico: 4,
    id_prioridade: P.alta,
  })

  // TK-2494 — analisado; Demandas ainda não criadas.
  ticket(90, {
    numero_ticket: 2494,
    nome_solicitante: 'Eduardo Martins',
    email_solicitante: 'eduardo.martins@empresa.com.br',
    assunto: 'Erro de permissão no módulo fiscal do ERP',
    descricao_inicial:
      'Ao abrir o módulo fiscal aparece "acesso negado" para toda a equipe contábil.',
  })

  // TK-2495 — recém-recebido, em análise e sem responsável na Central.
  ticket(
    20,
    {
      numero_ticket: 2495,
      nome_solicitante: 'Luana Freitas',
      email_solicitante: 'luana.freitas@empresa.com.br',
      assunto: 'Impressora do financeiro sem conexão',
      descricao_inicial: 'A impressora do financeiro não aparece mais na rede desde ontem.',
    },
    null,
  )

  // Monitoramento do SLA: Demandas vencidas vão para a fila Vencida da Central.
  processarVencimentos(db, at(0))

  return db
}
