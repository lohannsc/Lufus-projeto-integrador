import { useState } from 'react'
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
import { EditarUsuarioModal, SituacaoContaModal } from './UsuarioModais'

/*
 * Administração — Detalhes do Usuário (administra_o_detalhes_do_usu_rio).
 * Dados cadastrais, perfil de acesso, função operacional, alocação e situação
 * da conta (GET /usuarios/:id).
 *
 * Ações do Administrador (IS-11): editar dados cadastrais (nome e e-mail),
 * inativar e reativar a conta. Redefinição de senha segue fora do escopo
 * (autenticação; Documento Mestre §4.1). Função e alocação
 * são definidas pelo Gerente (RN §9.1); o Administrador não movimenta
 * atendentes. Histórico administrativo e registros de acesso não têm fonte.
 */

const idDaRota = (params) => Number(params.idUsuario)

/*
 * Cabeçalho em três níveis: situação, nome e ações (nível 1); usuário, e-mail,
 * ID do registro, criação da conta e troca de senha obrigatória (nível 2);
 * último acesso (nível 3).
 */
export function UsuarioCabecalho({ acoes }) {
  const usuario = useUsuario(idDaRota(useParams())).data
  return (
    <CabecalhoDetalhe
      voltar={{ label: 'Usuários', to: PATHS.administracaoUsuarios }}
      atual={usuario?.nome_completo ?? 'Usuário'}
      titulo={usuario?.nome_completo ?? 'Detalhes do Usuário'}
      acoes={acoes}
      metadados={
        usuario && {
          rotulo: 'Dados cadastrais',
          itens: [
            { rotulo: 'Usuário', mono: true, valor: usuario.username },
            { rotulo: 'E-mail', mono: true, valor: usuario.email },
            { rotulo: 'ID do registro', mono: true, valor: usuario.id_usuario },
            { rotulo: 'Criação da conta', mono: true, valor: dataHora(usuario.data_criacao) },
            {
              rotulo: 'Troca de senha no próximo acesso',
              valor: usuario.alteracao_senha_obrigatoria ? 'Obrigatória' : 'Não',
            },
          ],
        }
      }
      descricao={
        usuario && {
          rotulo: 'Acesso da conta',
          titulo: 'Último acesso',
          icone: 'login',
          conteudo: 'Não registrado. A camada de dados ainda não registra os acessos da conta.',
        }
      }
    >
      {usuario && <Situacao ativo={usuario.ativo} />}
    </CabecalhoDetalhe>
  )
}
UsuarioCabecalho.integraAcoes = true

export function UsuarioAcoes() {
  const usuario = useUsuario(idDaRota(useParams())).data
  const [aberto, setAberto] = useState(null)
  if (!usuario) return null
  const fechar = () => setAberto(null)
  return (
    <>
      <Button size="sm" variant="secondary" icon="edit" onClick={() => setAberto('editar')}>
        Editar dados cadastrais
      </Button>
      <AcaoIndisponivel icon="lock_reset">Redefinir senha</AcaoIndisponivel>
      <Button
        size="sm"
        variant={usuario.ativo ? 'secondary' : 'primary'}
        icon={usuario.ativo ? 'person_off' : 'person_check'}
        onClick={() => setAberto('situacao')}
      >
        {usuario.ativo ? 'Inativar conta' : 'Reativar conta'}
      </Button>
      {aberto === 'editar' && <EditarUsuarioModal usuario={usuario} onClose={fechar} />}
      {aberto === 'situacao' && <SituacaoContaModal usuario={usuario} onClose={fechar} />}
    </>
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
    <div className="grid grid-cols-1 items-start gap-section">
      <div className="flex flex-col gap-section">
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
                usuario.funcao ? nomeDaFuncao(usuario) : <Badge tone="warning">Não alocado</Badge>,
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
    </div>
  )
}
