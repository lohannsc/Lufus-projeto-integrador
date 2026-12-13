import { useState } from 'react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Checkbox from '@/components/ui/Checkbox'
import Icon from '@/components/ui/Icon'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import Spinner from '@/components/ui/Spinner'
import {
  useAdicionarServicoRealizado,
  useCatalogoServicos,
  useExcluirServicoRealizado,
  useMarcarServicoRealizado,
} from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { cn } from '@/lib/cn'

/*
 * Modais da coluna "Serviços realizados" (Fase 3; protótipos
 * lufus_helpdesk_adicionar_servi_o_realizado_modal e
 * lufus_helpdesk_detalhes_do_servi_o_realizado_modal).
 *
 * Reutilizam o MESMO mecanismo de registros independentes (Checklist): as
 * operações adicionar, marcar e excluir de services/queries, que a API aplica
 * somente ao registro do responsável atual (mocks/domain/checklist.js). Não há
 * segundo mecanismo nem cópia de itens entre registros.
 *
 * Limites do modelo de dados atual (registrados no relatório da Fase 3):
 * - não há campos de data/hora de início e conclusão informados pelo usuário:
 *   a inclusão e a marcação são datadas pela API no momento da operação;
 * - não há "Observação técnica" por serviço.
 */

const normalizar = (texto) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()

const TODOS = ''
const NOVO = 'novo'

/** Adicionar Serviço Realizado ao registro do responsável atual. */
export function AdicionarServicoModal({ demanda, itensDoRegistro, onClose }) {
  const catalogo = useCatalogoServicos()
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Adicionar Serviço Realizado"
      description={`Demanda ${demanda.codigo} — ${demanda.titulo}`}
    >
      {catalogo.isError ? (
        <ErroOperacao error={catalogo.error} />
      ) : catalogo.isPending ? (
        <div className="flex justify-center p-6 text-light-primary">
          <Spinner size={24} label="Carregando o Catálogo de serviços" />
        </div>
      ) : (
        <FormularioServico
          demanda={demanda}
          catalogo={catalogo.data}
          itensDoRegistro={itensDoRegistro}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

function FormularioServico({ demanda, catalogo, itensDoRegistro, onClose }) {
  const adicionar = useAdicionarServicoRealizado()
  const marcar = useMarcarServicoRealizado()
  const [termo, setTermo] = useState('')
  const [grupo, setGrupo] = useState(TODOS)
  const [selecionado, setSelecionado] = useState(null)
  const [realizado, setRealizado] = useState(false)
  const [erro, setErro] = useState(null)

  const texto = termo.trim()
  const noRegistro = new Set(itensDoRegistro.map((i) => i.id_servico_catalogo))
  const grupos = catalogo.grupos_servicos.filter((g) => g.ativo)
  // Grupos de serviços: filtro próprio, independente das Categorias da Demanda.
  const encontrados = catalogo.servicos
    .filter((s) => s.disponivel)
    .filter((s) => grupo === TODOS || String(s.grupo?.id_grupo_servico) === grupo)
    .filter((s) => !texto || normalizar(s.nome).includes(normalizar(texto)))
  const exato = catalogo.servicos.some((s) => normalizar(s.nome) === normalizar(texto))
  const cadastroRapido = texto && !exato

  function escolher(valor) {
    setSelecionado(valor)
    setErro(null)
  }

  function enviar(event) {
    event.preventDefault()
    if (selecionado == null) {
      setErro('Selecione um serviço do catálogo ou cadastre um novo.')
      return
    }
    const dados =
      selecionado === NOVO ? { novo_servico: texto } : { id_servico_catalogo: selecionado }
    adicionar.mutate(
      { id: demanda.id_demanda, ...dados },
      {
        onSuccess: (item) => {
          // "Marcar como realizado": a mesma operação de marcação do registro.
          if (realizado && item?.id_item_checklist != null) {
            marcar.mutate({ idItem: item.id_item_checklist, marcado: true }, { onSettled: onClose })
          } else {
            onClose()
          }
        },
      },
    )
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-gutter-lg">
      <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-[minmax(0,1fr)_200px]">
        <Input
          icon="search"
          aria-label="Buscar serviço"
          placeholder="Buscar serviço..."
          value={termo}
          onChange={(event) => {
            setTermo(event.target.value)
            if (selecionado === NOVO) setSelecionado(null)
          }}
        />
        <Select
          aria-label="Grupo de serviços"
          value={grupo}
          onChange={(event) => setGrupo(event.target.value)}
        >
          <option value={TODOS}>Grupo de serviços: Todos</option>
          {grupos.map((g) => (
            <option key={g.id_grupo_servico} value={String(g.id_grupo_servico)}>
              {g.nome}
            </option>
          ))}
        </Select>
      </div>

      <div
        role="radiogroup"
        aria-label="Serviços do catálogo"
        className="flex max-h-[240px] flex-col gap-1.5 overflow-y-auto pr-1"
      >
        {encontrados.map((s) => {
          const jaIncluido = noRegistro.has(s.id_servico_catalogo)
          const ativo = selecionado === s.id_servico_catalogo
          return (
            <button
              key={s.id_servico_catalogo}
              type="button"
              role="radio"
              aria-checked={ativo}
              disabled={jaIncluido}
              onClick={() => escolher(s.id_servico_catalogo)}
              className={cn(
                'flex w-full items-center justify-between gap-3 rounded-[10px] border px-3 py-2 text-left',
                'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
                'disabled:cursor-not-allowed disabled:opacity-60',
                ativo
                  ? 'border-light-primary bg-brand-blush'
                  : 'border-[#eae4ee] bg-light-surface-container-lowest hover:border-light-outline-variant',
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                    ativo
                      ? 'border-light-primary bg-light-primary text-light-on-primary'
                      : 'border-light-outline-variant',
                  )}
                >
                  {ativo && <Icon name="check" size={12} />}
                </span>
                <span className="truncate font-body text-body-sm text-light-on-surface">
                  {s.nome}
                </span>
              </span>
              <span className="shrink-0 font-label text-label-sm text-light-on-surface-variant">
                {jaIncluido ? 'No seu registro' : (s.grupo?.nome ?? 'Pendente de classificação')}
              </span>
            </button>
          )
        })}
        {!encontrados.length && !cadastroRapido && (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Nenhum serviço disponível neste grupo.
          </p>
        )}
      </div>

      {cadastroRapido && (
        <div className="flex flex-col gap-2 rounded-[10px] border border-dashed border-light-outline-variant bg-[#faf5fc] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {encontrados.length
                ? 'Não encontrou o serviço exato? Cadastre-o rapidamente.'
                : 'Nenhum serviço encontrado no catálogo ativo.'}
            </span>
            <Badge tone="warning">Pendente de classificação</Badge>
          </div>
          <button
            type="button"
            role="radio"
            aria-checked={selecionado === NOVO}
            onClick={() => escolher(NOVO)}
            className={cn(
              'flex items-center gap-2 rounded-[8px] px-2 py-1.5 text-left font-label text-label-md text-light-primary',
              'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
              selecionado === NOVO && 'bg-brand-blush',
            )}
          >
            <Icon name="add_circle" size={18} />
            Cadastrar novo serviço: {texto}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-gutter-sm border-t border-[#eae4ee] pt-gutter-md sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Data e hora de inclusão
          </span>
          <span className="font-body text-body-sm text-light-on-surface">
            Registrada automaticamente ao adicionar.
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Situação inicial
          </span>
          <Checkbox
            label="Marcar como realizado"
            checked={realizado}
            onChange={(event) => setRealizado(event.target.checked)}
          />
        </div>
      </div>

      {erro && (
        <p role="alert" className="font-body text-body-sm text-light-error">
          {erro}
        </p>
      )}
      <ErroOperacao error={adicionar.error ?? marcar.error} />
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#eae4ee] pt-gutter-md">
        <Button variant="secondary" onClick={onClose} disabled={adicionar.isPending}>
          Cancelar
        </Button>
        <Button type="submit" loading={adicionar.isPending || marcar.isPending}>
          Adicionar serviço
        </Button>
      </div>
    </form>
  )
}

const SITUACAO = {
  CONCLUIDO: 'Realizado',
  PENDENTE: 'Não realizado',
  ABANDONADO: 'Não realizado (registro finalizado)',
}

/**
 * Detalhes do Serviço Realizado. `proprio`: serviço do registro editável do
 * usuário (marcar/desmarcar e excluir); nos demais, somente consulta.
 * Os dados vêm da Demanda atual (atualizados após cada operação).
 */
export function DetalhesServicoModal({ demanda, item, registro, proprio, onExcluido, onClose }) {
  const marcar = useMarcarServicoRealizado()
  const excluir = useExcluirServicoRealizado()
  const atual =
    demanda.checklists
      .flatMap((r) => r.itens)
      .find((i) => i.id_item_checklist === item.id_item_checklist) ?? item
  const nome = atual.servico.nome

  function excluirServico() {
    excluir.mutate(atual.id_item_checklist, {
      onSuccess: () => {
        onExcluido(atual)
        onClose()
      },
    })
  }

  const linhas = [
    ['Responsável', registro.usuario.nome_completo],
    [
      'Registro',
      registro.atual
        ? 'Registro atual'
        : registro.data_finalizacao
          ? `Finalizado em ${dataHora(registro.data_finalizacao)}`
          : 'Somente leitura',
    ],
    ['Inclusão', atual.data_inclusao ? dataHora(atual.data_inclusao) : '—', true],
    ['Conclusão', atual.marcado && atual.data_marcacao ? dataHora(atual.data_marcacao) : '—', true],
  ]

  return (
    <Modal open onClose={onClose} size="lg" title={nome}>
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{atual.servico.grupo?.nome ?? 'Pendente de classificação'}</Badge>
          {!proprio && <Badge tone="outline">Somente leitura</Badge>}
          <Badge tone={atual.marcado ? 'success' : 'neutral'}>
            {SITUACAO[atual.estado] ?? (atual.marcado ? 'Realizado' : 'Não realizado')}
          </Badge>
        </div>
        <dl className="grid grid-cols-2 gap-y-3 border-y border-[#eae4ee] py-3 sm:grid-cols-4">
          {linhas.map(([rotulo, valor, mono]) => (
            <div key={rotulo} className="flex min-w-0 flex-col gap-0.5 pr-3">
              <dt className="font-label text-label-sm text-light-on-surface-variant">{rotulo}</dt>
              <dd
                className={cn(
                  'min-w-0 break-words text-light-on-surface',
                  mono ? 'font-mono text-mono-sm' : 'font-label text-body-sm font-medium',
                )}
              >
                {valor}
              </dd>
            </div>
          ))}
        </dl>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Demanda {demanda.codigo}. Cada responsável mantém o próprio registro; registros anteriores
          ficam disponíveis apenas para consulta.
        </p>
        <ErroOperacao error={marcar.error ?? excluir.error} />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eae4ee] pt-gutter-md">
          <div className="flex flex-wrap gap-2">
            {proprio && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={marcar.isPending}
                  onClick={() =>
                    marcar.mutate({ idItem: atual.id_item_checklist, marcado: !atual.marcado })
                  }
                >
                  {atual.marcado ? 'Desmarcar realizado' : 'Marcar como realizado'}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  aria-label={`Excluir ${nome}`}
                  loading={excluir.isPending}
                  onClick={excluirServico}
                >
                  Excluir
                </Button>
              </>
            )}
          </div>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </div>
    </Modal>
  )
}
