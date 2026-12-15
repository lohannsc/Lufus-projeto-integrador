import { Link } from 'react-router'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import { DadoCard } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'
import { caminhoEquipeGerencia } from '@/app/paths'
import { useUsuarios } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { SlaBadge } from '@/features/visao-geral/componentes'
import { plural } from '@/features/visao-geral/indicadores'
import { nomes } from './regras'

/*
 * Modal de Integrantes da Equipe (Consulta › Equipes). A composição é visível a
 * todos; demandas ativas, SLA e carga por pessoa só aparecem para a gestão, no
 * próprio escopo (`indicadores`; RN §9.2). `podeAbrir`: atalho para a equipe
 * no Gerenciamento.
 */
export default function IntegrantesEquipeModal({
  equipe,
  indicadores,
  cargaPorPessoa,
  podeAbrir,
  onClose,
}) {
  const usuarios = useUsuarios()
  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={equipe.nome}
      description="Composição e responsáveis da equipe."
      footer={
        <>
          {podeAbrir && (
            <Button as={Link} to={caminhoEquipeGerencia(equipe.id_equipe)} variant="secondary">
              Abrir detalhes da equipe
            </Button>
          )}
          <Button onClick={onClose}>Fechar</Button>
        </>
      }
    >
      <dl className="grid grid-cols-2 gap-gutter-md border-y border-[#eae4ee] py-gutter-md sm:grid-cols-3">
        <DadoCard rotulo="Situação">
          <Badge tone={equipe.ativo ? 'success' : 'neutral'}>
            {equipe.ativo ? 'Ativa' : 'Inativa'}
          </Badge>
        </DadoCard>
        <DadoCard rotulo="Departamento">{equipe.departamento.nome}</DadoCard>
        <DadoCard rotulo="Supervisor">{nomes(equipe.supervisores, 'nome_completo')}</DadoCard>
        {indicadores && (
          <>
            <DadoCard rotulo="Demandas ativas">
              <span className="tabular-nums">{equipe.demandas_ativas}</span>
            </DadoCard>
            <DadoCard rotulo="SLA">
              <SlaBadge
                resumo={indicadores.sla}
                emAtraso={indicadores.emAtraso}
                emAlerta={indicadores.emAlerta}
              />
            </DadoCard>
          </>
        )}
      </dl>
      <section aria-label="Integrantes" className="flex flex-col gap-gutter-sm">
        <h3 className="font-title text-title-lg text-light-on-surface">
          Integrantes ({equipe.membros.length})
        </h3>
        {equipe.membros.length ? (
          <AguardarConsultas
            queries={[usuarios]}
            titulo="Não foi possível carregar os integrantes"
            carregando="Carregando os integrantes"
          >
            {() => (
              <ul className="flex flex-col divide-y divide-[#eae4ee]">
                {equipe.membros.map((membro) => (
                  <Integrante
                    key={membro.id_usuario}
                    membro={membro}
                    conta={usuarios.data.find((u) => u.id_usuario === membro.id_usuario)}
                    carga={indicadores ? (cargaPorPessoa.get(membro.id_usuario) ?? 0) : null}
                  />
                ))}
              </ul>
            )}
          </AguardarConsultas>
        ) : (
          <EmptyState
            icon="group_off"
            title="Nenhum integrante vinculado"
            description="Os atendentes alocados nesta equipe aparecem aqui."
          />
        )}
      </section>
    </Modal>
  )
}

function Integrante({ membro, conta, carga }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5">
      <Avatar name={membro.nome_completo} src={conta?.avatar} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-label text-label-md font-semibold text-light-on-surface">
          {membro.nome_completo}
        </span>
        <span className="font-body text-body-sm break-all text-light-on-surface-variant">
          {conta?.username ?? '—'}
        </span>
      </span>
      {carga != null && (
        <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
          {plural(carga, 'demanda ativa', 'demandas ativas')}
        </span>
      )}
      <Badge tone={conta?.funcao ? 'info' : 'warning'}>
        {conta?.funcao?.nome ?? 'Não alocado'}
      </Badge>
    </li>
  )
}
