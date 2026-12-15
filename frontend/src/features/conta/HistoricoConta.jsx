import { Link } from 'react-router'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { PATHS } from '@/app/paths'
import { useAuditoria, useConfiguracaoSla, useLimites } from '@/services/queries'
import { dataHora } from '@/features/triagem/regras'
import { AguardarDados, ListaVazia } from '@/features/visao-geral/componentes'
import { temDados } from './perfilIndicadores'

/*
 * Histórico de ações da conta (perfis sem desempenho individual):
 * - Administrador: os próprios eventos da Auditoria Geral, exclusiva desse perfil;
 * - Gerente: as próprias alterações de SLA e de Limite de Demandas, que as
 *   configurações já devolvem com o autor;
 * - demais casos: não há fonte de dados.
 */
export default function HistoricoConta({ user, limite }) {
  if (temDados(user) && user.perfis.includes('administrador')) {
    return <DoAdministrador user={user} limite={limite} />
  }
  if (temDados(user) && user.visao === 'gerente') return <DoGerente user={user} limite={limite} />
  return <Lista itens={[]} vazio="O histórico desta conta ainda não está disponível." />
}

function DoAdministrador({ user, limite }) {
  const auditoria = useAuditoria({ usuario: user.id })
  return (
    <AguardarDados queries={[auditoria]}>
      {() => (
        <Lista
          limite={limite}
          acao={
            <Button as={Link} to={PATHS.administracaoAuditoria} variant="link">
              Abrir Auditoria
            </Button>
          }
          itens={auditoria.data.eventos.map((e) => ({
            id: e.id_evento,
            titulo: e.tipo.nome,
            detalhe: e.descricao ?? e.modulo.nome,
            data: e.data_hora,
          }))}
        />
      )}
    </AguardarDados>
  )
}

function DoGerente({ user, limite }) {
  const sla = useConfiguracaoSla()
  const limites = useLimites()
  return (
    <AguardarDados queries={[sla, limites]}>
      {() => {
        const meu = (registro) => registro.autor?.id_usuario === user.id
        const equipe = (id) =>
          limites.data.equipes.find((e) => e.id_equipe === id)?.nome ?? 'Equipe'
        const itens = [
          ...sla.data.versoes.filter(meu).map((v) => ({
            id: `sla-${v.id_versao_sla}`,
            titulo: `Configuração de SLA — versão ${v.numero_versao}`,
            detalhe: v.descricao,
            data: v.data_inicio,
          })),
          ...limites.data.historico.filter(meu).map((h) => ({
            id: `limite-${h.id_historico_limite}`,
            titulo: 'Limite de demandas alterado',
            detalhe: `${equipe(h.id_equipe)}: ${h.valor_anterior} → ${h.valor_novo}`,
            data: h.data_hora,
          })),
        ].sort((a, b) => b.data.localeCompare(a.data))
        return (
          <Lista
            itens={itens}
            limite={limite}
            apoio="Suas alterações de SLA e de limite de demandas."
          />
        )
      }}
    </AguardarDados>
  )
}

function Lista({
  itens,
  limite,
  acao,
  apoio,
  vazio = 'Nenhuma ação registrada para a sua conta.',
}) {
  return (
    <Card aria-label="Histórico da conta" padding="md" className="flex flex-col gap-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-headline-xs text-light-on-surface">
            Histórico da conta
          </h2>
          {apoio && <p className="font-body text-body-sm text-light-on-surface-variant">{apoio}</p>}
        </div>
        {acao}
      </header>
      {itens.length === 0 ? (
        <ListaVazia>{vazio}</ListaVazia>
      ) : (
        <ul aria-label="Histórico da conta" className="flex flex-col divide-y divide-[#eae4ee]">
          {itens.slice(0, limite).map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-label text-label-md font-semibold text-light-on-surface">
                  {item.titulo}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {item.detalhe}
                </span>
              </span>
              <span className="shrink-0 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {dataHora(item.data)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
