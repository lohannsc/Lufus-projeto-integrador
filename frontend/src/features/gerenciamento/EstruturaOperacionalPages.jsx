import { Link, useParams } from 'react-router'
import { PATHS, caminhoDepartamentoGerencia, caminhoEquipeGerencia } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import Card from '@/components/ui/Card'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useCatalogo, useDepartamentos, useEquipes } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { AcaoIndisponivel, Nota, PaginaGerenciamento, Restrito, Situacao } from './componentes'
import { ehGerente, escopoDaGestao, fazGestao, nomes, usuariosAlocados } from './regras'

/*
 * Gerenciamento — Departamentos e Equipes (visão operacional):
 * gerenciamento_departamentos_operacional e gerenciamento_equipes_operacional.
 *
 * Estrutura Operação → Departamento → Equipe com vínculos vigentes (RN §9):
 * Equipes, usuários alocados, supervisão e Subcategorias atendidas por Equipe
 * (RN §10.1). A Central de Triagem e as Equipes padrão Triagem, Validação e Vencimento são
 * protegidas. A manutenção estrutural é da Administração (RN §10.2 e §12.1);
 * o Supervisor vê só o próprio escopo. "Ajustar escopo" ainda não tem operação na camada de dados.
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
          descricao="Consulte a estrutura em Consulta › Departamentos e Equipes."
        />
      )}
    </PaginaGerenciamento>
  )
}

export function DepartamentosOperacionalPage() {
  return <ComGestao>{(user) => <Departamentos user={user} />}</ComGestao>
}

function Departamentos({ user }) {
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  // /gerenciamento/departamentos/:id: a mesma visão, focada no departamento.
  const { idDepartamento } = useParams()
  const foco = idDepartamento ? Number(idDepartamento) : null
  return (
    <AguardarConsultas
      queries={[departamentos, equipes]}
      titulo="Não foi possível carregar os departamentos"
      carregando="Carregando os departamentos"
    >
      {() =>
        foco != null && !escopoDaGestao(user, equipes.data).departamento(foco) ? (
          <ForaDoEscopo />
        ) : (
          <Card as="section" aria-label="Departamentos" padding="none" className="flex flex-col">
            <Table>
              <THead>
                <tr>
                  <TH>Departamento</TH>
                  <TH>Equipes vinculadas</TH>
                  <TH>Usuários vinculados</TH>
                  <TH>Supervisor de departamento</TH>
                  <TH>Status</TH>
                </tr>
              </THead>
              <TBody>
                {departamentos.data
                  .filter((d) => escopoDaGestao(user, equipes.data).departamento(d.id_departamento))
                  .filter((d) => foco == null || d.id_departamento === foco)
                  .map((departamento) => {
                    const doDepartamento = equipes.data.filter(
                      (e) => e.id_departamento === departamento.id_departamento,
                    )
                    return (
                      <TR key={departamento.id_departamento}>
                        <TD className="text-body-md">
                          <Link
                            to={caminhoDepartamentoGerencia(departamento.id_departamento)}
                            className="hover:underline"
                          >
                            {departamento.nome}
                          </Link>
                        </TD>
                        <TD variant="numero">{doDepartamento.length}</TD>
                        <TD variant="numero">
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
            <div className="flex flex-col gap-gutter-md p-gutter-xl">
              {foco != null && (
                <VerTodos to={PATHS.gerenciamentoDepartamentos}>
                  Ver todos os departamentos
                </VerTodos>
              )}
              <Nota titulo="Estrutura protegida:">
                a Central de Triagem não pode ser renomeada, inativada ou substituída. A criação e a
                manutenção de departamentos ficam na Administração.
              </Nota>
            </div>
          </Card>
        )
      }
    </AguardarConsultas>
  )
}

export function EquipesOperacionalPage() {
  return <ComGestao>{(user) => <Equipes user={user} />}</ComGestao>
}

function Equipes({ user }) {
  const gerente = ehGerente(user)
  const equipes = useEquipes()
  const catalogo = useCatalogo()
  // /gerenciamento/equipes/:id: a mesma visão, focada na equipe.
  const { idEquipe } = useParams()
  const foco = idEquipe ? Number(idEquipe) : null
  return (
    <AguardarConsultas
      queries={[equipes, catalogo]}
      titulo="Não foi possível carregar as equipes"
      carregando="Carregando as equipes"
    >
      {() =>
        foco != null && !escopoDaGestao(user, equipes.data).equipe(foco) ? (
          <ForaDoEscopo />
        ) : (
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
                {equipes.data
                  .filter((e) => escopoDaGestao(user, equipes.data).equipe(e.id_equipe))
                  .filter((e) => foco == null || e.id_equipe === foco)
                  .map((equipe) => {
                    const subcategorias = catalogo.data.subcategorias.filter(
                      (s) => s.id_equipe === equipe.id_equipe,
                    )
                    return (
                      <TR key={equipe.id_equipe}>
                        <TD className="text-body-md">
                          <Link
                            to={caminhoEquipeGerencia(equipe.id_equipe)}
                            className="hover:underline"
                          >
                            {equipe.nome}
                          </Link>
                        </TD>
                        <TD>{equipe.departamento.nome}</TD>
                        <TD>{nomes(equipe.supervisores, 'nome_completo')}</TD>
                        <TD variant="numero">{equipe.membros.length}</TD>
                        <TD className="min-w-56">
                          {equipe.padrao ? 'Equipe padrão da Central' : nomes(subcategorias)}
                        </TD>
                        <TD>
                          <Situacao ativo={equipe.ativo} feminino padrao={equipe.padrao} />
                        </TD>
                        {gerente && (
                          <TD align="right">
                            {!equipe.padrao && (
                              <AcaoIndisponivel size="sm">Ajustar escopo</AcaoIndisponivel>
                            )}
                          </TD>
                        )}
                      </TR>
                    )
                  })}
              </TBody>
            </Table>
            {foco != null && (
              <div className="p-gutter-xl">
                <VerTodos to={PATHS.gerenciamentoEquipes}>Ver todas as equipes</VerTodos>
              </div>
            )}
            <div className="p-gutter-xl">
              <Nota>
                Cada subcategoria é atendida por uma única equipe do mesmo departamento da
                categoria. As equipes padrão Triagem, Validação e Vencimento são protegidas.
              </Nota>
            </div>
          </Card>
        )
      }
    </AguardarConsultas>
  )
}

function ForaDoEscopo() {
  return (
    <Restrito
      titulo="Registro fora do seu escopo"
      descricao="Você consulta apenas as equipes que supervisiona e os departamentos delas."
    />
  )
}

/** Volta da visão focada (`:id`) para a lista completa. */
function VerTodos({ to, children }) {
  return (
    <Link
      to={to}
      className="inline-flex w-fit items-center gap-2 font-label text-label-md font-semibold text-light-primary hover:underline"
    >
      {children}
    </Link>
  )
}
