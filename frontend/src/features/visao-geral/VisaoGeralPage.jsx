import { useSession } from '@/app/session/session-context'
import AdministradorDashboard from './AdministradorDashboard'
import GerenteDashboard from './GerenteDashboard'
import NaoAtribuidoDashboard from './NaoAtribuidoDashboard'
import SupervisorDashboard from './SupervisorDashboard'
import TecnicoDashboard from './TecnicoDashboard'
import TriagemDashboard from './TriagemDashboard'

/*
 * Visão Geral (telas 10 a 16): um dashboard por função operacional do
 * usuário (`user.visao`, definida em app/access.js a partir de GET /sessao).
 * O perfil de acesso não escolhe o dashboard (RN §8.1: perfil e função são
 * distintos); sem função, o usuário recebe a visão de Não Atribuído.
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
  const Dashboard = DASHBOARDS[user.visao] ?? NaoAtribuidoDashboard
  return <Dashboard user={user} />
}
