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
  if (user.real && !user.mockAvailable) return <div className="rounded border p-5"><h2 className="font-title text-title-lg">Bem-vindo, {user.name}</h2><p>Conta autenticada. Os dados operacionais desta conta ainda não foram integrados.</p><Link className="underline" to={PATHS.meuPerfil}>Acessar Meu Perfil</Link>{user.funcao && <Link className="ml-4 underline" to={PATHS.triagem}>Acessar Triagem</Link>}</div>
  const Dashboard = DASHBOARDS[user.visao] ?? NaoAtribuidoDashboard
  return <>{user.real && <p className="text-body-sm text-light-on-surface-variant">Tickets: PostgreSQL. Demais indicadores operacionais: demonstração (MSW).</p>}<Dashboard user={user} /></>
}
