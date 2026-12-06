import { Link, useParams } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { PATHS, caminhoDepartamentoAdmin, caminhoUsuarioAdmin } from '@/app/paths'
import { useCatalogo, useEquipe, useUsuarios } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { AcaoIndisponivel, Nota, Situacao } from '@/features/gerenciamento/componentes'
import { nomes } from '@/features/gerenciamento/regras'
import { CabecalhoDetalhe, ItemVinculo, Resumo, SemFonteDeDados } from './componentes'
import { papelNaEquipe } from './regras'

/*
 * Administração — Detalhes da Equipe (administra_o_detalhes_da_equipe).
 * Membros e supervisores vigentes, dados estruturais (Departamento,
 * Subcategorias atendidas, limite) e situação (GET /equipes/:id).
 * As Equipes padrão Triagem e Validação são protegidas. O histórico de
 * alocação existe na base, mas não é exposto pela camada de dados.
 */

const idDaRota = (params) => Number(params.idEquipe)

export function EquipeCabecalho() {
  const equipe = useEquipe(idDaRota(useParams())).data
  return (
    <CabecalhoDetalhe
      voltar={{ label: 'Equipes', to: PATHS.administracaoEquipes }}
      atual={equipe?.nome ?? 'Equipe'}
      titulo={equipe?.nome ?? 'Detalhes da Equipe'}
    >
      {equipe && <Situacao ativo={equipe.ativo} feminino padrao={equipe.padrao} />}
    </CabecalhoDetalhe>
  )
}

export function EquipeAcoes() {
  const equipe = useEquipe(idDaRota(useParams())).data
  if (!equipe || equipe.padrao) return null
  return (
    <AcaoIndisponivel icon="block">
      {equipe.ativo ? 'Inativar equipe' : 'Reativar equipe'}
    </AcaoIndisponivel>
  )
}

export default function EquipeDetalhesPage() {
  const equipe = useEquipe(idDaRota(useParams()))
  const usuarios = useUsuarios()
  const catalogo = useCatalogo()
  return (
    <AguardarConsultas
      queries={[equipe, usuarios, catalogo]}
      titulo="Não foi possível abrir a equipe"
      carregando="Carregando a equipe"
    >
      {() => (
        <Conteudo
          equipe={equipe.data}
          usuarios={usuarios.data}
          subcategorias={catalogo.data.subcategorias.filter(
            (s) => s.id_equipe === equipe.data.id_equipe,
          )}
        />
      )}
    </AguardarConsultas>
  )
}

function Conteudo({ equipe, usuarios, subcategorias }) {
  const membros = [
    ...equipe.supervisores.map((u) => ({ ...u, papel: 'Supervisor' })),
    ...equipe.membros.map((u) => ({
      ...u,
      papel: papelNaEquipe(usuarios, u.id_usuario, 'Membro'),
    })),
  ]

  return (
    <div className="grid grid-cols-1 items-start gap-section xl:grid-cols-12">
      <div className="flex flex-col gap-section xl:col-span-8">
        <Card as="section" aria-label="Membros da equipe" className="flex flex-col gap-gutter-md">
          <CardHeader icon="groups" title={`Membros da equipe (${membros.length})`} />
          {membros.length ? (
            <ul className="flex flex-col gap-gutter-sm">
              {membros.map((membro) => (
                <ItemVinculo
                  key={`${membro.papel}-${membro.id_usuario}`}
                  acao={
                    <Button
                      as={Link}
                      to={caminhoUsuarioAdmin(membro.id_usuario)}
                      variant="link"
                      aria-label={`Ver conta de ${membro.nome_completo}`}
                    >
                      Ver conta
                    </Button>
                  }
                >
                  {`${membro.nome_completo} · ${membro.papel}`}
                </ItemVinculo>
              ))}
            </ul>
          ) : (
            <EmptyState icon="group_off" title="Nenhum membro vinculado" />
          )}
          <Nota>
            A alocação e a movimentação de atendentes são feitas pela gestão operacional (Gerente e
            Supervisor), não pela Administração.
          </Nota>
        </Card>
        <SemFonteDeDados
          icon="history"
          titulo="Histórico de alocação e movimentação"
          descricao="Os vínculos têm início e fim na base, mas a camada de dados ainda não expõe esse histórico."
        />
      </div>

      <aside className="xl:col-span-4">
        <Card
          as="section"
          aria-label="Dados estruturais e operacionais"
          className="flex flex-col gap-gutter-md"
        >
          <CardHeader icon="hub" title="Dados estruturais e operacionais" />
          <Resumo
            itens={[
              [
                'Departamento',
                <Button
                  key="dep"
                  as={Link}
                  to={caminhoDepartamentoAdmin(equipe.departamento.id_departamento)}
                  variant="link"
                >
                  {equipe.departamento.nome}
                </Button>,
              ],
              ['Supervisor', nomes(equipe.supervisores, 'nome_completo')],
              ['Demandas ativas', equipe.demandas_ativas],
              [
                'Limite simultâneo',
                equipe.limite_demandas_simultaneas ?? 'Não se aplica (equipe da Central)',
              ],
              ['Subcategorias', equipe.padrao ? 'Equipe padrão da Central' : nomes(subcategorias)],
              ['Criação', dataHora(equipe.data_criacao)],
            ]}
          />
          {equipe.padrao ? (
            <Nota titulo="Equipe protegida:">
              equipe padrão da Central; não pode ser inativada ou removida.
            </Nota>
          ) : (
            <div className="flex justify-end">
              <AcaoIndisponivel icon="edit">Editar equipe</AcaoIndisponivel>
            </div>
          )}
        </Card>
      </aside>
    </div>
  )
}
