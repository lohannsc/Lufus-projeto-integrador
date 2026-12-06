import { Link, useParams } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { PATHS, caminhoPermissoesPerfil } from '@/app/paths'
import { useReferencias, useUsuarios } from '@/services/queries'
import { plural } from '@/features/visao-geral/indicadores'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { AcaoIndisponivel, Nota, Situacao } from '@/features/gerenciamento/componentes'
import { CabecalhoDetalhe, PaginaAdministracao, Resumo } from './componentes'
import { MODULOS } from './regras'

/*
 * Administração — Perfis de Acesso e Permissões do Perfil
 * (administra_o_perfis_de_acesso e administra_o_permiss_es_do_perfil; RN §8.1 e §10.2).
 *
 * Perfis vêm da tabela de referência (GET /referencias): nome, descrição,
 * `protegido` e situação. Perfis protegidos não podem ser inativados e têm
 * permissões definidas pelo sistema. Não há dados de permissões nem
 * operações de criação, edição, inativação ou reativação: a matriz de
 * permissões não é exibida para não apresentar dados inexistentes.
 */

const contasDoPerfil = (usuarios, codigo) =>
  usuarios.filter((u) => u.perfis.some((p) => p.codigo === codigo))

export function PerfisPage() {
  const referencias = useReferencias()
  const usuarios = useUsuarios()
  return (
    <PaginaAdministracao>
      <AguardarConsultas
        queries={[referencias, usuarios]}
        titulo="Não foi possível carregar os perfis"
        carregando="Carregando os perfis de acesso"
      >
        {() => (
          <section aria-label="Perfis de acesso" className="flex flex-col gap-gutter-lg">
            <div className="flex justify-end">
              <AcaoIndisponivel icon="add">Novo perfil</AcaoIndisponivel>
            </div>
            <ul
              aria-label="Lista de perfis"
              className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 xl:grid-cols-3"
            >
              {referencias.data.perfis_acesso.map((perfil) => {
                const contas = contasDoPerfil(usuarios.data, perfil.codigo)
                return (
                  <li key={perfil.id_perfil_acesso}>
                    <Card
                      as="article"
                      aria-label={perfil.nome}
                      className="flex h-full flex-col gap-gutter-md"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="font-title text-title-lg text-light-on-surface">
                          {perfil.nome}
                        </h2>
                        <span className="flex flex-wrap gap-1.5">
                          {perfil.protegido && (
                            <Badge tone="primary" icon="lock">
                              Protegido
                            </Badge>
                          )}
                          <Situacao ativo={perfil.ativo} />
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {perfil.descricao}
                      </p>
                      <p className="font-label text-label-md text-light-on-surface">
                        {`${plural(contas.filter((u) => u.ativo).length, 'conta ativa', 'contas ativas')} · ${plural(contas.length, 'conta vinculada', 'contas vinculadas')}`}
                      </p>
                      <div className="mt-auto">
                        <Button
                          as={Link}
                          to={caminhoPermissoesPerfil(perfil.id_perfil_acesso)}
                          variant="link"
                          aria-label={`Permissões: ${perfil.nome}`}
                        >
                          Ver permissões
                        </Button>
                      </div>
                    </Card>
                  </li>
                )
              })}
            </ul>
            <Nota>
              Perfis protegidos não podem ser inativados e têm permissões definidas pelo sistema. A
              camada de dados não distingue perfis predefinidos de personalizados e ainda não
              oferece criação, edição, inativação ou reativação de perfis.
            </Nota>
          </section>
        )}
      </AguardarConsultas>
    </PaginaAdministracao>
  )
}

const idDaRota = (params) => Number(params.idPerfil)
const perfilDa = (referencias, id) =>
  referencias?.perfis_acesso.find((p) => p.id_perfil_acesso === id) ?? null

export function PermissoesCabecalho() {
  const perfil = perfilDa(useReferencias().data, idDaRota(useParams()))
  return (
    <CabecalhoDetalhe
      voltar={{ label: 'Perfis de Acesso', to: PATHS.administracaoPerfis }}
      atual={perfil?.nome ?? 'Perfil'}
      titulo={perfil ? `Permissões — ${perfil.nome}` : 'Permissões do Perfil'}
    >
      {perfil?.protegido && (
        <Badge tone="primary" icon="lock">
          Protegido
        </Badge>
      )}
    </CabecalhoDetalhe>
  )
}

export function PermissoesAcoes() {
  const perfil = perfilDa(useReferencias().data, idDaRota(useParams()))
  if (!perfil || perfil.protegido) return null
  return <AcaoIndisponivel icon="save">Salvar permissões</AcaoIndisponivel>
}

export function PermissoesPerfilPage() {
  const id = idDaRota(useParams())
  const referencias = useReferencias()
  const usuarios = useUsuarios()
  return (
    <AguardarConsultas
      queries={[referencias, usuarios]}
      titulo="Não foi possível carregar o perfil"
      carregando="Carregando o perfil"
    >
      {() => {
        const perfil = perfilDa(referencias.data, id)
        if (!perfil) {
          return (
            <Card padding="none">
              <EmptyState
                icon="error"
                title="Perfil não encontrado"
                description="Volte à lista de perfis de acesso e escolha um perfil existente."
              />
            </Card>
          )
        }
        return <Permissoes perfil={perfil} contas={contasDoPerfil(usuarios.data, perfil.codigo)} />
      }}
    </AguardarConsultas>
  )
}

function Permissoes({ perfil, contas }) {
  return (
    <div className="grid grid-cols-1 items-start gap-section xl:grid-cols-12">
      <Card
        as="section"
        aria-label="Permissões por módulo"
        className="flex flex-col gap-gutter-md xl:col-span-8"
      >
        <CardHeader
          icon="rule"
          title="Permissões concedidas por módulo"
          subtitle="Organização prevista: Visão Geral, Triagem, Demandas, Gerenciamento, Administração e Conta."
        />
        <ul aria-label="Módulos" className="flex flex-col divide-y divide-light-outline-variant">
          {MODULOS.map((modulo) => (
            <li
              key={modulo}
              className="flex items-center justify-between gap-2 py-2.5 font-body text-body-sm"
            >
              <span className="text-light-on-surface">{modulo}</span>
              <span className="text-light-on-surface-variant">Sem dados de permissões</span>
            </li>
          ))}
        </ul>
        <Nota titulo="Matriz de permissões indisponível:">
          a camada de dados ainda não fornece as permissões dos perfis nem a operação de edição.
          Nenhuma permissão é exibida para não apresentar informação inexistente.
          {perfil.protegido &&
            ' As permissões deste perfil são definidas pelo sistema e não podem ser editadas pelo Administrador.'}
        </Nota>
      </Card>

      <aside className="xl:col-span-4">
        <Card as="section" aria-label="Resumo do perfil" className="flex flex-col gap-gutter-md">
          <CardHeader icon="admin_panel_settings" title="Resumo do perfil" />
          <Resumo
            itens={[
              ['Descrição', perfil.descricao],
              ['Contas vinculadas', plural(contas.length, 'conta')],
              ['Contas ativas', contas.filter((u) => u.ativo).length],
              ['Protegido', perfil.protegido ? 'Sim — não pode ser inativado' : 'Não'],
              ['Situação', <Situacao key="s" ativo={perfil.ativo} />],
            ]}
          />
          {!perfil.protegido && (
            <div className="flex justify-end">
              <AcaoIndisponivel icon="block">
                {perfil.ativo ? 'Inativar perfil' : 'Reativar perfil'}
              </AcaoIndisponivel>
            </div>
          )}
        </Card>
      </aside>
    </div>
  )
}
