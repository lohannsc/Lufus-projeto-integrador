import { useState } from 'react'
import { Link, useParams } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { PATHS, caminhoEquipeAdmin, caminhoUsuarioAdmin } from '@/app/paths'
import { useDepartamento, useEquipes, useOperacao } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { Situacao } from '@/features/gerenciamento/componentes'
import { CabecalhoDetalhe, HistoricoRegistro, ItemVinculo } from './componentes'
import { DepartamentoModal, DepartamentoSituacao } from './EstruturaModais'
import { usuariosVinculados } from './regras'

/*
 * Administração — Detalhes do Departamento (administra_o_detalhes_do_departamento).
 * Dados cadastrais, Equipes vinculadas e usuários associados (supervisores do
 * Departamento e das Equipes e membros das Equipes), com links para os
 * detalhes. A Central de Triagem é protegida e não oferece inativação (RN §9).
 */

const idDaRota = (params) => Number(params.idDepartamento)

/*
 * Cabeçalho em três níveis: situação, padrão, nome e ações (nível 1);
 * operação, departamento padrão, equipes vinculadas, usuários associados e
 * criação (nível 2); aviso de departamento protegido, quando houver (nível 3).
 */
export function DepartamentoCabecalho({ acoes }) {
  const id = idDaRota(useParams())
  const departamento = useDepartamento(id).data
  const equipes = useEquipes({ departamento: id }).data
  const operacao = useOperacao().data
  const usuarios = equipes && departamento && usuariosVinculados(equipes, departamento.supervisores)
  const quantidade = (n, singular, plural) =>
    n == null ? '—' : `${n} ${n === 1 ? singular : plural}`
  return (
    <CabecalhoDetalhe
      voltar={{ label: 'Departamentos', to: PATHS.administracaoDepartamentos }}
      atual={departamento?.nome ?? 'Departamento'}
      titulo={departamento?.nome ?? 'Detalhes do Departamento'}
      acoes={acoes}
      metadados={
        departamento && {
          rotulo: 'Dados cadastrais',
          itens: [
            { rotulo: 'Operação', valor: operacao?.nome ?? '—' },
            {
              rotulo: 'Departamento padrão',
              valor: departamento.padrao ? 'Sim (protegido)' : 'Não',
            },
            {
              rotulo: 'Equipes vinculadas',
              valor: quantidade(equipes?.length, 'equipe', 'equipes'),
            },
            {
              rotulo: 'Usuários associados',
              valor: quantidade(usuarios?.length, 'usuário', 'usuários'),
            },
            { rotulo: 'Criação', mono: true, valor: dataHora(departamento.data_criacao) },
          ],
        }
      }
      descricao={
        departamento?.padrao && {
          rotulo: 'Proteção do departamento',
          titulo: 'Estrutura protegida',
          icone: 'lock',
          conteudo: (
            <>
              <strong className="font-semibold">Departamento protegido:</strong> obrigatório para os
              Atendentes de Triagem; não pode ser renomeado, inativado ou excluído.
            </>
          ),
        }
      }
    >
      {departamento && <Situacao ativo={departamento.ativo} padrao={departamento.padrao} />}
    </CabecalhoDetalhe>
  )
}
DepartamentoCabecalho.integraAcoes = true

export function DepartamentoAcoes() {
  const departamento = useDepartamento(idDaRota(useParams())).data
  const [aberto, setAberto] = useState(null)
  if (!departamento || departamento.padrao) return null
  const fechar = () => setAberto(null)
  return (
    <>
      <Button variant="secondary" icon="edit" onClick={() => setAberto('editar')}>
        Editar departamento
      </Button>
      <Button
        variant={departamento.ativo ? 'secondary' : 'primary'}
        onClick={() => setAberto('situacao')}
      >
        {departamento.ativo ? 'Inativar departamento' : 'Reativar departamento'}
      </Button>
      {aberto === 'editar' && <DepartamentoModal departamento={departamento} onClose={fechar} />}
      {aberto === 'situacao' && (
        <DepartamentoSituacao departamento={departamento} onClose={fechar} />
      )}
    </>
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
      {() => <Conteudo departamento={departamento.data} equipes={equipes.data} />}
    </AguardarConsultas>
  )
}

function Conteudo({ departamento, equipes }) {
  const usuarios = usuariosVinculados(equipes, departamento.supervisores)
  return (
    <div className="grid grid-cols-1 items-start gap-section xl:grid-cols-12">
      <div className="grid grid-cols-1 gap-section md:grid-cols-2 xl:col-span-8">
        {/* As quantidades ficam no nível 2 do cabeçalho. */}
        <Card as="section" aria-label="Equipes vinculadas" className="flex flex-col gap-gutter-md">
          <CardHeader icon="groups" title="Equipes vinculadas" />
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
          <CardHeader icon="person" title="Usuários associados" />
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
        <HistoricoRegistro tipo="Departamento" id={departamento.id_departamento} />
      </aside>
    </div>
  )
}
