import { useSession } from '@/app/session/session-context'
import Card from '@/components/ui/Card'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useCatalogo, useDepartamentos, useEquipes } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { AcaoIndisponivel, Nota, PaginaGerenciamento, Restrito, Situacao } from './componentes'
import { ehGerente, fazGestao, nomes, usuariosAlocados } from './regras'

/*
 * Gerenciamento — Departamentos e Equipes (visão operacional):
 * gerenciamento_departamentos_operacional e gerenciamento_equipes_operacional.
 *
 * Estrutura Operação → Departamento → Equipe com vínculos vigentes (RN §9):
 * Equipes, usuários alocados, supervisão e Subcategorias atendidas por Equipe
 * (RN §10.1). A Central de Atendimento e as Equipes padrão Triagem e Validação são
 * protegidas. A manutenção estrutural é da Administração (RN §10.2 e §12.1);
 * "Ajustar escopo" ainda não tem operação na camada de dados.
 */

function ComGestao({ children }) {
  const { user } = useSession()
  return (
    <PaginaGerenciamento>
      {fazGestao(user) ? (
        children(user)
      ) : (
        <Restrito
          titulo="Visão operacional disponível para a gestão"
          descricao="Consulte a estrutura em Consulta operacional › Departamentos e Equipes."
        />
      )}
    </PaginaGerenciamento>
  )
}

export function DepartamentosOperacionalPage() {
  return <ComGestao>{() => <Departamentos />}</ComGestao>
}

function Departamentos() {
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  return (
    <AguardarConsultas
      queries={[departamentos, equipes]}
      titulo="Não foi possível carregar os departamentos"
      carregando="Carregando os departamentos"
    >
      {() => (
        <Card as="section" aria-label="Departamentos" padding="none" className="flex flex-col">
          <Table>
            <THead>
              <tr>
                <TH>Departamento</TH>
                <TH>Equipes vinculadas</TH>
                <TH>Usuários vinculados</TH>
                <TH>Supervisão</TH>
                <TH>Status</TH>
              </tr>
            </THead>
            <TBody>
              {departamentos.data.map((departamento) => {
                const doDepartamento = equipes.data.filter(
                  (e) => e.id_departamento === departamento.id_departamento,
                )
                return (
                  <TR key={departamento.id_departamento}>
                    <TD className="text-body-md">{departamento.nome}</TD>
                    <TD variant="mono">{doDepartamento.length}</TD>
                    <TD variant="mono">
                      {usuariosAlocados(doDepartamento, departamento.supervisores)}
                    </TD>
                    <TD>{nomes(departamento.supervisores, 'nome_completo')}</TD>
                    <TD>
                      <Situacao ativo={departamento.ativo} padrao={departamento.padrao} />
                    </TD>
                  </TR>
                )
              })}
            </TBody>
          </Table>
          <div className="p-gutter-xl">
            <Nota titulo="Estrutura protegida:">
              a Central de Atendimento não pode ser renomeada, inativada ou substituída. A criação e
              a manutenção de departamentos ficam na Administração.
            </Nota>
          </div>
        </Card>
      )}
    </AguardarConsultas>
  )
}

export function EquipesOperacionalPage() {
  return <ComGestao>{(user) => <Equipes gerente={ehGerente(user)} />}</ComGestao>
}

function Equipes({ gerente }) {
  const equipes = useEquipes()
  const catalogo = useCatalogo()
  return (
    <AguardarConsultas
      queries={[equipes, catalogo]}
      titulo="Não foi possível carregar as equipes"
      carregando="Carregando as equipes"
    >
      {() => (
        <Card as="section" aria-label="Equipes" padding="none" className="flex flex-col">
          <Table>
            <THead>
              <tr>
                <TH>Equipe</TH>
                <TH>Departamento</TH>
                <TH>Supervisor</TH>
                <TH>Membros</TH>
                <TH>Subcategorias vinculadas</TH>
                <TH>Status</TH>
                {gerente && <TH align="right">Ações</TH>}
              </tr>
            </THead>
            <TBody>
              {equipes.data.map((equipe) => {
                const subcategorias = catalogo.data.subcategorias.filter(
                  (s) => s.id_equipe === equipe.id_equipe,
                )
                return (
                  <TR key={equipe.id_equipe}>
                    <TD className="text-body-md">{equipe.nome}</TD>
                    <TD>{equipe.departamento.nome}</TD>
                    <TD>{nomes(equipe.supervisores, 'nome_completo')}</TD>
                    <TD variant="mono">{equipe.membros.length}</TD>
                    <TD className="min-w-56">
                      {equipe.padrao ? 'Equipe padrão da Central' : nomes(subcategorias)}
                    </TD>
                    <TD>
                      <Situacao ativo={equipe.ativo} feminino padrao={equipe.padrao} />
                    </TD>
                    {gerente && (
                      <TD align="right">
                        {!equipe.padrao && <AcaoIndisponivel>Ajustar escopo</AcaoIndisponivel>}
                      </TD>
                    )}
                  </TR>
                )
              })}
            </TBody>
          </Table>
          <div className="p-gutter-xl">
            <Nota>
              Cada subcategoria é atendida por uma única equipe do mesmo departamento da categoria.
              As equipes padrão Triagem e Validação são protegidas.
            </Nota>
          </div>
        </Card>
      )}
    </AguardarConsultas>
  )
}
