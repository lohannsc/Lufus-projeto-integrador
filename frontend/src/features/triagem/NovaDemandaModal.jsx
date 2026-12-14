import { useState } from 'react'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import Spinner from '@/components/ui/Spinner'
import Textarea from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/toast-context'
import { useSession } from '@/app/session/session-context'
import {
  useCatalogo,
  useConfiguracaoSla,
  useCriarDemanda,
  useDepartamentos,
  useEquipes,
  useReferencias,
  useTicket,
  useTickets,
} from '@/services/queries'
import { ErroOperacao, LinhaResumo } from './componentes'
import { podeCriarDemanda, ticketFinalizado } from './regras'

/*
 * Criar demanda (RN §3.2 e §3.3; Fase 3, protótipos
 * lufus_helpdesk_criar_demanda_modal e lufus_helpdesk_criar_nova_demanda_modal).
 *
 * Dois pontos de entrada, mesma operação (POST /tickets/:id/demandas):
 * - Detalhes do Ticket ("Criar demanda"): `ticket` informado, já vinculado.
 * - Filas ("Nova demanda"): sem `ticket`; o modal começa pela pré-seleção
 *   obrigatória "Ticket relacionado *" (somente Tickets ativos). Enquanto não
 *   houver Ticket, a classificação fica desabilitada; depois, uma faixa somente
 *   leitura mostra solicitante, e-mail, texto original e Demandas vinculadas.
 *
 * - Classificação encadeada em cinco níveis: Departamento → Categoria →
 *   Subcategoria → Tipo de Serviço → Serviço (o Serviço é opcional). Cada nível
 *   só lista itens do nível anterior e é limpo quando o anterior muda.
 * - Faixa somente leitura "Destino da demanda": Equipe vinculada (a da
 *   Subcategoria), Prioridade e SLA aplicado (prazo configurado para Tipo de
 *   Serviço + Prioridade). Nada é calculado na interface além da leitura dessas
 *   relações; a API refaz todas as verificações e calcula o vencimento.
 * - Não há prioridade padrão por classificação no modelo atual: a Prioridade
 *   continua sendo escolhida pela Triagem.
 */

const VAZIO = {
  titulo: '',
  descricao: '',
  id_departamento: '',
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
  const sla = useConfiguracaoSla()
  const consultas = [catalogo, referencias, equipes, departamentos]
  const erro = consultas.find((q) => q.isError)

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title="Criar demanda"
      description={
        ticket
          ? `Classifique a necessidade identificada no ${ticket.codigo}. A demanda pode ser encaminhada agora à equipe responsável pela subcategoria ou ficar aguardando encaminhamento.`
          : 'Selecione o ticket relacionado e classifique a necessidade. A demanda pode ser encaminhada agora à equipe responsável pela subcategoria ou ficar aguardando encaminhamento.'
      }
    >
      {erro ? (
        <ErroOperacao error={erro.error} />
      ) : consultas.some((q) => q.isPending) ? (
        <div className="flex justify-center p-6 text-light-primary">
          <Spinner size={24} label="Carregando o catálogo de classificação" />
        </div>
      ) : (
        <Formulario
          ticketFixo={ticket}
          catalogo={catalogo.data}
          prioridades={referencias.data.prioridades}
          equipes={equipes.data}
          departamentos={departamentos.data}
          prazos={sla.data?.prazos ?? null}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

const opcoes = (lista, campo) =>
  lista.map((item) => ({ value: String(item[campo]), label: item.nome }))
const ativos = (lista) => lista.filter((item) => item.ativo !== false)

function Formulario({
  ticketFixo,
  catalogo,
  prioridades,
  equipes,
  departamentos,
  prazos,
  onClose,
}) {
  const toast = useToast()
  const criar = useCriarDemanda()
  const [idTicket, setIdTicket] = useState(ticketFixo ? String(ticketFixo.id_ticket) : '')
  const [dados, setDados] = useState(VAZIO)
  const [erros, setErros] = useState({})

  const num = (valor) => (valor === '' ? null : Number(valor))
  const ticketSelecionado = idTicket !== ''
  const subcategoria = catalogo.subcategorias.find(
    (s) => s.id_subcategoria === num(dados.id_subcategoria),
  )
  const prioridade = prioridades.find((p) => p.id_prioridade === num(dados.id_prioridade))

  // Departamentos que possuem Categorias ativas no catálogo de classificação.
  const comCategorias = new Set(ativos(catalogo.categorias).map((c) => c.id_departamento))
  const listaDepartamentos = ativos(departamentos).filter((d) =>
    comCategorias.has(d.id_departamento),
  )
  const categorias = ativos(catalogo.categorias).filter(
    (c) => c.id_departamento === num(dados.id_departamento),
  )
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
  const prazo =
    prazos && dados.id_tipo_servico && dados.id_prioridade
      ? prazos.find(
          (p) =>
            p.id_tipo_servico === num(dados.id_tipo_servico) &&
            p.id_prioridade === num(dados.id_prioridade),
        )
      : null

  /** Altera um nível e limpa os níveis abaixo dele. */
  function alterar(campo, valor) {
    const abaixo = {
      id_departamento: ['id_categoria', 'id_subcategoria', 'id_tipo_servico', 'id_servico'],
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
      id_ticket: !ticketSelecionado && 'Selecione o ticket relacionado.',
      titulo: !dados.titulo.trim() && 'Informe o título da demanda.',
      id_departamento: !dados.id_departamento && 'Selecione o departamento.',
      id_categoria: !dados.id_categoria && 'Selecione a categoria.',
      id_subcategoria: !dados.id_subcategoria && 'Selecione a subcategoria.',
      id_tipo_servico: !dados.id_tipo_servico && 'Selecione o tipo de serviço.',
      id_prioridade: !dados.id_prioridade && 'Selecione a prioridade.',
    }
    const encontrados = Object.fromEntries(Object.entries(faltando).filter(([, v]) => v))
    setErros(encontrados)
    return Object.keys(encontrados).length === 0
  }

  // PA-3.3/PA-3.4: encaminhar agora (padrão) ou criar aguardando encaminhamento.
  const [encaminharAgora, setEncaminharAgora] = useState(true)

  function enviar(event, encaminhar = true) {
    event.preventDefault()
    if (!validar()) return
    setEncaminharAgora(encaminhar)
    criar.mutate(
      {
        idTicket: num(idTicket),
        encaminhar,
        titulo: dados.titulo.trim(),
        descricao: dados.descricao.trim() || null,
        id_subcategoria: num(dados.id_subcategoria),
        id_tipo_servico: num(dados.id_tipo_servico),
        id_servico: num(dados.id_servico),
        id_prioridade: num(dados.id_prioridade),
      },
      {
        onSuccess: (demanda) => {
          toast(
            encaminhar
              ? `${demanda.codigo} criada e encaminhada para ${demanda.equipe.nome}.`
              : `${demanda.codigo} criada, aguardando encaminhamento para ${demanda.equipe.nome}.`,
          )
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
          disabled={!ticketSelecionado || !lista.length}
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
      {ticketFixo ? (
        <section
          aria-label="Ticket vinculado"
          className="rounded bg-light-surface-container-low px-4 py-1"
        >
          <dl className="divide-y divide-light-outline-variant">
            <LinhaResumo label="Ticket vinculado" mono>
              {ticketFixo.codigo}
            </LinhaResumo>
            <LinhaResumo label="Assunto">{ticketFixo.assunto}</LinhaResumo>
          </dl>
        </section>
      ) : (
        <SelecaoTicket
          valor={idTicket}
          erro={erros.id_ticket}
          onChange={(valor) => {
            setIdTicket(valor)
            setErros((atual) => ({ ...atual, id_ticket: undefined }))
          }}
        />
      )}

      <fieldset
        disabled={!ticketSelecionado}
        className="flex flex-col gap-gutter-lg disabled:opacity-60"
      >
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
          {selecao('id_departamento', 'Departamento', listaDepartamentos, 'id_departamento', {
            placeholder: 'Selecione o departamento',
          })}
          {selecao('id_categoria', 'Categoria', categorias, 'id_categoria', {
            placeholder: dados.id_departamento ? 'Selecione a categoria' : 'Escolha o departamento',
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
      </fieldset>

      <section
        aria-label="Destino da demanda"
        className="rounded bg-light-surface-container-low px-4 py-1"
      >
        <dl className="divide-y divide-light-outline-variant">
          <LinhaResumo label="Equipe vinculada">{equipe?.nome ?? '—'}</LinhaResumo>
          <LinhaResumo label="Prioridade">{prioridade?.nome ?? '—'}</LinhaResumo>
          <LinhaResumo label="SLA aplicado">
            {prazo
              ? `${prazo.prazo_resolucao_horas}h úteis`
              : dados.id_tipo_servico && dados.id_prioridade && prazos
                ? 'Sem prazo configurado'
                : '—'}
          </LinhaResumo>
        </dl>
        <p className="pb-2.5 font-body text-body-sm text-light-on-surface-variant">
          A equipe é definida pela subcategoria. O SLA é calculado pelo tipo de serviço e pela
          prioridade, a partir da criação da demanda.
        </p>
      </section>

      <ErroOperacao error={criar.error} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={criar.isPending}>
          Cancelar
        </Button>
        <Button
          variant="secondary"
          onClick={(event) => enviar(event, false)}
          loading={criar.isPending && !encaminharAgora}
          disabled={criar.isPending}
        >
          Criar sem encaminhar
        </Button>
        <Button
          type="submit"
          variant="gradient"
          icon="send"
          loading={criar.isPending && encaminharAgora}
          disabled={criar.isPending}
        >
          Criar e encaminhar
        </Button>
      </div>
    </form>
  )
}

/** Pré-seleção obrigatória do Ticket ativo e faixa somente leitura com os dados dele. */
function SelecaoTicket({ valor, erro, onChange }) {
  const tickets = useTickets()
  const detalhe = useTicket(valor === '' ? null : Number(valor))
  const ativosLista = (tickets.data ?? []).filter((t) => !ticketFinalizado(t))
  const ticket = detalhe.data
  const original = ticket?.mensagens?.[0]?.conteudo ?? ticket?.descricao_inicial

  return (
    <div className="flex flex-col gap-gutter-md">
      <Field label="Ticket relacionado" required error={erro}>
        {({ id, describedBy, invalid }) => (
          <Select
            id={id}
            aria-describedby={describedBy}
            invalid={invalid}
            value={valor}
            onChange={(event) => onChange(event.target.value)}
            disabled={tickets.isPending}
          >
            <option value="">
              {tickets.isPending ? 'Carregando tickets...' : 'Selecione um ticket ativo'}
            </option>
            {ativosLista.map((t) => (
              <option key={t.id_ticket} value={String(t.id_ticket)}>
                {t.codigo} — {t.assunto}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <ErroOperacao error={tickets.error ?? detalhe.error} />
      {ticket && (
        <section
          aria-label="Dados do ticket relacionado"
          className="rounded bg-light-surface-container-low px-4 py-1"
        >
          <dl className="divide-y divide-light-outline-variant">
            <LinhaResumo label="Solicitante">{ticket.nome_solicitante}</LinhaResumo>
            <LinhaResumo label="E-mail" mono>
              {ticket.email_solicitante}
            </LinhaResumo>
            <LinhaResumo label="Demandas vinculadas">
              {ticket.demandas?.length
                ? ticket.demandas.map((d) => d.codigo).join(', ')
                : 'Nenhuma'}
            </LinhaResumo>
          </dl>
          {original && (
            <p className="line-clamp-4 pb-2.5 font-body text-body-sm whitespace-pre-line text-light-on-surface-variant">
              {original}
            </p>
          )}
        </section>
      )}
    </div>
  )
}

/**
 * Botão "Nova demanda" das filas: abre o modal sem Ticket, com a pré-seleção
 * obrigatória do Ticket relacionado. Visível somente para quem a API permite
 * criar Demandas (Atendente de Triagem e Gerente em contingência;
 * POST /tickets/:id/demandas).
 */
export function BotaoNovaDemanda({ className }) {
  const { user } = useSession()
  const [aberto, setAberto] = useState(false)
  if (!podeCriarDemanda(user)) return null
  return (
    <>
      <Button variant="gradient" icon="add" className={className} onClick={() => setAberto(true)}>
        Nova demanda
      </Button>
      {aberto && <NovaDemandaModal open onClose={() => setAberto(false)} />}
    </>
  )
}
