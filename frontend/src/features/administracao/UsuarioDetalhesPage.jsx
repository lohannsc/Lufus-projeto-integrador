import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { Tab, TabList } from '@/components/ui/Tabs'
import { toSessionUser } from '@/app/access'
import { areasVisiveis } from '@/app/navigation'
import { PATHS, caminhoEquipeAdmin } from '@/app/paths'
import { useDepartamentos, useUsuario } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { AcaoIndisponivel, Nota, Situacao } from '@/features/gerenciamento/componentes'
import { descreverAlocacao } from '@/features/gerenciamento/regras'
import { CabecalhoDetalhe, HistoricoRegistro, ItemVinculo, Resumo } from './componentes'
import { nomeDaFuncao, nomesDosPerfis } from './regras'
import { EditarUsuarioModal, SituacaoContaModal } from './UsuarioModais'

/*
 * Administração — Detalhes do Usuário (administra_o_detalhes_do_usu_rio).
 * Três abas na URL (?aba=): Dados do Usuário, Histórico (alterações da conta
 * registradas na Auditoria) e Acessos (áreas que a conta vê e registros de login).
 *
 * Ações do Administrador (IS-11): editar dados cadastrais (nome e e-mail),
 * inativar e reativar a conta. Redefinição de senha segue fora do escopo
 * (autenticação; Documento Mestre §4.1). Função e alocação
 * são definidas pelo Gerente (RN §9.1); o Administrador não movimenta
 * atendentes. Os logins ainda não são registrados (PA-14.2): a aba informa isso.
 */

const idDaRota = (params) => Number(params.idUsuario)

/*
 * Cabeçalho: situação, nome e ações (nível 1); usuário, e-mail, ID do registro,
 * perfil de acesso e função operacional (nível 2).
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
            { rotulo: 'Usuário', valor: usuario.username },
            {
              rotulo: 'E-mail',
              // Se não couber na coluna, quebra depois do @.
              valor: (
                <>
                  {usuario.email.split('@')[0]}@<wbr />
                  {usuario.email.split('@')[1]}
                </>
              ),
            },
            { rotulo: 'ID do registro', valor: usuario.id_usuario },
            { rotulo: 'Perfil de acesso', valor: nomesDosPerfis(usuario) },
            { rotulo: 'Função operacional', valor: nomeDaFuncao(usuario) },
          ],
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
      <Button variant="secondary" icon="edit" onClick={() => setAberto('editar')}>
        Editar dados cadastrais
      </Button>
      <AcaoIndisponivel icon="lock_reset">Redefinir senha</AcaoIndisponivel>
      <Button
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

const ABAS = [
  { valor: 'dados', rotulo: 'Dados do Usuário', icone: 'badge' },
  { valor: 'historico', rotulo: 'Histórico', icone: 'history' },
  { valor: 'acessos', rotulo: 'Acessos', icone: 'key' },
]

function Conteudo({ usuario, departamentos }) {
  const [params, setParams] = useSearchParams()
  const aba = ABAS.some((a) => a.valor === params.get('aba')) ? params.get('aba') : 'dados'
  return (
    <div className="flex flex-col gap-section">
      <TabList label="Seções do usuário">
        {ABAS.map((a) => (
          <Tab
            key={a.valor}
            icon={a.icone}
            active={a.valor === aba}
            onClick={() => setParams({ aba: a.valor }, { replace: true })}
          >
            {a.rotulo}
          </Tab>
        ))}
      </TabList>
      {aba === 'dados' && <Dados usuario={usuario} departamentos={departamentos} />}
      {aba === 'historico' && <HistoricoRegistro tipo="Usuário" id={usuario.id_usuario} />}
      {aba === 'acessos' && <Acessos usuario={usuario} />}
    </div>
  )
}

function Dados({ usuario, departamentos }) {
  const alocacao = descreverAlocacao(usuario, departamentos)
  const departamentoDe = (id) => departamentos.find((d) => d.id_departamento === id)?.nome
  return (
    <div className="grid grid-cols-1 items-start gap-section lg:grid-cols-2">
      <Card as="section" aria-label="Dados da conta" className="flex flex-col gap-gutter-md">
        <CardHeader icon="badge" title="Dados da conta" />
        <div className="flex items-center gap-gutter-md">
          <Avatar name={usuario.nome_completo} src={usuario.avatar} size="lg" />
          <div className="min-w-0">
            <p className="font-title text-title-md text-light-on-surface">
              {usuario.nome_completo}
            </p>
            <p className="font-body text-body-sm break-all text-light-on-surface-variant">
              {usuario.email}
            </p>
          </div>
        </div>
        <Resumo
          itens={[
            [
              'Nome de usuário',
              <span key="u" className="font-label text-label-md">
                {usuario.username}
              </span>,
            ],
            ['Situação', <Situacao key="s" ativo={usuario.ativo} />],
            [
              'Criação da conta',
              <span key="c" className="font-mono text-mono-sm">
                {dataHora(usuario.data_criacao)}
              </span>,
            ],
          ]}
        />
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
              usuario.funcao ? nomeDaFuncao(usuario) : <Badge tone="warning">Não alocado</Badge>,
            ],
            [
              'Alocação',
              <span key="alocacao" className={alocacao.pendente ? 'text-light-warning' : undefined}>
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
    </div>
  )
}

/** Áreas do menu que a conta vê hoje (mesma regra dos guards) e registros de login. */
function Acessos({ usuario }) {
  const areas = usuario.ativo ? areasVisiveis(toSessionUser(usuario)) : []
  return (
    <div className="grid grid-cols-1 items-start gap-section lg:grid-cols-2">
      <Card as="section" aria-label="Acesso ao sistema" className="flex flex-col gap-gutter-md">
        <CardHeader
          icon="key"
          title="Acesso ao sistema"
          subtitle="Conforme a situação, o perfil e a função atuais."
        />
        <Resumo
          itens={[
            ['Entrada no sistema', usuario.ativo ? 'Permitida' : 'Bloqueada (conta inativa)'],
            [
              'Troca de senha no próximo acesso',
              usuario.alteracao_senha_obrigatoria ? 'Obrigatória' : 'Não',
            ],
          ]}
        />
        {areas.length > 0 && (
          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-md font-semibold text-light-on-surface">
              Áreas visíveis no menu
            </h3>
            <ul aria-label="Áreas visíveis no menu" className="flex flex-wrap gap-2">
              {areas.map((a) => (
                <li key={a.area}>
                  <Badge tone="outline">{a.label}</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
      <Card as="section" aria-label="Registros de login" className="flex flex-col">
        <CardHeader icon="login" title="Registros de login" />
        <EmptyState
          icon="login"
          title="Acessos ainda não registrados"
          description="O Lufus passará a registrar os logins desta conta quando a autenticação real estiver ativa."
        />
      </Card>
    </div>
  )
}
