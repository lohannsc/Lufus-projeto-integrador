import { Link } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card, { IconBubble } from '@/components/ui/Card'
import StatusBadge from '@/components/ui/StatusBadge'
import { PATHS } from '@/app/paths'
import { useDepartamentos } from '@/services/queries'
import { DashboardGrid, PainelLateral } from './componentes'

/*
 * Tela 16 — Visão Geral do usuário sem função operacional
 * (dashboard_usu_rio_n_o_alocado; RN §8.1 e §12.3). Sem indicadores nem
 * operações: apenas a situação da conta, o caminho para Meu Perfil e a
 * Central de Ajuda (PA-11.1: orientação para quem está Não alocado). Etiqueta
 * "Não alocado" e botões lado a lado, como na proposta do Stitch; mantém a
 * grade 8 + 4 com "Dados da conta" à direita.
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
        <Card
          as="section"
          aria-label="Situação da conta"
          className="flex flex-col items-center gap-3 px-gutter-xl py-10 text-center"
        >
          <IconBubble icon="person_off" tone="neutral" />
          <Badge tone="outline">Não alocado</Badge>
          <h2 className="font-title text-title-lg text-light-on-surface">
            Nenhuma função operacional atribuída
          </h2>
          <p className="max-w-md font-body text-body-sm text-light-on-surface-variant">
            Sua conta está ativa na Lufus Helpdesk, mas ainda não foi alocada a um departamento,
            equipe ou função operacional. Solicite ao Gerente ou Administrador a definição do seu
            escopo.
          </p>
          <div className="mt-1 flex flex-wrap justify-center gap-gutter-sm">
            <Button as={Link} to={PATHS.meuPerfil} size="sm" icon="person">
              Acessar Meu Perfil
            </Button>
            <Button as={Link} to={PATHS.ajuda} size="sm" variant="secondary" icon="help_outline">
              Central de Ajuda
            </Button>
          </div>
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
