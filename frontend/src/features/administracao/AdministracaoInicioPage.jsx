import StatCard from '@/components/ui/StatCard'
import { useDepartamentos, useEquipes, useReferencias, useUsuarios } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { Destaque } from '@/features/visao-geral/componentes'
import { PaginaAdministracao } from './componentes'

/*
 * Administração — Início: situação atual de cada cadastro. A navegação fica nas
 * abas (Operação e Sistema) e no Menu rápido das sub-páginas, sem repeti-la aqui.
 */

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
          />
        )}
      </AguardarConsultas>
    </PaginaAdministracao>
  )
}

function Conteudo({ usuarios, departamentos, equipes, perfis }) {
  const deTotal = (lista) => `de ${lista.length} no total`
  return (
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
  )
}
