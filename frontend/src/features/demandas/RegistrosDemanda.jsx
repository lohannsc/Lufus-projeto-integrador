import { useState } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Tabs from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toast-context'
import { useSession } from '@/app/session/session-context'
import { useAssentamentoDemanda } from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { podeRegistrarAssentamento } from './regras'

/*
 * Assentamentos e histórico da Demanda: peças compartilhadas pelos Detalhes da
 * Demanda e pelo painel "Em atendimento" da Fila da equipe. Mesmo registro,
 * mesmas permissões e mesmas consultas; só a moldura muda em cada tela.
 */

/** Assentamentos imutáveis da Demanda (`recentesPrimeiro` inverte a ordem). */
export function ListaAssentamentos({ assentamentos, recentesPrimeiro = false }) {
  const lista = recentesPrimeiro ? [...assentamentos].reverse() : assentamentos
  if (!lista.length) {
    return (
      <p className="font-body text-body-sm text-light-on-surface-variant">
        Nenhum assentamento registrado na demanda.
      </p>
    )
  }
  return (
    <ul aria-label="Assentamentos registrados" className="flex flex-col gap-gutter-sm">
      {lista.map((a) => (
        <li
          key={a.id_assentamento}
          className="rounded border border-light-outline-variant bg-light-surface-container-low p-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-light-on-surface">
              {a.autor?.nome_completo}
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              {dataHora(a.data_criacao)}
            </span>
          </div>
          <p className="mt-1 font-body text-body-sm whitespace-pre-line text-light-on-surface">
            {a.conteudo}
          </p>
        </li>
      ))}
    </ul>
  )
}

/** Campo e ação de registro de assentamento (somente para quem pode registrar). */
export function FormAssentamento({ demanda }) {
  const { user } = useSession()
  const toast = useToast()
  const registrar = useAssentamentoDemanda()
  const [conteudo, setConteudo] = useState('')

  function enviar(event) {
    event.preventDefault()
    if (!conteudo.trim()) return
    registrar.mutate(
      { id: demanda.id_demanda, conteudo: conteudo.trim() },
      {
        onSuccess: () => {
          setConteudo('')
          toast('Assentamento registrado na demanda.')
        },
      },
    )
  }

  if (!podeRegistrarAssentamento(user, demanda)) return null
  return (
    <>
      <form onSubmit={enviar} className="flex flex-col gap-gutter-sm sm:flex-row">
        <Input
          value={conteudo}
          onChange={(event) => setConteudo(event.target.value)}
          placeholder="Registrar novo assentamento na demanda (não editável após envio)..."
          aria-label="Novo assentamento da demanda"
          size="sm"
        />
        <Button
          type="submit"
          loading={registrar.isPending}
          disabled={!conteudo.trim()}
          className="shrink-0"
        >
          Registrar
        </Button>
      </form>
      <ErroOperacao error={registrar.error} />
    </>
  )
}

/** Movimentações e atribuições da Demanda, em abas. */
export function AbasHistorico({ demanda, statusDemanda }) {
  const [aba, setAba] = useState('fluxo')
  const nomeStatus = (codigo) => statusDemanda.find((s) => s.codigo === codigo)?.nome ?? codigo

  return (
    <>
      <Tabs
        label="Histórico da demanda"
        size="md"
        value={aba}
        onChange={setAba}
        items={[
          { value: 'fluxo', label: 'Movimentações', count: demanda.historico.length },
          { value: 'atribuicoes', label: 'Atribuições', count: demanda.atribuicoes.length },
        ]}
      />
      {aba === 'fluxo' ? (
        <ol aria-label="Movimentações" className="flex flex-col gap-gutter-sm">
          {demanda.historico.map((h) => (
            <li
              key={h.id_historico_fluxo}
              className="rounded bg-light-surface-container-low px-3 py-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {h.autor?.nome_completo ?? 'Sistema'}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {dataHora(h.data_hora)}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface">{h.descricao}</p>
              {h.status_novo && (
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  Status: {h.status_anterior ? `${nomeStatus(h.status_anterior)} → ` : ''}
                  {nomeStatus(h.status_novo)}
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <ol aria-label="Atribuições" className="flex flex-col gap-gutter-sm">
          {demanda.atribuicoes.map((a) => (
            <li
              key={a.id_atribuicao_demanda}
              className="rounded bg-light-surface-container-low px-3 py-2.5"
            >
              <p className="font-label text-label-md text-light-on-surface">
                {a.usuario?.nome_completo ?? 'Fila da equipe'} · {a.equipe.nome}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {dataHora(a.data_atribuicao)} até {a.data_fim ? dataHora(a.data_fim) : 'o momento'}
              </p>
              {a.observacao && (
                <p className="font-body text-body-sm text-light-on-surface">{a.observacao}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </>
  )
}
