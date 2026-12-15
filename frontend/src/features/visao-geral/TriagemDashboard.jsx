import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import { PATHS, caminhoTicket, caminhoValidacao } from '@/app/paths'
import { useDemandas, useReferencias, useTickets } from '@/services/queries'
import {
  AcessoRapido,
  AguardarDados,
  BlocoAcesso,
  ColunaGestao,
  Destaque,
  GraficoDistribuicao,
  Indicador,
  ItemGestao,
  LayoutV2,
  ItemCompacto,
  ItemRegistro,
  ListaVazia,
  Metrica,
  Painel,
  PainelDesempenho,
  PainelLateral,
} from './componentes'
import {
  codigosFinalizadores,
  comStatus,
  contarPor,
  dataRelativa,
  estaAtiva,
  nosUltimosDias,
  plural,
} from './indicadores'

/*
 * Tela 13 — Visão Geral do Atendente de Triagem (dashboard_atendente_de_triagem).
 * Operação da Central (RN §3, §5 e §11): Tickets a analisar, Tickets em
 * acompanhamento do usuário, Demandas em validação e encerramentos.
 *
 * "Em acompanhamento" conta todos os Tickets ativos do usuário fora da fila
 * (Em triagem, Demandas geradas, Distribuído, Em andamento e Em validação;
 * M-01). O painel "Tickets em triagem" lista os que ainda dependem da Central:
 * Em triagem e Demandas geradas (Demandas aguardando encaminhamento, PA-3).
 * "Tickets triados" conta os Tickets sob responsabilidade do usuário que já
 * saíram de "Na fila". O tempo médio de triagem depende do histórico de
 * cada Ticket, que a listagem não traz: a métrica aparece sem valor.
 * As ações levam às telas da Triagem (Detalhes do Ticket e Validação de Demandas).
 */
export default function TriagemDashboard({ user }) {
  const tickets = useTickets()
  const validacao = useDemandas({ status: ['aguardando-validacao'] })
  const demandas = useDemandas()
  const referencias = useReferencias()

  return (
    <AguardarDados queries={[tickets, validacao, demandas, referencias]}>
      {() => (
        <Conteudo
          user={user}
          tickets={tickets.data}
          validacao={validacao.data}
          demandas={demandas.data}
          referencias={referencias.data}
        />
      )}
    </AguardarDados>
  )
}

function Conteudo({ user, tickets, validacao, demandas, referencias }) {
  const agora = new Date()
  // Gráficos: demandas ativas (geradas pela Central) e as devolvidas para revisão.
  const ativas = demandas.filter(estaAtiva(codigosFinalizadores(referencias.status_demanda)))
  const emRevisao = comStatus(ativas, 'em-revisao')
  // Na fila: aguardando a análise da Central (Documento Mestre §7.2).
  const aguardandoAnalise = comStatus(tickets, 'na-fila')
  const meus = tickets.filter((t) => t.responsavel_triagem?.id_usuario === user.id)
  const emTriagem = comStatus(meus, 'em-triagem', 'demandas-geradas')
  const acompanhamento = comStatus(
    meus,
    'em-triagem',
    'demandas-geradas',
    'distribuido',
    'em-andamento',
    'em-validacao',
  )
  const encerrados = nosUltimosDias(comStatus(tickets, 'encerrado'), 'data_encerramento', 7, agora)
  const triados = meus.filter((t) => t.status != null && t.status.codigo !== 'na-fila')

  return (
    <LayoutV2
      destaque={
        <Destaque
          titulo="Central de Triagem"
          descricao="Entrada de tickets, sua fila de análise e validações pendentes."
          etiqueta="Atendente de Triagem"
          contador={`${plural(aguardandoAnalise.length, 'ticket')} na fila · ${plural(validacao.length, 'validação', 'validações')} pendentes`}
          label="Indicadores da Central"
        >
          <Indicador
            label="Aguardando análise"
            value={aguardandoAnalise.length}
            helper="Status: Na fila"
            tone="warning"
          />
          <Indicador
            label="Em acompanhamento"
            value={acompanhamento.length}
            helper="Na minha fila de tickets"
            tone="info"
          />
          <Indicador
            label="Em validação"
            value={validacao.length}
            helper="Prontas para revisão"
            tone={validacao.length ? 'limite' : 'neutral'}
          />
          <Indicador
            label="Encerrados (7 dias)"
            value={encerrados.length}
            helper="Tickets encerrados pela Central"
            tone="success"
          />
        </Destaque>
      }
      acesso={
        <AcessoRapido titulo="Triagem & Filas" label="Triagem e filas">
          <BlocoAcesso
            to={PATHS.triagem}
            icon="inbox"
            rotulo="Na fila"
            valor={aguardandoAnalise.length}
            tone={aguardandoAnalise.length ? 'warning' : 'neutral'}
          />
          <BlocoAcesso
            to={PATHS.triagemMinhaFila}
            icon="assignment_ind"
            rotulo="Minha fila"
            valor={acompanhamento.length}
            tone="info"
          />
          <BlocoAcesso
            to={PATHS.triagemValidacao}
            icon="fact_check"
            rotulo="Validação"
            valor={validacao.length}
            tone={validacao.length ? 'warning' : 'neutral'}
          />
          <BlocoAcesso to={PATHS.triagemVencida} icon="timer_off" rotulo="Fila vencida" />
        </AcessoRapido>
      }
      graficos={
        <>
          <GraficoDistribuicao
            titulo="Fluxo da Central por status"
            descricao="Tickets na entrada e na sua fila; demandas em validação e em revisão."
            itens={[
              { rotulo: 'Tickets na fila (aguardando análise)', valor: aguardandoAnalise.length },
              { rotulo: 'Tickets na minha fila', valor: acompanhamento.length },
              { rotulo: 'Demandas aguardando validação', valor: validacao.length },
              { rotulo: 'Demandas devolvidas (em revisão)', valor: emRevisao.length },
            ]}
            vazio="Nenhum registro no fluxo da Central."
            unidade="registro"
          />
          <GraficoDistribuicao
            titulo="Demandas geradas por departamento"
            descricao="Demandas ativas abertas a partir dos tickets, por área."
            itens={contarPor(ativas, (d) => d.departamento?.nome)}
            vazio="Nenhuma demanda ativa gerada."
          />
        </>
      }
      gestao={
        <ColunaGestao
          titulo="Central de Triagem"
          apoio="Central"
          rodape={plural(
            meus.length,
            'ticket sob sua responsabilidade',
            'tickets sob sua responsabilidade',
          )}
        >
          <ItemGestao
            to={PATHS.triagem}
            icon="move_to_inbox"
            titulo="Triagem"
            detalhe="Tickets na fila"
          />
          <ItemGestao
            to={PATHS.triagemMinhaFila}
            icon="assignment_ind"
            titulo="Minha fila de tickets"
            detalhe="Em triagem e acompanhamento"
          />
          <ItemGestao
            to={PATHS.triagemValidacao}
            icon="verified"
            titulo="Validação de demandas"
            detalhe="Prontas para revisão"
          />
          <ItemGestao
            to={PATHS.wiki}
            icon="menu_book"
            titulo="Wiki"
            detalhe="Base de conhecimento"
          />
        </ColunaGestao>
      }
      lateral={
        <>
          <PainelDesempenho etiqueta="Central de Triagem">
            <Metrica label="Tickets triados" value={triados.length} />
            <Metrica label="Tempo médio" value={null} />
          </PainelDesempenho>

          <PainelLateral
            title="Validar demandas"
            icon="fact_check"
            action={
              <Button as={Link} to={PATHS.triagemValidacao} variant="link">
                Ver fila
              </Button>
            }
          >
            {validacao.length ? (
              <ul className="flex flex-col gap-gutter-sm">
                {validacao.map((d) => (
                  <ItemCompacto
                    key={d.id_demanda}
                    codigo={`${d.codigo} · ${d.ticket.codigo}`}
                    titulo={d.titulo}
                    action={
                      <Button
                        as={Link}
                        to={caminhoValidacao(d.id_demanda)}
                        variant="link"
                        aria-label={`Validar ${d.codigo}`}
                      >
                        Validar
                      </Button>
                    }
                  />
                ))}
              </ul>
            ) : (
              <ListaVazia>Nenhuma demanda em validação.</ListaVazia>
            )}
          </PainelLateral>
        </>
      }
    >
      <Painel
        icon="inbox"
        title="Tickets aguardando análise"
        subtitle="Solicitações recebidas por e-mail que ainda precisam ser classificadas."
        action={
          <Button as={Link} to={PATHS.triagem} variant="link">
            Abrir Triagem
          </Button>
        }
      >
        {aguardandoAnalise.length ? (
          <ul className="flex flex-col gap-gutter-sm">
            {aguardandoAnalise.map((t) => (
              <ItemRegistro
                key={t.id_ticket}
                codigo={t.codigo}
                titulo={t.assunto}
                detalhe={`${t.email_solicitante} · ${dataRelativa(t.data_abertura, agora)}`}
                action={
                  <Button
                    as={Link}
                    to={caminhoTicket(t.id_ticket)}
                    variant="secondary"
                    size="sm"
                    aria-label={`Analisar ${t.codigo}`}
                  >
                    Analisar
                  </Button>
                }
              />
            ))}
          </ul>
        ) : (
          <ListaVazia>Nenhum ticket aguardando análise.</ListaVazia>
        )}
      </Painel>
      <Painel
        icon="pending_actions"
        title="Tickets em triagem"
        subtitle="Seus Tickets Em triagem ou com Demandas geradas aguardando encaminhamento."
      >
        {emTriagem.length ? (
          <ul className="flex flex-col gap-gutter-sm">
            {emTriagem.map((t) => (
              <ItemRegistro
                key={t.id_ticket}
                codigo={t.codigo}
                titulo={t.assunto}
                detalhe={`${t.status.nome} · ${t.email_solicitante}`}
                action={
                  <Button
                    as={Link}
                    to={caminhoTicket(t.id_ticket)}
                    variant="secondary"
                    size="sm"
                    aria-label={`Continuar ${t.codigo}`}
                  >
                    Continuar
                  </Button>
                }
              />
            ))}
          </ul>
        ) : (
          <ListaVazia>Nenhum ticket em triagem.</ListaVazia>
        )}
      </Painel>
    </LayoutV2>
  )
}
