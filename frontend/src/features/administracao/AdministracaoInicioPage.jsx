import StatCard from '@/components/ui/StatCard'
import { PATHS } from '@/app/paths'
import { useDepartamentos, useEquipes, useReferencias, useUsuarios } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { ColunaGestao, Destaque, ItemGestao } from '@/features/visao-geral/componentes'
import { plural } from '@/features/visao-geral/indicadores'
import { PaginaAdministracao } from './componentes'
import { FRENTES } from './regras'

/*
 * Administração — Início: porta de entrada da área, com as duas frentes
 * (Estrutura Organizacional e Contas; Configurações Administrativas) lado a
 * lado e a situação atual de cada cadastro.
 */

const APARENCIA = {
  [PATHS.administracaoUsuarios]: { icon: 'manage_accounts', tone: 'success' },
  [PATHS.administracaoDepartamentos]: { icon: 'corporate_fare', tone: 'turquoise' },
  [PATHS.administracaoEquipes]: { icon: 'groups', tone: 'violet' },
  [PATHS.administracaoPerfis]: { icon: 'admin_panel_settings', tone: 'amber' },
  [PATHS.administracaoStatus]: { icon: 'rule', tone: 'info' },
  [PATHS.administracaoAuditoria]: { icon: 'history', tone: 'neutral' },
}

const ativosDe = (lista) => lista.filter((item) => item.ativo).length

export default function AdministracaoInicioPage() {
  const usuarios = useUsuarios()
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  const referencias = useReferencias()
  return (
    <PaginaAdministracao>
      <AguardarConsultas
        queries={[usuarios, departamentos, equipes, referencias]}
        titulo="Não foi possível carregar a Administração"
        carregando="Carregando a Administração"
      >
        {() => (
          <Conteudo
            usuarios={usuarios.data}
            departamentos={departamentos.data}
            equipes={equipes.data}
            perfis={referencias.data.perfis_acesso}
            status={referencias.data.status_demanda}
          />
        )}
      </AguardarConsultas>
    </PaginaAdministracao>
  )
}

function Conteudo({ usuarios, departamentos, equipes, perfis, status }) {
  const protegidos = perfis.filter((p) => p.protegido).length
  const personalizados = status.filter((s) => s.origem === 'personalizado').length
  const detalhes = {
    [PATHS.administracaoUsuarios]: `${plural(usuarios.length, 'conta')}, ${plural(usuarios.length - ativosDe(usuarios), 'inativa')}`,
    [PATHS.administracaoDepartamentos]: `${plural(departamentos.length, 'departamento')}, Central inclusa`,
    [PATHS.administracaoEquipes]: `${plural(equipes.length, 'equipe')}, ${equipes.filter((e) => e.padrao).length} da Central`,
    [PATHS.administracaoPerfis]: `${plural(perfis.length, 'perfil', 'perfis')}, ${plural(protegidos, 'protegido')}`,
    [PATHS.administracaoStatus]: personalizados
      ? `${plural(status.length, 'status', 'status')} de Demanda, ${plural(personalizados, 'personalizado')}`
      : `${plural(status.length, 'status', 'status')} de Demanda, todos do sistema`,
    [PATHS.administracaoAuditoria]: 'Alterações e operação, somente leitura',
  }
  const deTotal = (lista) => `de ${lista.length} no total`
  return (
    <div className="flex flex-col gap-section">
      <Destaque
        titulo="Cadastros ativos"
        descricao="Situação atual da estrutura e dos acessos do Lufus."
        label="Indicadores da Administração"
      >
        <StatCard label="Contas" value={ativosDe(usuarios)} helper={deTotal(usuarios)} />
        <StatCard
          label="Departamentos"
          value={ativosDe(departamentos)}
          helper={deTotal(departamentos)}
        />
        <StatCard label="Equipes" value={ativosDe(equipes)} helper={deTotal(equipes)} />
        <StatCard label="Perfis de Acesso" value={ativosDe(perfis)} helper={deTotal(perfis)} />
      </Destaque>
      <div className="grid grid-cols-1 gap-section lg:grid-cols-2">
        {FRENTES.map((frente) => (
          <ColunaGestao key={frente.id} titulo={frente.label} subtitulo={frente.descricao}>
            {frente.paginas.map((p) => (
              <ItemGestao
                key={p.to}
                to={p.to}
                titulo={p.label}
                detalhe={detalhes[p.to]}
                {...APARENCIA[p.to]}
              />
            ))}
          </ColunaGestao>
        ))}
      </div>
    </div>
  )
}
