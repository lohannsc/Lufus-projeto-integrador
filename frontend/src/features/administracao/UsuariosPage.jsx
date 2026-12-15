import { useState } from 'react'
import { Link } from 'react-router'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import FilterChips from '@/components/ui/FilterChips'
import Select from '@/components/ui/Select'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { caminhoUsuarioAdmin } from '@/app/paths'
import { useReferencias, useUsuarios } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { BarraLista, Busca, Nota, Situacao } from '@/features/gerenciamento/componentes'
import { contem } from '@/features/gerenciamento/regras'
import { PATHS } from '@/app/paths'
import StatCard from '@/components/ui/StatCard'
import { AcessoRapido, BlocoAcesso, Destaque } from '@/features/visao-geral/componentes'
import { PaginaAdministracao } from './componentes'
import { SITUACOES, filtrarSituacao, nomeDaFuncao, nomesDosPerfis } from './regras'
import { NovoUsuarioModal, SituacaoContaModal } from './UsuarioModais'

/*
 * Administração — Usuários (administra_o_usu_rios; RN §8 e §10.2).
 * Contas com perfil de acesso, função operacional e situação (GET /usuarios).
 * Perfil e função aparecem em colunas separadas (RN §8.1).
 *
 * Novo usuário, Inativar e Reativar (IS-11; regras em mocks/domain/usuarios.js).
 * O cadastro (D-15) pede nome e e-mail e, opcionalmente, zero, um ou vários
 * perfis de acesso (P-01, M-17); a conta nova fica Não alocada (M-16).
 */

const TODOS = ''

export default function UsuariosPage() {
  const usuarios = useUsuarios()
  const referencias = useReferencias()
  return (
    <PaginaAdministracao>
      <AguardarConsultas
        queries={[usuarios, referencias]}
        titulo="Não foi possível carregar os usuários"
        carregando="Carregando os usuários"
      >
        {() => <Lista usuarios={usuarios.data} perfis={referencias.data.perfis_acesso} />}
      </AguardarConsultas>
    </PaginaAdministracao>
  )
}

function Lista({ usuarios, perfis }) {
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState('todos')
  const [perfil, setPerfil] = useState(TODOS)
  const [novo, setNovo] = useState(false)
  const [situacaoDe, setSituacaoDe] = useState(null)

  const visiveis = filtrarSituacao(usuarios, situacao)
    .filter((u) => perfil === TODOS || u.perfis.some((p) => p.codigo === perfil))
    .filter((u) => contem(busca, u.nome_completo, u.email, u.username))

  const ativos = usuarios.filter((u) => u.ativo).length
  const semFuncao = usuarios.filter((u) => u.funcao == null).length
  return (
    <div className="flex flex-col gap-[28px]">
      {/* Proposta v2 "Contas de usuário": destaque com KPIs, acesso rápido e lista. */}
      <Destaque
        titulo="Contas de usuário"
        descricao="Situação atual das contas cadastradas no sistema."
        label="Indicadores de contas"
      >
        <StatCard label="Total de contas" value={usuarios.length} />
        <StatCard label="Contas ativas" value={ativos} />
        <StatCard label="Contas inativas" value={usuarios.length - ativos} />
        <StatCard
          label="Sem função operacional"
          value={semFuncao}
          helper="Não alocados"
          helperVariant="pill"
          helperTone={semFuncao ? 'warning' : 'default'}
        />
      </Destaque>
      <AcessoRapido
        titulo="Ações rápidas de contas"
        apoio="Governança"
        label="Ações rápidas de contas"
      >
        <BlocoAcesso
          to={PATHS.administracaoPerfis}
          icon="admin_panel_settings"
          rotulo="Perfis de acesso"
        />
        <BlocoAcesso to={PATHS.administracaoDepartamentos} icon="domain" rotulo="Departamentos" />
        <BlocoAcesso to={PATHS.administracaoEquipes} icon="groups" rotulo="Equipes" />
        <BlocoAcesso to={PATHS.administracaoAuditoria} icon="receipt_long" rotulo="Auditoria" />
      </AcessoRapido>
      <Card as="section" aria-label="Usuários" padding="none" className="flex flex-col">
        <header className="border-b border-light-outline-variant bg-light-surface-container-low px-gutter-xl py-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface">Lista de contas</h2>
        </header>
        <div className="flex flex-col gap-gutter-md p-gutter-xl">
          <BarraLista
            acao={
              <Button icon="person_add" onClick={() => setNovo(true)}>
                Novo usuário
              </Button>
            }
          >
            <Busca
              label="Buscar usuários"
              placeholder="Buscar por nome, e-mail ou usuário..."
              value={busca}
              onChange={setBusca}
            />
            <div className="w-full sm:w-60">
              <Select
                size="sm"
                aria-label="Perfil de acesso"
                value={perfil}
                onChange={(event) => setPerfil(event.target.value)}
              >
                <option value={TODOS}>Todos os perfis</option>
                {perfis.map((p) => (
                  <option key={p.codigo} value={p.codigo}>
                    {p.nome}
                  </option>
                ))}
              </Select>
            </div>
          </BarraLista>
          <FilterChips
            label="Situação da conta"
            value={situacao}
            onChange={setSituacao}
            items={SITUACOES.map((s) => ({
              ...s,
              count: filtrarSituacao(usuarios, s.value).length,
            }))}
          />
        </div>

        {visiveis.length ? (
          <Table>
            <THead>
              <tr>
                <TH>Usuário</TH>
                <TH>Perfil de acesso</TH>
                <TH>Função operacional</TH>
                <TH>Situação</TH>
                <TH align="right">Ações</TH>
              </tr>
            </THead>
            <TBody>
              {visiveis.map((usuario) => (
                <TR key={usuario.id_usuario}>
                  <TD>
                    <span className="flex items-center gap-gutter-sm">
                      <Avatar name={usuario.nome_completo} src={usuario.avatar} />
                      <span className="min-w-0">
                        <span className="block font-title text-title-md text-light-on-surface">
                          {usuario.nome_completo}
                        </span>
                        <span className="block font-body text-body-sm text-light-on-surface-variant">
                          {usuario.email}
                        </span>
                      </span>
                    </span>
                  </TD>
                  <TD>{nomesDosPerfis(usuario)}</TD>
                  <TD>
                    {usuario.funcao ? (
                      nomeDaFuncao(usuario)
                    ) : (
                      <Badge tone="warning">Não alocado</Badge>
                    )}
                  </TD>
                  <TD>
                    <Situacao ativo={usuario.ativo} />
                  </TD>
                  <TD align="right">
                    <span className="inline-flex flex-wrap justify-end gap-2">
                      <Button
                        as={Link}
                        to={caminhoUsuarioAdmin(usuario.id_usuario)}
                        variant="link"
                        aria-label={`Detalhes de ${usuario.nome_completo}`}
                      >
                        Detalhes
                      </Button>
                      <Button
                        variant="link"
                        onClick={() => setSituacaoDe(usuario)}
                        aria-label={`${usuario.ativo ? 'Inativar' : 'Reativar'} ${usuario.nome_completo}`}
                      >
                        {usuario.ativo ? 'Inativar' : 'Reativar'}
                      </Button>
                    </span>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : (
          <EmptyState
            title="Nenhum usuário encontrado"
            description="Ajuste a busca, o perfil ou a situação da conta."
          />
        )}
        <div className="p-gutter-xl">
          <Nota>
            Contas não são excluídas: utiliza-se a inativação, bloqueada enquanto houver Demandas
            ativas atribuídas. A função operacional e a alocação são definidas pelo Gerente, em
            Gerenciamento.
          </Nota>
        </div>
        {novo && <NovoUsuarioModal onClose={() => setNovo(false)} />}
        {situacaoDe && (
          <SituacaoContaModal usuario={situacaoDe} onClose={() => setSituacaoDe(null)} />
        )}
      </Card>
    </div>
  )
}
