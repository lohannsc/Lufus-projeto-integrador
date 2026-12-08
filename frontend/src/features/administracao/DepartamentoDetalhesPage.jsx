import { Link, useParams } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { PATHS, caminhoEquipeAdmin, caminhoUsuarioAdmin } from '@/app/paths'
import { useDepartamento, useEquipes, useOperacao } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { AcaoIndisponivel, Nota, Situacao } from '@/features/gerenciamento/componentes'
import { CabecalhoDetalhe, ItemVinculo, Resumo, SemFonteDeDados } from './componentes'
import { usuariosVinculados } from './regras'

/*
 * Administração — Detalhes do Departamento (administra_o_detalhes_do_departamento).
 * Dados cadastrais, Equipes vinculadas e usuários associados (supervisores do
 * Departamento e das Equipes e membros das Equipes), com links para os
 * detalhes. A Central de Atendimento é protegida e não oferece inativação (RN §9).
 */

const idDaRota = (params) => Number(params.idDepartamento)

export function DepartamentoCabecalho() {
  const departamento = useDepartamento(idDaRota(useParams())).data
  return (
    <CabecalhoDetalhe
      voltar={{ label: 'Departamentos', to: PATHS.administracaoDepartamentos }}
      atual={departamento?.nome ?? 'Departamento'}
      titulo={departamento?.nome ?? 'Detalhes do Departamento'}
    >
      {departamento && <Situacao ativo={departamento.ativo} padrao={departamento.padrao} />}
    </CabecalhoDetalhe>
  )
}

export function DepartamentoAcoes() {
  const departamento = useDepartamento(idDaRota(useParams())).data
  if (!departamento || departamento.padrao) return null
  return (
    <AcaoIndisponivel icon="block">
      {departamento.ativo ? 'Inativar departamento' : 'Reativar departamento'}
    </AcaoIndisponivel>
  )
}

export default function DepartamentoDetalhesPage() {
  const id = idDaRota(useParams())
  const departamento = useDepartamento(id)
  const equipes = useEquipes({ departamento: id })
  const operacao = useOperacao()
  return (
    <AguardarConsultas
      queries={[departamento, equipes, operacao]}
      titulo="Não foi possível abrir o departamento"
      carregando="Carregando o departamento"
    >
      {() => (
        <Conteudo
          departamento={departamento.data}
          equipes={equipes.data}
          operacao={operacao.data}
        />
      )}
    </AguardarConsultas>
  )
}

function Conteudo({ departamento, equipes, operacao }) {
  const usuarios = usuariosVinculados(equipes, departamento.supervisores)
  return (
    <div className="grid grid-cols-1 items-start gap-section xl:grid-cols-12">
      <div className="grid grid-cols-1 gap-section md:grid-cols-2 xl:col-span-8">
        <Card as="section" aria-label="Equipes vinculadas" className="flex flex-col gap-gutter-md">
          <CardHeader icon="groups" title={`Equipes vinculadas (${equipes.length})`} />
          {equipes.length ? (
            <ul className="flex flex-col gap-gutter-sm">
              {equipes.map((equipe) => (
                <ItemVinculo
                  key={equipe.id_equipe}
                  acao={
                    <Button
                      as={Link}
                      to={caminhoEquipeAdmin(equipe.id_equipe)}
                      variant="link"
                      aria-label={`Ver equipe ${equipe.nome}`}
                    >
                      Ver equipe
                    </Button>
                  }
                >
                  {equipe.nome}
                </ItemVinculo>
              ))}
            </ul>
          ) : (
            <EmptyState icon="group_off" title="Nenhuma equipe vinculada" />
          )}
        </Card>

        <Card as="section" aria-label="Usuários associados" className="flex flex-col gap-gutter-md">
          <CardHeader icon="person" title={`Usuários associados (${usuarios.length})`} />
          {usuarios.length ? (
            <ul className="flex flex-col gap-gutter-sm">
              {usuarios.map((usuario) => (
                <ItemVinculo
                  key={usuario.id_usuario}
                  acao={
                    <Button
                      as={Link}
                      to={caminhoUsuarioAdmin(usuario.id_usuario)}
                      variant="link"
                      aria-label={`Ver usuário ${usuario.nome_completo}`}
                    >
                      Ver usuário
                    </Button>
                  }
                >
                  {`${usuario.nome_completo} (${usuario.papel})`}
                </ItemVinculo>
              ))}
            </ul>
          ) : (
            <EmptyState icon="person_off" title="Nenhum usuário associado" />
          )}
        </Card>
      </div>

      <aside className="flex flex-col gap-section xl:col-span-4">
        <Card as="section" aria-label="Dados cadastrais" className="flex flex-col gap-gutter-md">
          <CardHeader icon="domain" title="Dados cadastrais" />
          <Resumo
            itens={[
              ['Operação', operacao.nome],
              ['Departamento padrão', departamento.padrao ? 'Sim (protegido)' : 'Não'],
              ['Situação', <Situacao key="s" ativo={departamento.ativo} />],
              ['Criação', dataHora(departamento.data_criacao)],
            ]}
          />
          {departamento.padrao ? (
            <Nota titulo="Departamento protegido:">
              obrigatório para os Atendentes de Triagem; não pode ser renomeado, inativado ou
              substituído.
            </Nota>
          ) : (
            <div className="flex justify-end">
              <AcaoIndisponivel icon="edit">Editar departamento</AcaoIndisponivel>
            </div>
          )}
        </Card>
        <SemFonteDeDados
          icon="history"
          titulo="Histórico de alterações"
          descricao="A camada de dados ainda não expõe o histórico estrutural do departamento."
        />
      </aside>
    </div>
  )
}
