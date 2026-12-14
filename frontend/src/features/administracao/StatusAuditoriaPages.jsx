import Badge from '@/components/ui/Badge'
import Card, { CardHeader } from '@/components/ui/Card'
import StatusBadge from '@/components/ui/StatusBadge'
import { rotuloStatus } from '@/components/ui/statusApresentacao'
import { useReferencias } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { AcaoIndisponivel, Nota, Situacao } from '@/features/gerenciamento/componentes'
import { PaginaAdministracao } from './componentes'

/*
 * Administração — Status de Atendimento e Auditoria e Registros
 * (administra_o_status_de_atendimento e administra_o_auditoria_e_registros; RN §10.2 e §13).
 *
 * Status: tabelas de referência de Ticket e Demanda (GET /referencias) com
 * nome, código, indicação de status finalizador e situação. Não há descrição
 * nem operações de criação, edição, inativação ou reativação; a inativação de
 * status com registros vinculados segue pendente (P-11).
 *
 * Auditoria Geral: AuditoriaPage.jsx (IS-13; PA-14), reexportada aqui.
 */

export { default as AuditoriaPage } from './AuditoriaPage'

export function StatusPage() {
  const referencias = useReferencias()
  return (
    <PaginaAdministracao>
      <AguardarConsultas
        queries={[referencias]}
        titulo="Não foi possível carregar os status"
        carregando="Carregando os status de atendimento"
      >
        {() => (
          <>
            <div className="flex justify-end">
              <AcaoIndisponivel icon="add">Novo status</AcaoIndisponivel>
            </div>
            <div className="grid grid-cols-1 items-start gap-section lg:grid-cols-2">
              <ListaStatus
                titulo="Status de Ticket"
                tipo="ticket"
                status={referencias.data.status_ticket}
              />
              <ListaStatus
                titulo="Status de Demanda"
                tipo="demanda"
                status={referencias.data.status_demanda}
              />
            </div>
            <Nota>
              Criação, edição, inativação e reativação de status ainda não estão disponíveis; não há
              exclusão definitiva. A existência de um status não autoriza seu uso livre: as
              transições seguem os fluxos e permissões de Tickets e Demandas. A inativação de status
              com registros vinculados está pendente de definição (P-11).
            </Nota>
          </>
        )}
      </AguardarConsultas>
    </PaginaAdministracao>
  )
}

function ListaStatus({ titulo, tipo, status }) {
  return (
    <Card as="section" aria-label={titulo} className="flex flex-col gap-gutter-md">
      <CardHeader
        icon={tipo === 'ticket' ? 'confirmation_number' : 'assignment'}
        title={`${titulo} (${status.length})`}
      />
      <ul className="flex flex-col gap-gutter-sm">
        {status.map((s) => (
          <li
            key={s.codigo}
            className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-light-surface-container-low px-gutter-md py-2.5"
          >
            <span className="flex flex-col gap-1">
              <span className="flex flex-wrap items-center gap-2">
                {/* Rótulo oficial (principal); o tom vem do nome interno. */}
                <StatusBadge type={tipo} value={s.nome} />
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {s.codigo}
                </span>
              </span>
              {/* Nome interno usado pelo sistema, quando difere do rótulo exibido. */}
              {rotuloStatus(tipo, s.nome) !== s.nome && (
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Nome interno: {s.nome}
                </span>
              )}
            </span>
            <span className="flex flex-wrap items-center gap-1.5">
              {s.finalizador && <Badge tone="outline">Finalizador</Badge>}
              <Situacao ativo={s.ativo} />
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
