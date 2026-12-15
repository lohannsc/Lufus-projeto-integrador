import { useState } from 'react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Select from '@/components/ui/Select'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useSession } from '@/app/session/session-context'
import { useDepartamentos, useEquipes, useReferencias, useUsuarios } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import AlocacaoModal from './AlocacaoModal'
import { BarraLista, Busca, Nota, PaginaGerenciamento, Restrito } from './componentes'
import { contem, descreverAlocacao, ehGerente, escopoDaGestao, fazGestao } from './regras'

/*
 * Gerenciamento — Alocação de Usuários (gerenciamento_aloca_o_de_usu_rios).
 * Perfil de acesso, função operacional e alocação (Departamento / Equipe) de
 * cada conta (GET /usuarios). Perfil e função são conceitos distintos; sem
 * função o usuário é Não alocado (RN §8.1). Pendências de obrigatoriedade
 * (técnico sem Equipe, Triagem fora da Central) ficam destacadas (RN §8.2 e §9).
 *
 * Alocar função / Editar alocação (IS-12; RN §8.6 e §9.1): exclusivas do
 * Gerente, em um único modal (AlocacaoModal). Contas inativas não são alocadas:
 * a reativação é feita antes, na Administração. O Supervisor consulta só as
 * pessoas do seu escopo.
 */

const TODAS = ''
const NAO_ALOCADO = 'nao-alocado'

export default function AlocacaoUsuariosPage() {
  const { user } = useSession()
  return (
    <PaginaGerenciamento>
      {fazGestao(user) ? (
        <Alocacao user={user} />
      ) : (
        <Restrito
          titulo="Alocação disponível para a gestão"
          descricao="A alocação de usuários é consultada pelo Gerente e pelo Supervisor."
        />
      )}
    </PaginaGerenciamento>
  )
}

function Alocacao({ user }) {
  const usuarios = useUsuarios()
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  const referencias = useReferencias()
  return (
    <AguardarConsultas
      queries={[usuarios, departamentos, equipes, referencias]}
      titulo="Não foi possível carregar os usuários"
      carregando="Carregando os usuários"
    >
      {() => (
        <Lista
          gerente={ehGerente(user)}
          usuarios={usuarios.data.filter(escopoDaGestao(user, equipes.data).usuario)}
          departamentos={departamentos.data}
          equipes={equipes.data}
          funcoes={referencias.data.funcoes_operacionais}
        />
      )}
    </AguardarConsultas>
  )
}

function Lista({ gerente, usuarios, departamentos, equipes, funcoes }) {
  const [busca, setBusca] = useState('')
  const [funcao, setFuncao] = useState(TODAS)
  const [alocando, setAlocando] = useState(null)
  const visiveis = usuarios
    .filter((u) =>
      funcao === TODAS
        ? true
        : funcao === NAO_ALOCADO
          ? u.funcao == null
          : u.funcao?.codigo === funcao,
    )
    .filter((u) => contem(busca, u.nome_completo, u.email, u.funcao?.nome ?? 'Não alocado'))

  return (
    <Card as="section" aria-label="Usuários e alocações" padding="none" className="flex flex-col">
      <div className="p-gutter-xl">
        <BarraLista>
          <Busca
            label="Buscar usuários"
            placeholder="Buscar por nome, e-mail ou função..."
            value={busca}
            onChange={setBusca}
          />
          <div className="w-full sm:w-60">
            <Select
              size="sm"
              aria-label="Filtrar por função"
              value={funcao}
              onChange={(event) => setFuncao(event.target.value)}
            >
              <option value={TODAS}>Todas as funções</option>
              <option value={NAO_ALOCADO}>Não alocado</option>
              {funcoes.map((f) => (
                <option key={f.codigo} value={f.codigo}>
                  {f.nome}
                </option>
              ))}
            </Select>
          </div>
        </BarraLista>
      </div>
      {visiveis.length ? (
        <Table>
          <THead>
            <tr>
              <TH>Usuário</TH>
              <TH>Perfil de acesso</TH>
              <TH>Função operacional</TH>
              <TH>Departamento / Equipe</TH>
              {gerente && <TH align="right">Ações</TH>}
            </tr>
          </THead>
          <TBody>
            {visiveis.map((usuario) => {
              const alocacao = descreverAlocacao(usuario, departamentos)
              return (
                <TR key={usuario.id_usuario}>
                  <TD>
                    <span className="block font-title text-title-md text-light-on-surface">
                      {usuario.nome_completo}
                    </span>
                    <span className="block font-body text-body-sm text-light-on-surface-variant">
                      {usuario.email}
                    </span>
                  </TD>
                  <TD>{usuario.perfis.map((p) => p.nome).join(', ')}</TD>
                  <TD>
                    <span className="inline-flex flex-wrap gap-1.5">
                      {usuario.funcao ? (
                        <Badge tone="success">{usuario.funcao.nome}</Badge>
                      ) : (
                        <Badge tone="warning">Não alocado</Badge>
                      )}
                      {!usuario.ativo && <Badge tone="neutral">Conta inativa</Badge>}
                    </span>
                  </TD>
                  <TD className={alocacao.pendente ? 'text-light-warning' : undefined}>
                    {alocacao.texto}
                  </TD>
                  {gerente && (
                    <TD align="right">
                      <Button
                        size="sm"
                        variant={usuario.funcao ? 'secondary' : 'primary'}
                        disabled={!usuario.ativo}
                        title={
                          usuario.ativo
                            ? undefined
                            : 'Contas inativas não são alocadas: reative a conta na Administração.'
                        }
                        onClick={() => setAlocando(usuario)}
                        aria-label={`${usuario.funcao ? 'Editar alocação' : 'Alocar função'} de ${usuario.nome_completo}`}
                      >
                        {usuario.funcao ? 'Editar alocação' : 'Alocar função'}
                      </Button>
                    </TD>
                  )}
                </TR>
              )
            })}
          </TBody>
        </Table>
      ) : (
        <EmptyState
          title="Nenhum usuário encontrado"
          description="Ajuste a busca ou o filtro de função."
        />
      )}
      <div className="px-gutter-xl pt-gutter-md pb-gutter-xl">
        <Nota titulo="Regras de alocação:">
          cada usuário tem no máximo uma função operacional; o Atendente Técnico precisa de uma
          Equipe e o Atendente de Triagem pertence ao Departamento Central de Triagem. O Supervisor
          tem um único nível de escopo (Equipes ou Departamentos). A movimentação de atendentes
          entre Equipes ainda depende de decisão; a criação de contas fica na Administração.
        </Nota>
      </div>
      {alocando && (
        <AlocacaoModal
          usuario={alocando}
          funcoes={funcoes}
          equipes={equipes}
          departamentos={departamentos}
          onClose={() => setAlocando(null)}
        />
      )}
    </Card>
  )
}
