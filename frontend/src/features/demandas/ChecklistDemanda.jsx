import { useEffect, useId, useState } from 'react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import Checkbox from '@/components/ui/Checkbox'
import Icon from '@/components/ui/Icon'
import IconButton from '@/components/ui/IconButton'
import Input from '@/components/ui/Input'
import { useSession } from '@/app/session/session-context'
import {
  useAdicionarServicoRealizado,
  useBuscaServicosCatalogo,
  useExcluirServicoRealizado,
  useMarcarServicoRealizado,
  useRestaurarServicoRealizado,
} from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { cn } from '@/lib/cn'
import { podeRegistrarServico } from './regras'

/*
 * Checklist da Demanda — seção "Serviços realizados" (Documento Mestre §12.7).
 *
 * - Um registro por responsável; o registro atual aparece primeiro e os demais,
 *   do mais recente para o mais antigo, como Somente leitura.
 * - O responsável atual (Atendente Técnico ou Supervisor que assumiu) inclui,
 *   marca, desmarca e exclui serviços do próprio registro enquanto a Demanda
 *   está em atendimento. A Gestão e os demais perfis apenas visualizam.
 * - Busca "Buscar serviço..." no Catálogo de serviços, com sugestões; Enter ou
 *   perda de foco salvam o conteúdo. Sem correspondência: "Cadastrar novo
 *   serviço: [nome]". Salvamento automático, sem botão de confirmar.
 * - Marcação por marcador visual, sem texto de status. Exclusão lógica com
 *   "Desfazer" temporário.
 *
 * - O registro é finalizado quando a participação do responsável termina
 *   (modal Confirmar encaminhamento, EncaminhamentoModais.jsx; PA-4) e passa a
 *   aparecer como Somente leitura. Quem volta a atender cria um novo registro.
 *
 * Não implementado por depender de decisão pendente: a exibição de autoria da
 * marcação para Gestão/auditoria (Área de Auditoria pendente).
 */

const TEMPO_DESFAZER = 8000

const normalizar = (texto) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()

/**
 * `abertoInicial`: seção "Serviços realizados" já expandida (painel "Em
 * atendimento" do Atendimento em equipe). `padding` e `className` ajustam a
 * moldura do Card.
 */
export default function ChecklistDemanda({ demanda, abertoInicial = false, padding, className }) {
  const { user } = useSession()
  const [aberto, setAberto] = useState(abertoInicial)
  const idConteudo = useId()
  const editavel = podeRegistrarServico(user, demanda)
  const registros = demanda.checklists
  const meu = editavel
    ? registros.find((r) => r.atual && r.usuario.id_usuario === user.id)
    : undefined
  const outros = registros.filter((r) => r !== meu)

  return (
    <Card
      as="section"
      aria-label="Checklist"
      padding={padding}
      className={cn('flex flex-col gap-gutter-md', className)}
    >
      <CardHeader title="Checklist" subtitle="Registros de cada responsável pelo atendimento." />
      <div className="rounded border border-light-outline-variant">
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={idConteudo}
          onClick={() => setAberto((valor) => !valor)}
          className="flex w-full items-center justify-between gap-gutter-sm px-3.5 py-3 text-left font-title text-title-md text-light-on-surface hover:bg-light-surface-container-low focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none"
        >
          Serviços realizados
          <Icon name={aberto ? 'expand_less' : 'expand_more'} />
        </button>
        {aberto && (
          <div
            id={idConteudo}
            className="flex flex-col gap-gutter-lg border-t border-light-outline-variant p-3.5"
          >
            {editavel && <RegistroEditavel demanda={demanda} registro={meu} />}
            {outros.map((registro) => (
              <RegistroLeitura key={registro.id_checklist} registro={registro} />
            ))}
            {!editavel && !outros.length && (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Nenhum serviço realizado registrado.
              </p>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}

function CabecalhoRegistro({ registro, nome, atual }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="font-label text-label-lg text-light-on-surface">
        {nome ?? registro.usuario.nome_completo}
        {registro && (
          <span className="ml-2 font-mono text-mono-sm text-light-on-surface-variant">
            desde {dataHora(registro.data_criacao)}
          </span>
        )}
      </p>
      {atual ? (
        <Badge tone="info">Registro atual</Badge>
      ) : (
        <Badge tone="outline">Somente leitura</Badge>
      )}
    </div>
  )
}

/** Registro de outro responsável ou anterior: somente leitura. */
function RegistroLeitura({ registro }) {
  return (
    <div
      role="group"
      aria-label={`Registro de ${registro.usuario.nome_completo}`}
      className="flex flex-col gap-gutter-sm"
    >
      <CabecalhoRegistro registro={registro} atual={registro.atual} />
      <ul className="flex flex-col gap-1.5">
        {registro.itens.map((item) => (
          <li
            key={item.id_item_checklist}
            className={cn(
              'flex items-center gap-2 font-body text-body-sm',
              item.marcado ? 'text-light-on-surface' : 'text-light-on-surface-variant opacity-60',
            )}
          >
            <Icon
              name={item.marcado ? 'check_box' : 'check_box_outline_blank'}
              size={18}
              className={item.marcado ? 'text-light-primary' : undefined}
              label={item.marcado ? 'Realizado' : 'Não realizado'}
            />
            {item.servico.nome}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Registro do responsável atual: inclusão, marcação e exclusão. */
function RegistroEditavel({ demanda, registro }) {
  const { user } = useSession()
  const marcar = useMarcarServicoRealizado()
  const excluir = useExcluirServicoRealizado()
  const restaurar = useRestaurarServicoRealizado()
  const [excluido, setExcluido] = useState(null)
  const itens = registro?.itens ?? []

  useEffect(() => {
    if (!excluido) return undefined
    const timer = setTimeout(() => setExcluido(null), TEMPO_DESFAZER)
    return () => clearTimeout(timer)
  }, [excluido])

  function excluirItem(item) {
    excluir.mutate(item.id_item_checklist, {
      onSuccess: () => setExcluido({ id: item.id_item_checklist, nome: item.servico.nome }),
    })
  }

  function desfazer() {
    restaurar.mutate(excluido.id, { onSuccess: () => setExcluido(null) })
  }

  const erro = marcar.error ?? excluir.error ?? restaurar.error

  return (
    <div role="group" aria-label="Meu registro" className="flex flex-col gap-gutter-sm">
      <CabecalhoRegistro registro={registro} nome={user.name ?? 'Meu registro'} atual />
      {itens.length > 0 && (
        <ul className="flex flex-col gap-1">
          {itens.map((item) => (
            <li key={item.id_item_checklist} className="flex items-center justify-between gap-2">
              <Checkbox
                label={item.servico.nome}
                checked={item.marcado}
                onChange={(event) =>
                  marcar.mutate({ idItem: item.id_item_checklist, marcado: event.target.checked })
                }
              />
              <IconButton
                icon="delete"
                label={`Excluir ${item.servico.nome}`}
                onClick={() => excluirItem(item)}
              />
            </li>
          ))}
        </ul>
      )}
      <BuscaServico demanda={demanda} itens={itens} />
      {excluido && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded bg-light-surface-container-low px-3 py-2 font-body text-body-sm text-light-on-surface"
        >
          <span>Serviço excluído: {excluido.nome}</span>
          <Button variant="secondary" size="sm" onClick={desfazer} loading={restaurar.isPending}>
            Desfazer
          </Button>
        </div>
      )}
      <ErroOperacao error={erro} />
    </div>
  )
}

/**
 * Busca no Catálogo de serviços. Enter adiciona a sugestão destacada ou, sem
 * destaque, o texto digitado; a perda de foco salva o texto não vazio.
 */
function BuscaServico({ demanda, itens }) {
  const adicionar = useAdicionarServicoRealizado()
  const [termo, setTermo] = useState('')
  const [ativo, setAtivo] = useState(-1)
  const idLista = useId()
  const texto = termo.trim()
  const busca = useBuscaServicosCatalogo(texto)

  const noRegistro = new Set(itens.map((i) => i.id_servico_catalogo))
  const encontrados = texto ? (busca.data ?? []) : []
  const exato = encontrados.find((s) => normalizar(s.nome) === normalizar(texto))
  const opcoes = [
    ...encontrados
      .filter((s) => !noRegistro.has(s.id_servico_catalogo))
      .map((s) => ({
        chave: `s${s.id_servico_catalogo}`,
        label: s.nome,
        dados: { id_servico_catalogo: s.id_servico_catalogo },
      })),
    ...(texto && !exato
      ? [
          {
            chave: 'novo',
            label: `Cadastrar novo serviço: ${texto}`,
            dados: { novo_servico: texto },
          },
        ]
      : []),
  ]

  function salvar(dados) {
    adicionar.mutate({ id: demanda.id_demanda, ...dados })
    setTermo('')
    setAtivo(-1)
  }

  function salvarTexto() {
    if (!texto) return
    salvar(exato ? { id_servico_catalogo: exato.id_servico_catalogo } : { novo_servico: texto })
  }

  function teclado(event) {
    if (event.key === 'ArrowDown' && opcoes.length) {
      event.preventDefault()
      setAtivo((i) => (i + 1) % opcoes.length)
    } else if (event.key === 'ArrowUp' && opcoes.length) {
      event.preventDefault()
      setAtivo((i) => (i <= 0 ? opcoes.length - 1 : i - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (ativo >= 0 && opcoes[ativo]) salvar(opcoes[ativo].dados)
      else salvarTexto()
    } else if (event.key === 'Escape') {
      setTermo('')
      setAtivo(-1)
    }
  }

  const expandido = opcoes.length > 0
  return (
    <div className="relative flex flex-col gap-1">
      <Input
        size="sm"
        icon="search"
        role="combobox"
        aria-label="Buscar serviço"
        aria-autocomplete="list"
        aria-expanded={expandido}
        aria-controls={idLista}
        aria-activedescendant={ativo >= 0 ? `${idLista}-${ativo}` : undefined}
        placeholder="Buscar serviço..."
        value={termo}
        onChange={(event) => {
          setTermo(event.target.value)
          setAtivo(-1)
        }}
        onKeyDown={teclado}
        onBlur={salvarTexto}
      />
      {expandido && (
        <ul
          id={idLista}
          role="listbox"
          aria-label="Sugestões de serviços"
          className="divide-y divide-light-outline-variant rounded border border-light-outline-variant bg-light-surface-container-lowest shadow-sm"
        >
          {opcoes.map((opcao, i) => (
            <li
              key={opcao.chave}
              id={`${idLista}-${i}`}
              role="option"
              aria-selected={i === ativo}
              // Evita a perda de foco do campo antes da escolha.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => salvar(opcao.dados)}
              className={cn(
                'cursor-pointer px-3 py-2 font-body text-body-sm text-light-on-surface',
                i === ativo ? 'bg-brand-blush' : 'hover:bg-light-surface-container-low',
                opcao.chave === 'novo' && 'text-light-primary',
              )}
            >
              {opcao.label}
            </li>
          ))}
        </ul>
      )}
      <ErroOperacao error={adicionar.error} />
    </div>
  )
}
