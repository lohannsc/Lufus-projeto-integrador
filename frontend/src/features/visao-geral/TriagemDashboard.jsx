import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import StatCard from '@/components/ui/StatCard'
import { PATHS, caminhoTicket, caminhoValidacao } from '@/app/paths'
import { useDemandas, useTickets } from '@/services/queries'
import {
  AguardarDados,
  DashboardGrid,
  Indicadores,
  ItemCompacto,
  ItemRegistro,
  ListaVazia,
  Metrica,
  Painel,
  PainelDesempenho,
  PainelLateral,
} from './componentes'
import { comStatus, dataRelativa, nosUltimosDias } from './indicadores'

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

  return (
    <AguardarDados queries={[tickets, validacao]}>
      {() => <Conteudo user={user} tickets={tickets.data} validacao={validacao.data} />}
    </AguardarDados>
  )
}

function Conteudo({ user, tickets, validacao }) {
  const agora = new Date()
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
    <DashboardGrid
      topo={
        <Indicadores label="Indicadores da Central">
          <StatCard
            label="Aguardando análise"
            value={aguardandoAnalise.length}
            helper="Status: Na fila"
            helperVariant="pill"
            helperTone="warning"
          />
          <StatCard
            label="Em acompanhamento"
            value={acompanhamento.length}
            helper="Na minha fila de tickets"
            helperVariant="pill"
            helperTone="info"
          />
          <StatCard
            label="Em validação"
            value={validacao.length}
            helper="Prontas para revisão"
            helperVariant="pill"
            helperTone={validacao.length ? 'primary' : 'default'}
          />
          <StatCard
            label="Encerrados (7 dias)"
            value={encerrados.length}
            helper="Tickets encerrados pela Central"
            helperVariant="pill"
            helperTone="success"
          />
        </Indicadores>
      }
      main={
        <>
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
        </>
      }
      aside={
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
    />
  )
}
