import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import StatCard from '@/components/ui/StatCard'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/Table'
import { PATHS } from '@/app/paths'
import { useDepartamentos, useEquipes, useReferencias, useUsuarios } from '@/services/queries'
import {
  AguardarDados,
  Atalho,
  DashboardGrid,
  Indicadores,
  ListaVazia,
  Painel,
  PainelLateral,
} from './componentes'
import { contasPorPerfil, plural } from './indicadores'

/*
 * Tela 10 — Visão Geral do Administrador (dashboard_administrador).
 * Resumo estrutural: contas, Departamentos, Equipes e perfis de acesso.
 * Sem indicadores pessoais de desempenho (RN §11).
 *
 * Os atalhos levam às telas correspondentes da Administração.
 */
export default function AdministradorDashboard() {
  const usuarios = useUsuarios()
  const departamentos = useDepartamentos()
  const equipes = useEquipes()
  const referencias = useReferencias()

  return (
    <AguardarDados queries={[usuarios, departamentos, equipes, referencias]}>
      {() => (
        <Conteudo
          usuarios={usuarios.data}
          departamentos={departamentos.data}
          equipes={equipes.data}
          perfis={referencias.data.perfis_acesso}
        />
      )}
    </AguardarDados>
  )
}

function Conteudo({ usuarios, departamentos, equipes, perfis }) {
  const ativos = usuarios.filter((u) => u.ativo).length
  const triagemCentral = departamentos.find((d) => d.padrao)
  // Equipes técnicas: as que não pertencem à estrutura padrão da Central de Atendimento.
  const tecnicas = equipes.filter((e) => !e.padrao)
  const tecnicasAtivas = tecnicas.filter((e) => e.ativo).length
  const perfisAtivos = perfis.filter((p) => p.ativo)

  return (
    <DashboardGrid
      main={
        <>
          <Indicadores label="Indicadores estruturais">
            <StatCard
              label="Usuários cadastrados"
              value={usuarios.length}
              helper={`${plural(ativos, 'ativo')} · ${plural(usuarios.length - ativos, 'inativo')}`}
              helperTone="success"
            />
            <StatCard
              label="Departamentos"
              value={departamentos.length}
              helper={triagemCentral ? `Inclui ${triagemCentral.nome}` : undefined}
            />
            <StatCard
              label="Equipes técnicas"
              value={tecnicas.length}
              helper={`${plural(tecnicasAtivas, 'ativa')} · ${plural(tecnicas.length - tecnicasAtivas, 'inativa')}`}
            />
            <StatCard
              label="Perfis de acesso"
              value={perfis.length}
              helper={plural(perfisAtivos.length, 'ativo')}
            />
          </Indicadores>

          <Painel
            icon="admin_panel_settings"
            title="Contas por perfil de acesso"
            subtitle="Separação entre perfil de permissão e alocação operacional."
            action={
              <Button as={Link} to={PATHS.administracaoPerfis} variant="secondary" size="sm">
                Gerenciar perfis
              </Button>
            }
          >
            <Table>
              <THead>
                <tr>
                  <TH>Perfil de acesso</TH>
                  <TH>Ativos</TH>
                  <TH>Inativos</TH>
                  <TH align="right">Acesso</TH>
                </tr>
              </THead>
              <TBody>
                {contasPorPerfil(perfis, usuarios).map((linha) => (
                  <TR key={linha.id}>
                    <TD className="text-body-md">{linha.nome}</TD>
                    <TD variant="mono">{linha.ativos}</TD>
                    <TD variant="mono">{linha.inativos}</TD>
                    <TD align="right">
                      <Button
                        as={Link}
                        to={PATHS.administracaoUsuarios}
                        variant="link"
                        aria-label={`Ver contas: ${linha.nome}`}
                      >
                        Ver contas
                      </Button>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </Painel>
        </>
      }
      aside={
        <>
          <PainelLateral title="Acesso rápido" icon="bolt" iconTone="secondary">
            <nav aria-label="Acesso rápido" className="flex flex-col gap-gutter-sm">
              <Atalho to={PATHS.administracaoUsuarios}>Administração de Usuários</Atalho>
              <Atalho to={PATHS.administracaoDepartamentos}>
                Departamentos e Central de Atendimento
              </Atalho>
              <Atalho to={PATHS.administracaoEquipes}>Equipes e Escopos</Atalho>
              <Atalho to={PATHS.administracaoStatus}>Status de Atendimento</Atalho>
              <Atalho to={PATHS.administracaoAuditoria}>Auditoria e Registros</Atalho>
            </nav>
          </PainelLateral>

          <PainelLateral
            title="Registros recentes"
            icon="history"
            action={
              <Button as={Link} to={PATHS.administracaoAuditoria} variant="link">
                Ver tudo
              </Button>
            }
          >
            {/* A trilha de auditoria não tem fonte de dados nos mocks da Etapa 4. */}
            <ListaVazia>Nenhum registro de auditoria disponível.</ListaVazia>
          </PainelLateral>
        </>
      }
    />
  )
}
