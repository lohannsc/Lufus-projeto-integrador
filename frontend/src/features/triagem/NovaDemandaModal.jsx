import { useState } from 'react'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import Spinner from '@/components/ui/Spinner'
import Textarea from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/toast-context'
import {
  useCatalogo,
  useCriarDemanda,
  useDepartamentos,
  useEquipes,
  useReferencias,
} from '@/services/queries'
import { ErroOperacao, LinhaResumo } from './componentes'

/*
 * Análise e classificação de uma necessidade do Ticket, com criação e
 * encaminhamento da Demanda (RN §3.2 e §3.3). Não há protótipo próprio: o
 * formulário abre pelo botão "Nova demanda" dos Detalhes do Ticket.
 *
 * - Hierarquia: Categoria → Subcategoria → Tipo de Serviço → Serviço
 *   (o Serviço é opcional). Cada nível só lista itens do nível anterior.
 * - A Equipe de destino é a vinculada à Subcategoria e o Departamento é o da
 *   Categoria: a interface apenas os exibe; não há escolha manual de destino.
 * - Na camada de dados atual, criar a Demanda já a encaminha à fila da Equipe
 *   (POST /tickets/:id/demandas); não existe Demanda criada e não encaminhada.
 * - O SLA é calculado pela API a partir de Tipo de Serviço + Prioridade.
 */

const VAZIO = {
  titulo: '',
  descricao: '',
  id_categoria: '',
  id_subcategoria: '',
  id_tipo_servico: '',
  id_servico: '',
  id_prioridade: '',
}

export default function NovaDemandaModal({ ticket, open, onClose }) {
  const catalogo = useCatalogo()
  const referencias = useReferencias()
  const equipes = useEquipes()
  const departamentos = useDepartamentos()
  const consultas = [catalogo, referencias, equipes, departamentos]
  const erro = consultas.find((q) => q.isError)

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title="Nova demanda"
      description={`Classifique a necessidade identificada no ${ticket.codigo}. A demanda será encaminhada à equipe responsável pela subcategoria.`}
    >
      {erro ? (
        <ErroOperacao error={erro.error} />
      ) : consultas.some((q) => q.isPending) ? (
        <div className="flex justify-center p-6 text-light-primary">
          <Spinner size={24} label="Carregando o catálogo de classificação" />
        </div>
      ) : (
        <Formulario
          ticket={ticket}
          catalogo={catalogo.data}
          prioridades={referencias.data.prioridades}
          equipes={equipes.data}
          departamentos={departamentos.data}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

const opcoes = (lista, campo) =>
  lista.map((item) => ({ value: String(item[campo]), label: item.nome }))
const ativos = (lista) => lista.filter((item) => item.ativo !== false)

function Formulario({ ticket, catalogo, prioridades, equipes, departamentos, onClose }) {
  const toast = useToast()
  const criar = useCriarDemanda()
  const [dados, setDados] = useState(VAZIO)
  const [erros, setErros] = useState({})

  const num = (valor) => (valor === '' ? null : Number(valor))
  const categoria = catalogo.categorias.find((c) => c.id_categoria === num(dados.id_categoria))
  const subcategoria = catalogo.subcategorias.find(
    (s) => s.id_subcategoria === num(dados.id_subcategoria),
  )

  const categorias = ativos(catalogo.categorias)
  const subcategorias = ativos(catalogo.subcategorias).filter(
    (s) => s.id_categoria === num(dados.id_categoria),
  )
  const tipos = ativos(catalogo.tipos_servico).filter(
    (t) => t.id_subcategoria === num(dados.id_subcategoria),
  )
  const servicos = ativos(catalogo.servicos).filter(
    (s) => s.id_tipo_servico === num(dados.id_tipo_servico),
  )

  const equipe = subcategoria && equipes.find((e) => e.id_equipe === subcategoria.id_equipe)
  const departamento =
    categoria && departamentos.find((d) => d.id_departamento === categoria.id_departamento)

  /** Altera um nível e limpa os níveis abaixo dele. */
  function alterar(campo, valor) {
    const abaixo = {
      id_categoria: ['id_subcategoria', 'id_tipo_servico', 'id_servico'],
      id_subcategoria: ['id_tipo_servico', 'id_servico'],
      id_tipo_servico: ['id_servico'],
    }[campo]
    setDados((atual) => ({
      ...atual,
      [campo]: valor,
      ...Object.fromEntries((abaixo ?? []).map((c) => [c, ''])),
    }))
    setErros((atual) => ({ ...atual, [campo]: undefined }))
  }

  function validar() {
    const faltando = {
      titulo: !dados.titulo.trim() && 'Informe o título da demanda.',
      id_categoria: !dados.id_categoria && 'Selecione a categoria.',
      id_subcategoria: !dados.id_subcategoria && 'Selecione a subcategoria.',
      id_tipo_servico: !dados.id_tipo_servico && 'Selecione o tipo de serviço.',
      id_prioridade: !dados.id_prioridade && 'Selecione a prioridade.',
    }
    const encontrados = Object.fromEntries(Object.entries(faltando).filter(([, v]) => v))
    setErros(encontrados)
    return Object.keys(encontrados).length === 0
  }

  function enviar(event) {
    event.preventDefault()
    if (!validar()) return
    criar.mutate(
      {
        idTicket: ticket.id_ticket,
        titulo: dados.titulo.trim(),
        descricao: dados.descricao.trim() || null,
        id_subcategoria: num(dados.id_subcategoria),
        id_tipo_servico: num(dados.id_tipo_servico),
        id_servico: num(dados.id_servico),
        id_prioridade: num(dados.id_prioridade),
      },
      {
        onSuccess: (demanda) => {
          toast(`${demanda.codigo} criada e encaminhada para ${demanda.equipe.nome}.`)
          onClose()
        },
      },
    )
  }

  const selecao = (campo, label, lista, chave, { obrigatorio = true, placeholder } = {}) => (
    <Field label={label} required={obrigatorio} error={erros[campo]}>
      {({ id, describedBy, invalid }) => (
        <Select
          id={id}
          aria-describedby={describedBy}
          invalid={invalid}
          value={dados[campo]}
          onChange={(event) => alterar(campo, event.target.value)}
          disabled={!lista.length}
        >
          <option value="">{placeholder}</option>
          {opcoes(lista, chave).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  )

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-gutter-lg">
      <Field label="Título da demanda" required error={erros.titulo}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            aria-describedby={describedBy}
            invalid={invalid}
            value={dados.titulo}
            onChange={(event) => alterar('titulo', event.target.value)}
            placeholder="Ex.: Restabelecer acesso à VPN corporativa"
          />
        )}
      </Field>
      <Field label="Descrição">
        {({ id }) => (
          <Textarea
            id={id}
            value={dados.descricao}
            onChange={(event) => alterar('descricao', event.target.value)}
            placeholder="Detalhe a necessidade identificada no e-mail do solicitante."
          />
        )}
      </Field>

      <fieldset className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2">
        <legend className="mb-gutter-sm font-title text-title-md text-light-on-surface">
          Classificação
        </legend>
        {selecao('id_categoria', 'Categoria', categorias, 'id_categoria', {
          placeholder: 'Selecione a categoria',
        })}
        {selecao('id_subcategoria', 'Subcategoria', subcategorias, 'id_subcategoria', {
          placeholder: dados.id_categoria ? 'Selecione a subcategoria' : 'Escolha a categoria',
        })}
        {selecao('id_tipo_servico', 'Tipo de serviço', tipos, 'id_tipo_servico', {
          placeholder: dados.id_subcategoria ? 'Selecione o tipo' : 'Escolha a subcategoria',
        })}
        {selecao('id_servico', 'Serviço', servicos, 'id_servico', {
          obrigatorio: false,
          placeholder: dados.id_tipo_servico
            ? servicos.length
              ? 'Não especificado'
              : 'Nenhum serviço cadastrado'
            : 'Escolha o tipo de serviço',
        })}
        {selecao('id_prioridade', 'Prioridade', ativos(prioridades), 'id_prioridade', {
          placeholder: 'Selecione a prioridade',
        })}
      </fieldset>

      <section
        aria-label="Destino da demanda"
        className="rounded bg-light-surface-container-low px-4 py-1"
      >
        <dl className="divide-y divide-light-outline-variant">
          <LinhaResumo label="Departamento">{departamento?.nome ?? '—'}</LinhaResumo>
          <LinhaResumo label="Equipe de destino">{equipe?.nome ?? '—'}</LinhaResumo>
        </dl>
        <p className="pb-2.5 font-body text-body-sm text-light-on-surface-variant">
          A equipe é definida pela subcategoria. O SLA é calculado pelo tipo de serviço e pela
          prioridade.
        </p>
      </section>

      <ErroOperacao error={criar.error} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={criar.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="gradient" icon="send" loading={criar.isPending}>
          Criar e encaminhar
        </Button>
      </div>
    </form>
  )
}
