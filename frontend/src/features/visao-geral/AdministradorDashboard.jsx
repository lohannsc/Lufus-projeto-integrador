import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import { PATHS } from '@/app/paths'
import { cn } from '@/lib/cn'
import {
  useAuditoria,
  useDepartamentos,
  useEquipes,
  useReferencias,
  useUsuarios,
} from '@/services/queries'
import { dataHora } from '@/features/triagem/regras'
import {
  AguardarDados,
  ColunaGestao,
  Destaque,
  GraficoComparativo,
  GraficoRosca,
  Indicador,
  ItemGestao,
  ListaVazia,
} from './componentes'
import { contasPorFuncao, contasPorPerfil, plural } from './indicadores'

/*
 * Tela 10 — Visão Geral do Administrador (dashboard_administrador).
 * Resumo estrutural: contas, Departamentos, Equipes e perfis de acesso, sem
 * indicadores pessoais de desempenho (RN §11) nem métricas de Tickets e
 * Demandas: a operação fica nas Visões Gerais operacionais e a manutenção, em
 * /administracao.
 *
 * Grade:
 * 1. faixa de indicadores estruturais (StatCards de 3 faixas);
 * 2. 8 + 4 colunas: à esquerda, os dois gráficos lado a lado (contas por função
 *    operacional e contas ativas e inativas por perfil) e os registros
 *    recentes da Auditoria Geral (IS-13); à direita (288px), o Menu rápido
 *    com as 6 áreas da Administração.
 * Todos os números vêm da API.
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
          funcoes={referencias.data.funcoes_operacionais ?? []}
        />
      )}
    </AguardarDados>
  )
}

function Conteudo({ usuarios, departamentos, equipes, perfis, funcoes }) {
  const ativos = usuarios.filter((u) => u.ativo).length
  const naoAlocados = usuarios.filter((u) => u.funcao == null).length
  const triagemCentral = departamentos.find((d) => d.padrao)
  // Equipes técnicas: as que não pertencem à estrutura padrão da Central de Triagem.
  const tecnicas = equipes.filter((e) => !e.padrao)
  const perfisAtivos = perfis.filter((p) => p.ativo)

  return (
    <div className="flex flex-col gap-[28px]">
      <Destaque
        titulo="Estrutura do sistema"
        descricao="Contas, departamentos, equipes e perfis de acesso cadastrados."
        contador={plural(usuarios.length, 'conta')}
        label="Indicadores estruturais"
      >
        <Indicador
          label="Contas ativas"
          value={ativos}
          helper={plural(naoAlocados, 'não alocada', 'não alocadas')}
          tone={naoAlocados ? 'warning' : 'neutral'}
        />
        <Indicador
          label="Departamentos"
          value={departamentos.length}
          helper={triagemCentral ? `Inclui ${triagemCentral.nome}` : undefined}
          tone="info"
        />
        <Indicador
          label="Equipes"
          value={equipes.length}
          helper={`${plural(tecnicas.length, 'técnica')} · ${plural(equipes.length - tecnicas.length, 'da Central', 'da Central')}`}
          tone="limite"
        />
        <Indicador
          label="Perfis de acesso"
          value={perfis.length}
          helper={plural(perfisAtivos.length, 'ativo')}
          tone="success"
        />
      </Destaque>

      <div className="grid grid-cols-1 items-start gap-x-[32px] gap-y-[28px] xl:grid-cols-[minmax(0,1fr)_288px]">
        <div className="flex min-w-0 flex-col gap-[28px]">
          <div className="grid grid-cols-1 items-stretch gap-[28px] md:grid-cols-2">
            <GraficoRosca
              titulo="Contas por função operacional"
              descricao="Funções oficiais e contas sem alocação."
              itens={contasPorFuncao(funcoes, usuarios).map((g) => ({
                rotulo: g.nome,
                valor: g.total,
                neutro: g.id === 'nao-alocado',
              }))}
              vazio="Nenhuma conta cadastrada."
              unidade="conta"
            />
            <GraficoComparativo
              titulo="Contas ativas e inativas por perfil"
              descricao="Situação das contas em cada perfil de acesso."
              linhas={contasPorPerfil(perfis, usuarios).map((l) => ({
                rotulo: l.nome,
                a: l.ativos,
                b: l.inativos,
              }))}
              legendas={['Ativas', 'Inativas']}
              vazio="Nenhuma conta cadastrada."
              unidade="conta"
              percentual
              totalRegistros={usuarios.length}
            />
          </div>
          <Bloco
            title="Registros recentes"
            action={
              <Button as={Link} to={PATHS.administracaoAuditoria} variant="link">
                Ver tudo
              </Button>
            }
          >
            <RegistrosRecentes />
          </Bloco>
        </div>

        <ColunaGestao titulo="Menu rápido" apoio="Administração" label="Menu rápido">
          <ItemGestao
            to={PATHS.administracaoUsuarios}
            icon="manage_accounts"
            titulo="Usuários"
            detalhe={`${plural(usuarios.length, 'conta')} · ${plural(ativos, 'ativa')}`}
            tone="success"
          />
          <ItemGestao
            to={PATHS.administracaoDepartamentos}
            icon="corporate_fare"
            titulo="Departamentos"
            detalhe={`${plural(departamentos.length, 'departamento')} · Central inclusa`}
            tone="turquoise"
          />
          <ItemGestao
            to={PATHS.administracaoEquipes}
            icon="groups"
            titulo="Equipes"
            detalhe={`${plural(tecnicas.length, 'equipe técnica', 'equipes técnicas')} e escopos`}
            tone="violet"
          />
          <ItemGestao
            to={PATHS.administracaoPerfis}
            icon="admin_panel_settings"
            titulo="Perfis de Acesso"
            detalhe="Permissões por módulo"
            tone="amber"
          />
          <ItemGestao
            to={PATHS.administracaoStatus}
            icon="rule"
            titulo="Status de Atendimento"
            detalhe="Ciclo de vida de Tickets e Demandas"
            tone="info"
          />
          <ItemGestao
            to={PATHS.administracaoAuditoria}
            icon="history"
            titulo="Auditoria e Registros"
            detalhe="Trilha de registros do sistema"
            tone="neutral"
          />
        </ColunaGestao>
      </div>
    </div>
  )
}

const RECENTES = 5

/** Últimos eventos da Auditoria Geral (somente leitura; detalhes na Administração). */
function RegistrosRecentes() {
  const auditoria = useAuditoria()
  return (
    <AguardarDados queries={[auditoria]}>
      {() =>
        auditoria.data.eventos.length === 0 ? (
          <ListaVazia>Nenhum registro de auditoria disponível.</ListaVazia>
        ) : (
          <ul aria-label="Registros recentes de auditoria" className="flex flex-col gap-gutter-sm">
            {auditoria.data.eventos.slice(0, RECENTES).map((e) => (
              <li
                key={e.id_evento}
                className="flex flex-col gap-0.5 rounded-sm bg-light-surface-container-low px-gutter-md py-2.5"
              >
                <span className="font-body text-body-md">{e.tipo.nome}</span>
                <span className="font-body text-body-sm text-lufus-muted">
                  {e.modulo.nome} · {e.usuario?.nome_completo ?? 'Sistema (automático)'} ·{' '}
                  {dataHora(e.data_hora)}
                </span>
              </li>
            ))}
          </ul>
        )
      }
    </AguardarDados>
  )
}

/**
 * Card de seção da nova proposta (fundo creme claro, borda areia).
 * `flush`: conteúdo encostado nas bordas (tabelas), com o cabeçalho separado por filete.
 */
function Bloco({ title, subtitle, action, flush = false, className, children }) {
  return (
    <section
      aria-label={title}
      className={cn(
        'flex flex-col overflow-hidden rounded-md border border-[#eae4ee] bg-light-surface-container-lowest shadow-card',
        !flush && 'gap-gutter-lg p-gutter-xl',
        className,
      )}
    >
      <header
        className={cn(
          'flex flex-wrap items-center justify-between gap-gutter-md',
          flush && 'border-b border-lufus-sand px-gutter-xl py-gutter-lg',
        )}
      >
        <div className="min-w-0">
          <h2 className="font-title text-title-lg text-lufus-plum">{title}</h2>
          {subtitle && <p className="font-body text-body-sm text-lufus-muted">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}
