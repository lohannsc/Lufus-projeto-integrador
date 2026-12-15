import { Link } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import AdministradorDashboard from './AdministradorDashboard'
import GerenteDashboard from './GerenteDashboard'
import NaoAtribuidoDashboard from './NaoAtribuidoDashboard'
import SupervisorDashboard from './SupervisorDashboard'
import TecnicoDashboard from './TecnicoDashboard'
import TriagemDashboard from './TriagemDashboard'

/*
 * Visão Geral (telas 10 a 16): um dashboard por papel do usuário
 * (`user.visao`, definido em app/access.js a partir de GET /sessao): perfil
 * Administrador, perfil Gerente ou função operacional; sem nenhum deles, o
 * usuário recebe a visão de Não alocado.
 * Título e subtítulo da página vêm da rota (app/router.jsx).
 */
const DASHBOARDS = {
  administrador: AdministradorDashboard,
  gerente: GerenteDashboard,
  supervisor: SupervisorDashboard,
  triagem: TriagemDashboard,
  tecnico: TecnicoDashboard,
  'nao-atribuido': NaoAtribuidoDashboard,
}

export default function VisaoGeralPage() {
  const { user } = useSession()
  if (user.real && !user.mockAvailable)
    return (
      <div className="rounded border p-5">
        <h2 className="font-title text-title-lg">Bem-vindo, {user.name}</h2>
        <p>Conta autenticada. Os dados operacionais desta conta ainda não foram integrados.</p>
        <Link className="underline" to={PATHS.meuPerfil}>
          Acessar Meu Perfil
        </Link>
      </div>
    )
  const Dashboard = DASHBOARDS[user.visao] ?? NaoAtribuidoDashboard
  return <Dashboard user={user} />
}
