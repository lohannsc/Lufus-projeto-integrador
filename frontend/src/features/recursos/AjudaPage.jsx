import { useState } from 'react'
import Badge from '@/components/ui/Badge'
import Card, { CardHeader, IconBubble } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Tabs from '@/components/ui/Tabs'
import { useSession } from '@/app/session/session-context'
import { useOperacao } from '@/services/queries'
import { contatoInstitucional } from './canaisAtendimento'
import {
  ETAPAS_FLUXO,
  ORIENTACOES_POR_PERFIL,
  PERGUNTAS_FREQUENTES,
  perfilInicial,
} from './conteudoAjuda'

/**
 * Ajuda (PA-11.1; IS-10): central informativa e de autoatendimento para os
 * usuários internos, disponível a todo usuário autenticado. Reúne as
 * orientações por perfil (abre no perfil da sessão, com consulta aos
 * demais), o resumo do fluxo operacional, as perguntas frequentes e um único
 * contato: o e-mail institucional do suporte configurado na Operação.
 *
 * Não há formulário, chat, telefone nem abertura de Ticket por esta página:
 * Tickets nascem somente de e-mails recebidos.
 */
export default function AjudaPage() {
  return (
    <div className="flex flex-col gap-gutter-xl">
      <OrientacoesPorPerfil />
      <FluxoOperacional />
      <div className="grid grid-cols-1 items-start gap-gutter-xl xl:grid-cols-12">
        <PerguntasFrequentes />
        <ContatoSuporte />
      </div>
    </div>
  )
}

function OrientacoesPorPerfil() {
  const { user } = useSession()
  const doUsuario = perfilInicial(user)
  const [selecionado, setSelecionado] = useState(doUsuario)
  const perfil = ORIENTACOES_POR_PERFIL.find((p) => p.codigo === selecionado)

  return (
    <Card as="section" aria-label="Orientações por perfil" className="flex flex-col gap-gutter-lg">
      <CardHeader
        icon="badge"
        title="Orientações por perfil"
        subtitle="Recursos disponíveis para cada perfil. A página abre no seu perfil; consulte também os demais."
      />
      <Tabs
        label="Perfis"
        size="sm"
        items={ORIENTACOES_POR_PERFIL.map((p) => ({
          value: p.codigo,
          label: p.nome,
          icon: p.icone,
        }))}
        value={selecionado}
        onChange={setSelecionado}
      />
      <div
        role="region"
        aria-label={`Orientações: ${perfil.nome}`}
        className="flex flex-col gap-gutter-sm"
      >
        <span className="flex flex-wrap items-center gap-2">
          <h3 className="text-title-sm font-title text-light-on-surface">{perfil.nome}</h3>
          {perfil.codigo === doUsuario && <Badge tone="success">Seu perfil</Badge>}
        </span>
        <p className="font-body text-body-md text-light-on-surface-variant">{perfil.resumo}</p>
        <ul className="flex list-disc flex-col gap-1 pl-5 font-body text-body-md">
          {perfil.recursos.map((recurso) => (
            <li key={recurso}>{recurso}</li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

function FluxoOperacional() {
  return (
    <Card as="section" aria-label="Fluxo operacional" className="flex flex-col gap-gutter-lg">
      <CardHeader
        icon="account_tree"
        title="Fluxo operacional"
        subtitle={ETAPAS_FLUXO.map((e) => e.nome).join(' → ')}
      />
      <ol className="grid grid-cols-1 gap-gutter-md md:grid-cols-5">
        {ETAPAS_FLUXO.map((etapa, indice) => (
          <li
            key={etapa.nome}
            className="flex flex-col gap-1 rounded-md border border-light-outline-variant p-gutter-md"
          >
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Etapa {indice + 1}
            </span>
            <strong className="font-body text-body-md">{etapa.nome}</strong>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {etapa.descricao}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  )
}

function PerguntasFrequentes() {
  return (
    <Card
      as="section"
      aria-label="Perguntas frequentes"
      className="flex flex-col gap-gutter-md xl:col-span-8"
    >
      <CardHeader icon="quiz" title="Perguntas frequentes" />
      <div className="flex flex-col divide-y divide-light-outline-variant">
        {PERGUNTAS_FREQUENTES.map((item) => (
          <details key={item.id} className="group py-gutter-sm">
            <summary className="cursor-pointer font-body text-body-md font-semibold">
              {item.pergunta}
            </summary>
            <p className="pt-2 font-body text-body-md text-light-on-surface-variant">
              {item.resposta}
            </p>
          </details>
        ))}
      </div>
    </Card>
  )
}

function ContatoSuporte() {
  const operacao = useOperacao()
  const contato = operacao.data ? contatoInstitucional(operacao.data) : null
  return (
    <Card
      as="section"
      aria-label="Contato do suporte"
      className="flex flex-col gap-gutter-md xl:col-span-4"
    >
      <CardHeader
        icon="help_outline"
        title="Contato do suporte"
        subtitle="Canal único de referência quando as orientações não resolverem sua dúvida."
      />
      {operacao.isPending ? (
        <p className="font-body text-body-md text-light-on-surface-variant">
          Carregando o contato do suporte…
        </p>
      ) : contato ? (
        <p className="flex items-start gap-3">
          <IconBubble icon="mail" />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              E-mail institucional
            </span>
            <a
              href={contato.href}
              className="rounded-sm font-body text-body-md break-words text-light-primary hover:underline focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none"
            >
              {contato.valor}
            </a>
          </span>
        </p>
      ) : (
        <EmptyState
          icon="help_outline"
          title="Contato indisponível"
          description="O e-mail institucional do suporte não está configurado."
        />
      )}
    </Card>
  )
}
