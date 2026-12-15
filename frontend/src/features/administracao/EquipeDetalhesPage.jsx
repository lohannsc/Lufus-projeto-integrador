import { useState } from 'react'
import { Link, useParams } from 'react-router'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { PATHS, caminhoDepartamentoAdmin, caminhoUsuarioAdmin } from '@/app/paths'
import { useCatalogo, useDepartamentos, useEquipe, useUsuarios } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { Nota, Situacao } from '@/features/gerenciamento/componentes'
import { nomes } from '@/features/gerenciamento/regras'
import { CabecalhoDetalhe, HistoricoRegistro, ItemVinculo } from './componentes'
import { EquipeModal, EquipeSituacao } from './EstruturaModais'
import { papelNaEquipe } from './regras'

/*
 * Administração — Detalhes da Equipe (administra_o_detalhes_da_equipe).
 * Membros e supervisores vigentes, dados estruturais (Departamento,
 * Subcategorias atendidas, limite) e situação (GET /equipes/:id).
 * As Equipes padrão Triagem, Validação e Vencimento são protegidas. O
 * histórico traz as alterações do cadastro registradas na Auditoria.
 */

const idDaRota = (params) => Number(params.idEquipe)

/*
 * Cabeçalho em três níveis: situação, padrão, nome e ações (nível 1);
 * departamento, supervisor, demandas ativas, limite simultâneo e criação
 * (nível 2); escopo com as subcategorias atendidas e, nas equipes padrão, o
 * aviso de proteção (nível 3).
 */
export function EquipeCabecalho({ acoes }) {
  const equipe = useEquipe(idDaRota(useParams())).data
  const catalogo = useCatalogo().data
  const subcategorias =
    equipe && catalogo?.subcategorias.filter((s) => s.id_equipe === equipe.id_equipe)
  return (
    <CabecalhoDetalhe
      voltar={{ label: 'Equipes', to: PATHS.administracaoEquipes }}
      atual={equipe?.nome ?? 'Equipe'}
      titulo={equipe?.nome ?? 'Detalhes da Equipe'}
      acoes={acoes}
      metadados={
        equipe && {
          rotulo: 'Dados estruturais e operacionais',
          itens: [
            {
              rotulo: 'Departamento',
              valor: (
                <Link
                  to={caminhoDepartamentoAdmin(equipe.departamento.id_departamento)}
                  className="text-light-primary hover:underline"
                >
                  {equipe.departamento.nome}
                </Link>
              ),
            },
            { rotulo: 'Supervisor', valor: nomes(equipe.supervisores, 'nome_completo') },
            { rotulo: 'Demandas ativas', valor: equipe.demandas_ativas },
            {
              rotulo: 'Limite simultâneo',
              valor: equipe.limite_demandas_simultaneas ?? 'Não se aplica (equipe da Central)',
            },
            { rotulo: 'Criação', mono: true, valor: dataHora(equipe.data_criacao) },
          ],
        }
      }
      descricao={
        equipe && {
          rotulo: 'Escopo da equipe',
          titulo: 'Escopo: subcategorias atendidas',
          icone: 'category',
          conteudo: (
            <span className="flex flex-col gap-1">
              <span>
                {equipe.padrao
                  ? 'Equipe padrão da Central'
                  : subcategorias
                    ? nomes(subcategorias)
                    : '—'}
              </span>
              {equipe.padrao && (
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  <strong className="font-semibold">Equipe protegida:</strong> equipe padrão da
                  Central; não pode ser renomeada, inativada ou excluída.
                </span>
              )}
            </span>
          ),
        }
      }
    >
      {equipe && <Situacao ativo={equipe.ativo} feminino padrao={equipe.padrao} />}
    </CabecalhoDetalhe>
  )
}
EquipeCabecalho.integraAcoes = true

export function EquipeAcoes() {
  const equipe = useEquipe(idDaRota(useParams())).data
  const departamentos = useDepartamentos().data
  const [aberto, setAberto] = useState(null)
  if (!equipe || equipe.padrao) return null
  const fechar = () => setAberto(null)
  return (
    <>
      <Button
        variant="secondary"
        icon="edit"
        disabled={!departamentos}
        onClick={() => setAberto('editar')}
      >
        Editar equipe
      </Button>
      <Button
        variant={equipe.ativo ? 'secondary' : 'primary'}
        onClick={() => setAberto('situacao')}
      >
        {equipe.ativo ? 'Inativar equipe' : 'Reativar equipe'}
      </Button>
      {aberto === 'editar' && (
        <EquipeModal equipe={equipe} departamentos={departamentos} onClose={fechar} />
      )}
      {aberto === 'situacao' && <EquipeSituacao equipe={equipe} onClose={fechar} />}
    </>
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
      {() => <Conteudo equipe={equipe.data} usuarios={usuarios.data} />}
    </AguardarConsultas>
  )
}

function Conteudo({ equipe, usuarios }) {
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
      </div>

      <aside className="xl:col-span-4">
        <HistoricoRegistro tipo="Equipe" id={equipe.id_equipe} />
      </aside>
    </div>
  )
}
