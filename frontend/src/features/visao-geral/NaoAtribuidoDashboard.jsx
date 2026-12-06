import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import StatusBadge from '@/components/ui/StatusBadge'
import { PATHS } from '@/app/paths'
import { useDepartamentos } from '@/services/queries'
import { DashboardGrid, PainelLateral } from './componentes'

/*
 * Tela 16 — Visão Geral do usuário sem função operacional
 * (dashboard_usu_rio_n_o_alocado; RN §8.1 e §12.3). Sem indicadores nem
 * operações: apenas a situação da conta e o caminho para Meu Perfil.
 * Os dados vêm da sessão (GET /sessao); o nome do Departamento, de
 * GET /departamentos.
 */
export default function NaoAtribuidoDashboard({ user }) {
  const departamentos = useDepartamentos()
  const equipe = user.equipes[0] ?? null
  const departamento = equipe
    ? departamentos.data?.find((d) => d.id_departamento === equipe.id_departamento)?.nome
    : null

  return (
    <DashboardGrid
      main={
        <Card padding="none">
          <EmptyState
            icon="person_off"
            title="Nenhuma função operacional atribuída"
            description="Sua conta está ativa na Lufus Helpdesk, mas ainda não foi alocada a um departamento, equipe ou função operacional. Solicite ao Gerente ou Administrador a definição do seu escopo."
            action={
              <Button as={Link} to={PATHS.meuPerfil} size="sm">
                Acessar Meu Perfil
              </Button>
            }
          />
        </Card>
      }
      aside={
        <PainelLateral title="Dados da conta" icon="badge">
          <dl className="flex flex-col divide-y divide-light-outline-variant">
            <Linha termo="Status">
              <StatusBadge type="situacao" value="Ativo" />
            </Linha>
            <Linha termo="Departamento">{departamento ?? 'Não definido'}</Linha>
            <Linha termo="Equipe">{equipe?.nome ?? 'Não definida'}</Linha>
          </dl>
        </PainelLateral>
      }
    />
  )
}

function Linha({ termo, children }) {
  return (
    <div className="flex items-center justify-between gap-gutter-md py-2.5 first:pt-0 last:pb-0">
      <dt className="font-body text-body-sm text-light-on-surface-variant">{termo}</dt>
      <dd className="font-label text-label-md text-light-on-surface">{children}</dd>
    </div>
  )
}
