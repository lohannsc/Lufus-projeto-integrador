import { useEffect, useState } from 'react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Checkbox from '@/components/ui/Checkbox'
import Icon from '@/components/ui/Icon'
import { ColunaRegistros, ColunaVazia } from '@/components/layout/AreaTrabalho'
import { useSession } from '@/app/session/session-context'
import { useMarcarServicoRealizado, useRestaurarServicoRealizado } from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'
import { cn } from '@/lib/cn'
import { bloqueioDeServicos, podeRegistrarServico } from './regras'
import { AdicionarServicoModal, DetalhesServicoModal } from './ServicoRealizadoModais'

/*
 * Checklist da Demanda — coluna "Serviços realizados" (Documento Mestre §12.7;
 * Fase 3, protótipo detalhes_da_demanda_proposta_v2_2).
 *
 * ARQUITETURA PRESERVADA (mocks/domain/checklist.js, inalterado):
 * - Um registro por responsável; o registro atual aparece primeiro e os demais,
 *   do mais recente para o mais antigo, como Somente leitura (ordem da API).
 * - Só o responsável atual (Atendente Técnico ou Supervisor que assumiu) inclui,
 *   marca, desmarca e exclui serviços do PRÓPRIO registro enquanto a Demanda
 *   está em atendimento. A Gestão e os demais perfis apenas visualizam.
 * - O registro é finalizado quando a participação do responsável termina
 *   (modal Confirmar encaminhamento, EncaminhamentoModais.jsx; PA-4) e passa a
 *   Somente leitura. Quem volta a atender cria um novo registro.
 * - Exclusão lógica com "Desfazer" temporário.
 *
 * APRESENTAÇÃO (Fase 3): coluna integrada sem caixa externa, botão tracejado
 * "Adicionar serviço" no topo (modal Adicionar Serviço Realizado), lista
 * rolável com os serviços de cada registro do mais recente para o mais antigo,
 * título em uma linha e o modal Detalhes do Serviço Realizado ao clicar no
 * serviço. Barra "Progresso do atendimento" (serviços realizados / total).
 *
 * Não implementado por depender de decisão pendente: a exibição de autoria da
 * marcação no próprio Checklist. A marcação e seu autor já ficam registrados
 * na Auditoria Geral (módulo Serviços Realizados, IS-13).
 */

const TEMPO_DESFAZER = 8000

/** Serviços do registro, do incluído mais recentemente para o mais antigo (só exibição). */
const recentesPrimeiro = (itens) =>
  [...itens].sort((a, b) => (b.data_inclusao ?? '').localeCompare(a.data_inclusao ?? ''))

/**
 * `className` ajusta a moldura da coluna (ex.: sem divisória no painel "Em
 * atendimento" da Fila da equipe).
 */
export default function ChecklistDemanda({ demanda, className }) {
  const { user } = useSession()
  const editavel = podeRegistrarServico(user, demanda)
  const bloqueio = bloqueioDeServicos(user, demanda)
  const registros = demanda.checklists
  const meu = editavel
    ? registros.find((r) => r.atual && r.usuario.id_usuario === user.id)
    : undefined
  const outros = registros.filter((r) => r !== meu)

  const [adicionando, setAdicionando] = useState(false)
  // Serviço aberto no modal de detalhes: { item, registro, proprio }.
  const [detalhe, setDetalhe] = useState(null)
  const [excluido, setExcluido] = useState(null)

  const todos = registros.flatMap((r) => r.itens)
  const realizados = todos.filter((i) => i.marcado).length
  const progresso = todos.length ? Math.round((realizados / todos.length) * 100) : 0

  return (
    <ColunaRegistros
      rotulo="Serviços realizados"
      titulo="Serviços realizados"
      contagem={`${realizados} / ${todos.length}`}
      className={className}
      adicionar={
        editavel && {
          rotulo: 'Adicionar serviço',
          rotuloAcessivel: 'Adicionar serviço realizado',
          onClick: () => setAdicionando(true),
        }
      }
      progresso={{
        rotulo: 'Progresso do atendimento',
        valor: progresso,
      }}
    >
      {bloqueio && (
        <p
          role="note"
          className="flex items-start gap-2 rounded-sm bg-light-surface-container-low px-3 py-2 font-body text-body-sm text-light-on-surface-variant"
        >
          <Icon name="lock" size={16} className="mt-0.5 shrink-0" />
          {bloqueio}
        </p>
      )}
      {editavel && (
        <RegistroEditavel
          registro={meu}
          nome={user.name ?? 'Meu registro'}
          excluido={excluido}
          onExcluidoChange={setExcluido}
          onAbrir={(item) => setDetalhe({ item, registro: meu, proprio: true })}
        />
      )}
      {outros.map((registro) => (
        <RegistroLeitura
          key={registro.id_checklist}
          registro={registro}
          onAbrir={(item) => setDetalhe({ item, registro, proprio: false })}
        />
      ))}
      {!editavel && !outros.length && (
        <ColunaVazia>Nenhum serviço realizado registrado.</ColunaVazia>
      )}

      {adicionando && (
        <AdicionarServicoModal
          demanda={demanda}
          itensDoRegistro={meu?.itens ?? []}
          onClose={() => setAdicionando(false)}
        />
      )}
      {detalhe && (
        <DetalhesServicoModal
          demanda={demanda}
          item={detalhe.item}
          registro={detalhe.registro}
          proprio={detalhe.proprio}
          onExcluido={(item) =>
            setExcluido({ id: item.id_item_checklist, nome: item.servico.nome })
          }
          onClose={() => setDetalhe(null)}
        />
      )}
    </ColunaRegistros>
  )
}

function CabecalhoRegistro({ nome, atual }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
      <span className="truncate font-label text-label-sm text-light-on-surface-variant">
        {nome}
      </span>
      {atual ? (
        <Badge tone="info">Registro atual</Badge>
      ) : (
        <Badge tone="outline">Somente leitura</Badge>
      )}
    </div>
  )
}

/** Linha do serviço: título em uma única linha e responsável abaixo. */
function LinhaServico({ item, autor, somenteLeitura, marcador, onAbrir }) {
  return (
    <li
      className={cn(
        'flex items-center gap-[10px] rounded-full border border-[#eae4ee] px-3 py-1.5',
        somenteLeitura ? 'bg-light-surface-container-low/70' : 'bg-light-surface-container-lowest',
      )}
    >
      {marcador}
      <button
        type="button"
        onClick={onAbrir}
        aria-label={`Detalhes de ${item.servico.nome}`}
        className="flex min-w-0 flex-1 flex-col text-left focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none"
      >
        <span
          title={item.servico.nome}
          className="truncate font-body text-body-sm font-medium text-light-on-surface"
        >
          {item.servico.nome}
        </span>
        <span className="truncate font-label text-badge text-light-on-surface-variant">
          {autor}
          {somenteLeitura && ' · Somente leitura'}
        </span>
      </button>
    </li>
  )
}

/** Marcador visual (sem texto de status) dos registros somente leitura. */
function MarcadorLeitura({ marcado }) {
  return (
    <span
      className={cn(
        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
        marcado
          ? 'bg-light-primary text-light-on-primary'
          : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant',
      )}
    >
      <Icon
        name={marcado ? 'check' : 'remove'}
        size={14}
        label={marcado ? 'Realizado' : 'Não realizado'}
      />
    </span>
  )
}

/** Registro de outro responsável ou anterior: somente leitura. */
function RegistroLeitura({ registro, onAbrir }) {
  return (
    <div
      role="group"
      aria-label={`Registro de ${registro.usuario.nome_completo}`}
      className="flex flex-col gap-1.5"
    >
      <CabecalhoRegistro nome={registro.usuario.nome_completo} atual={registro.atual} />
      <ul className="flex flex-col gap-1.5">
        {recentesPrimeiro(registro.itens).map((item) => (
          <LinhaServico
            key={item.id_item_checklist}
            item={item}
            autor={registro.usuario.nome_completo}
            somenteLeitura={!registro.atual}
            marcador={<MarcadorLeitura marcado={item.marcado} />}
            onAbrir={() => onAbrir(item)}
          />
        ))}
      </ul>
    </div>
  )
}

/** Registro do responsável atual: marcação na lista; inclusão e exclusão pelos modais. */
function RegistroEditavel({ registro, nome, excluido, onExcluidoChange, onAbrir }) {
  const marcar = useMarcarServicoRealizado()
  const restaurar = useRestaurarServicoRealizado()
  const itens = registro?.itens ?? []

  useEffect(() => {
    if (!excluido) return undefined
    const timer = setTimeout(() => onExcluidoChange(null), TEMPO_DESFAZER)
    return () => clearTimeout(timer)
  }, [excluido, onExcluidoChange])

  function desfazer() {
    restaurar.mutate(excluido.id, { onSuccess: () => onExcluidoChange(null) })
  }

  const erro = marcar.error ?? restaurar.error

  return (
    <div role="group" aria-label="Meu registro" className="flex flex-col gap-1.5">
      <CabecalhoRegistro nome={nome} atual />
      {itens.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {recentesPrimeiro(itens).map((item) => (
            <LinhaServico
              key={item.id_item_checklist}
              item={item}
              autor={nome}
              marcador={
                <Checkbox
                  shape="round"
                  aria-label={item.servico.nome}
                  checked={item.marcado}
                  onChange={(event) =>
                    marcar.mutate({
                      idItem: item.id_item_checklist,
                      marcado: event.target.checked,
                    })
                  }
                  className="shrink-0"
                />
              }
              onAbrir={() => onAbrir(item)}
            />
          ))}
        </ul>
      ) : (
        <p className="px-1 font-body text-body-sm text-light-on-surface-variant">
          Nenhum serviço no seu registro.
        </p>
      )}
      {excluido && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded bg-light-surface-container-low px-3 py-2 font-body text-body-sm text-light-on-surface"
        >
          <span className="min-w-0 truncate">Serviço excluído: {excluido.nome}</span>
          <Button variant="secondary" size="sm" onClick={desfazer} loading={restaurar.isPending}>
            Desfazer
          </Button>
        </div>
      )}
      <ErroOperacao error={erro} />
    </div>
  )
}
