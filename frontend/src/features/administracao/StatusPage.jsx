import { useState } from 'react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import FilterChips from '@/components/ui/FilterChips'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useReferencias } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { Destaque } from '@/features/visao-geral/componentes'
import { plural } from '@/features/visao-geral/indicadores'
import { Nota, Situacao } from '@/features/gerenciamento/componentes'
import { CadastroModal, SituacaoModal } from './CadastroModais'
import { CabecalhoLista, PaginaAdministracao } from './componentes'
import { ORIGEM_STATUS } from './regras'

/*
 * Administração — Status de Atendimento (proposta Stitch "Status de
 * Atendimento"; RN §10.2 e §13).
 *
 * - Status de Demanda: 6 nativos e 2 automáticos, protegidos; os personalizados
 *   podem ser criados, editados, inativados (sem Demandas ativas) e reativados.
 * - Status de Ticket: calculados pelo sistema, somente leitura.
 */

export default function StatusPage() {
  const referencias = useReferencias()
  return (
    <PaginaAdministracao>
      <AguardarConsultas
        queries={[referencias]}
        titulo="Não foi possível carregar os status"
        carregando="Carregando os status de atendimento"
      >
        {() => (
          <div className="flex flex-col gap-section">
            <StatusDemanda status={referencias.data.status_demanda} />
            <StatusTicket status={referencias.data.status_ticket} />
          </div>
        )}
      </AguardarConsultas>
    </PaginaAdministracao>
  )
}

function StatusDemanda({ status }) {
  const [origem, setOrigem] = useState('todos')
  // { tipo: 'novo' | 'editar' | 'situacao', status? }
  const [modal, setModal] = useState(null)
  const da = (valor) => status.filter((s) => valor === 'todos' || s.origem === valor)
  const visiveis = da(origem)
  const ativos = status.filter((s) => s.ativo).length
  const registro = modal?.status && { ...modal.status, id: modal.status.id_status_demanda }
  const fechar = () => setModal(null)

  return (
    <>
      <Destaque
        titulo="Status de Demanda"
        descricao="Situações que uma Demanda percorre, do recebimento à validação."
        label="Indicadores de status"
      >
        <StatCard label="Total de status" value={status.length} />
        <StatCard
          label="Nativos protegidos"
          value={da('nativo').length}
          helper={`e ${plural(da('automatico').length, 'automático')}`}
        />
        <StatCard label="Personalizados" value={da('personalizado').length} />
        <StatCard
          label="Ativos"
          value={ativos}
          helper={plural(status.length - ativos, 'inativo')}
        />
      </Destaque>

      <Card as="section" aria-label="Status de Demanda" padding="none" className="overflow-hidden">
        <CabecalhoLista
          titulo="Lista de status"
          apoio="Os status do sistema garantem o ciclo da Demanda e não podem ser alterados."
          acao={
            <Button icon="add" onClick={() => setModal({ tipo: 'novo' })}>
              Novo status
            </Button>
          }
        />
        <div className="p-gutter-xl pb-gutter-md">
          <FilterChips
            label="Origem do status"
            value={origem}
            onChange={setOrigem}
            items={[
              { value: 'todos', label: 'Todos', count: status.length },
              { value: 'nativo', label: 'Nativos', count: da('nativo').length },
              { value: 'automatico', label: 'Automáticos', count: da('automatico').length },
              {
                value: 'personalizado',
                label: 'Personalizados',
                count: da('personalizado').length,
              },
            ]}
          />
        </div>
        {visiveis.length ? (
          <Table aria-label="Lista de status de Demanda" empilhar>
            <THead>
              <tr>
                <TH>Status</TH>
                <TH>Descrição</TH>
                <TH>Origem</TH>
                <TH>Situação</TH>
                <TH align="right">Ações</TH>
              </tr>
            </THead>
            <TBody>
              {visiveis.map((s) => {
                const { rotulo, ...etiqueta } = ORIGEM_STATUS[s.origem]
                return (
                  <TR key={s.codigo}>
                    <TD>
                      <StatusBadge type="demanda" value={s.nome} />
                    </TD>
                    <TD rotulo="Descrição">{s.descricao || '—'}</TD>
                    <TD rotulo="Origem">
                      <Badge {...etiqueta}>{rotulo}</Badge>
                    </TD>
                    <TD rotulo="Situação">
                      <Situacao ativo={s.ativo} />
                    </TD>
                    <TD align="right" rotulo="Ações">
                      {s.origem === 'personalizado' ? (
                        <span className="inline-flex flex-wrap justify-end gap-2">
                          <Button
                            variant="link"
                            aria-label={`Editar ${s.nome}`}
                            onClick={() => setModal({ tipo: 'editar', status: s })}
                          >
                            Editar
                          </Button>
                          <Button
                            variant="link"
                            aria-label={`${s.ativo ? 'Inativar' : 'Reativar'} ${s.nome}`}
                            onClick={() => setModal({ tipo: 'situacao', status: s })}
                          >
                            {s.ativo ? 'Inativar' : 'Reativar'}
                          </Button>
                        </span>
                      ) : (
                        <span className="text-light-on-surface-variant">Somente leitura</span>
                      )}
                    </TD>
                  </TR>
                )
              })}
            </TBody>
          </Table>
        ) : (
          <EmptyState
            icon="label"
            title="Nenhum status personalizado"
            description='Use "Novo status" para cadastrar o primeiro.'
          />
        )}
        <div className="p-gutter-xl">
          <Nota titulo="Uso dos personalizados:">
            por enquanto são apenas cadastro. As etapas do atendimento continuam usando os status do
            sistema.
          </Nota>
        </div>
      </Card>

      {(modal?.tipo === 'novo' || modal?.tipo === 'editar') && (
        <CadastroModal
          cadastro="statusDemanda"
          comDescricao
          registro={registro}
          description="Status personalizados não finalizam a Demanda."
          onClose={fechar}
        />
      )}
      {modal?.tipo === 'situacao' && (
        <SituacaoModal
          cadastro="statusDemanda"
          registro={registro}
          aviso="O status deixa de aparecer nos filtros. Status com Demandas ativas não podem ser inativados."
          onClose={fechar}
        />
      )}
    </>
  )
}

function StatusTicket({ status }) {
  return (
    <Card as="section" aria-label="Status de Ticket" padding="none" className="overflow-hidden">
      <CabecalhoLista
        titulo="Status de Ticket"
        apoio="Definidos automaticamente pelo andamento do Ticket e de suas Demandas."
        acao={
          <Badge tone="neutral" icon="lock">
            Somente leitura
          </Badge>
        }
      />
      <ul className="grid grid-cols-1 gap-gutter-sm p-gutter-xl sm:grid-cols-2 xl:grid-cols-4">
        {status.map((s) => (
          <li
            key={s.codigo}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-light-outline-variant bg-lufus-cream-low/40 px-gutter-md py-2.5"
          >
            <StatusBadge type="ticket" value={s.nome} />
            {s.finalizador && <Badge tone="outline">Finalizador</Badge>}
          </li>
        ))}
      </ul>
    </Card>
  )
}
