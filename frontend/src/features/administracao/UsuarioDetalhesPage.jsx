import { Link, useParams } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import { PATHS, caminhoEquipeAdmin } from '@/app/paths'
import { useDepartamentos, useUsuario } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { AcaoIndisponivel, Nota, Situacao } from '@/features/gerenciamento/componentes'
import { descreverAlocacao } from '@/features/gerenciamento/regras'
import { CabecalhoDetalhe, ItemVinculo, Resumo, SemFonteDeDados } from './componentes'
import { nomeDaFuncao, nomesDosPerfis } from './regras'

/*
 * Administração — Detalhes do Usuário (administra_o_detalhes_do_usu_rio).
 * Dados cadastrais, perfil de acesso, função operacional, alocação e situação
 * da conta (GET /usuarios/:id), somente leitura.
 *
 * O Administrador gerencia contas, mas a camada de dados ainda não oferece
 * edição, inativação, reativação nem redefinição de senha. Função e alocação
 * são definidas pelo Gerente (RN §9.1); o Administrador não movimenta
 * atendentes. Histórico administrativo e registros de acesso não têm fonte.
 */

const idDaRota = (params) => Number(params.idUsuario)

export function UsuarioCabecalho() {
  const usuario = useUsuario(idDaRota(useParams())).data
  return (
    <CabecalhoDetalhe
      voltar={{ label: 'Usuários', to: PATHS.administracaoUsuarios }}
      atual={usuario?.nome_completo ?? 'Usuário'}
      titulo={usuario?.nome_completo ?? 'Detalhes do Usuário'}
    >
      {usuario && <Situacao ativo={usuario.ativo} />}
    </CabecalhoDetalhe>
  )
}

export function UsuarioAcoes() {
  const usuario = useUsuario(idDaRota(useParams())).data
  if (!usuario) return null
  return (
    <div className="flex flex-wrap gap-2">
      <AcaoIndisponivel icon="lock_reset">Redefinir senha</AcaoIndisponivel>
      <AcaoIndisponivel icon={usuario.ativo ? 'person_off' : 'person_check'}>
        {usuario.ativo ? 'Inativar conta' : 'Reativar conta'}
      </AcaoIndisponivel>
    </div>
  )
}

export default function UsuarioDetalhesPage() {
  const usuario = useUsuario(idDaRota(useParams()))
  const departamentos = useDepartamentos()
  return (
    <AguardarConsultas
      queries={[usuario, departamentos]}
      titulo="Não foi possível abrir o usuário"
      carregando="Carregando o usuário"
    >
      {() => <Conteudo usuario={usuario.data} departamentos={departamentos.data} />}
    </AguardarConsultas>
  )
}

function Conteudo({ usuario, departamentos }) {
  const alocacao = descreverAlocacao(usuario, departamentos)
  const departamentoDe = (id) => departamentos.find((d) => d.id_departamento === id)?.nome

  return (
    <div className="grid grid-cols-1 items-start gap-section xl:grid-cols-12">
      <div className="flex flex-col gap-section xl:col-span-8">
        <Card as="section" aria-label="Dados cadastrais" className="flex flex-col gap-gutter-md">
          <CardHeader icon="badge" title="Dados cadastrais da conta" />
          <Resumo
            itens={[
              ['Nome completo', usuario.nome_completo],
              ['E-mail', usuario.email],
              ['Usuário', usuario.username],
              ['Criação da conta', dataHora(usuario.data_criacao)],
              [
                'Troca de senha no próximo acesso',
                usuario.alteracao_senha_obrigatoria ? 'Obrigatória' : 'Não',
              ],
            ]}
          />
          <div className="flex justify-end">
            <AcaoIndisponivel icon="edit">Editar dados cadastrais</AcaoIndisponivel>
          </div>
        </Card>

        <Card
          as="section"
          aria-label="Perfil e função operacional"
          className="flex flex-col gap-gutter-md"
        >
          <CardHeader
            icon="admin_panel_settings"
            title="Perfil de acesso e função operacional"
            subtitle="O perfil define permissões no sistema; a função define a atuação operacional."
          />
          <Resumo
            itens={[
              ['Perfil de acesso', nomesDosPerfis(usuario)],
              [
                'Função operacional',
                usuario.funcao ? (
                  nomeDaFuncao(usuario)
                ) : (
                  <Badge tone="warning">Não atribuído</Badge>
                ),
              ],
              [
                'Alocação',
                <span
                  key="alocacao"
                  className={alocacao.pendente ? 'text-light-warning' : undefined}
                >
                  {alocacao.texto}
                </span>,
              ],
            ]}
          />
          {usuario.equipes.length > 0 && (
            <ul aria-label="Equipes do usuário" className="flex flex-col gap-gutter-sm">
              {usuario.equipes.map((equipe) => (
                <ItemVinculo
                  key={equipe.id_equipe}
                  acao={
                    <Button as={Link} to={caminhoEquipeAdmin(equipe.id_equipe)} variant="link">
                      Ver equipe
                    </Button>
                  }
                >
                  {`${equipe.nome} · ${departamentoDe(equipe.id_departamento)}`}
                </ItemVinculo>
              ))}
            </ul>
          )}
          <Nota>
            Função operacional e alocação são definidas pelo Gerente. A Administração não movimenta
            atendentes entre equipes.
          </Nota>
        </Card>

        <SemFonteDeDados
          icon="history"
          titulo="Histórico administrativo"
          descricao="A camada de dados ainda não registra o histórico de alterações e os acessos da conta."
        />
      </div>

      <aside className="xl:col-span-4">
        <Card as="section" aria-label="Resumo da conta" className="flex flex-col gap-gutter-md">
          <CardHeader icon="person" title="Resumo da conta" />
          <Resumo
            itens={[
              ['ID do registro', usuario.id_usuario],
              ['Situação', <Situacao key="situacao" ativo={usuario.ativo} />],
              [
                'Departamento',
                [...new Set(usuario.equipes.map((e) => departamentoDe(e.id_departamento)))].join(
                  ', ',
                ) || '—',
              ],
              ['Último acesso', 'Não registrado'],
            ]}
          />
        </Card>
      </aside>
    </div>
  )
}
