import { useState } from 'react'
import {
  CampoAtendimento,
  ListaHistorico,
  RegistroHistorico,
} from '@/components/layout/AreaTrabalho'
import Tabs from '@/components/ui/Tabs'
import { rotuloStatusDemandaPorCodigo } from '@/components/ui/statusApresentacao'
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

/** Assentamentos imutáveis da Demanda, em balões (`recentesPrimeiro` inverte a ordem). */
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
    <ListaHistorico rotulo="Assentamentos registrados">
      {lista.map((a) => (
        <RegistroHistorico
          key={a.id_assentamento}
          autor={a.autor?.nome_completo}
          data={dataHora(a.data_criacao)}
        >
          {a.conteudo}
        </RegistroHistorico>
      ))}
    </ListaHistorico>
  )
}

/**
 * Campo "Registre seu atendimento" e botão Enviar (somente para quem pode
 * registrar). Mesma operação, validação e autoria do assentamento da Demanda.
 */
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
      <CampoAtendimento
        rotulo="Novo assentamento da demanda"
        value={conteudo}
        onChange={(event) => setConteudo(event.target.value)}
        onSubmit={enviar}
        pending={registrar.isPending}
      />
      <ErroOperacao error={registrar.error} />
    </>
  )
}

/** Movimentações e atribuições da Demanda, em abas. */
export function AbasHistorico({ demanda, statusDemanda }) {
  const [aba, setAba] = useState('fluxo')
  // Só apresentação: o registro guarda o código interno, sem alteração; aqui ele
  // é exibido com o rótulo oficial (ex.: pendente-em-atendimento → "Para retomada").
  const nomeStatus = (codigo) =>
    rotuloStatusDemandaPorCodigo(
      codigo,
      statusDemanda.find((s) => s.codigo === codigo)?.nome ?? codigo,
    )

  return (
    <>
      <Tabs
        label="Histórico da demanda"
        size="md"
        value={aba}
        onChange={setAba}
        items={[
          {
            value: 'fluxo',
            label: 'Movimentações',
            icon: 'swap_horiz',
            count: demanda.historico.length,
          },
          {
            value: 'atribuicoes',
            label: 'Atribuições',
            icon: 'assignment_ind',
            count: demanda.atribuicoes.length,
          },
        ]}
      />
      {aba === 'fluxo' ? (
        <ListaHistorico rotulo="Movimentações">
          {demanda.historico.map((h) => (
            <RegistroHistorico
              key={h.id_historico_fluxo}
              tipo="sistema"
              data={dataHora(h.data_hora)}
              meta={h.autor ? `Por ${h.autor.nome_completo}` : null}
            >
              <span className="block">{h.descricao}</span>
              {h.status_novo && (
                <span className="block font-label text-label-sm">
                  Status: {h.status_anterior ? `${nomeStatus(h.status_anterior)} → ` : ''}
                  {nomeStatus(h.status_novo)}
                </span>
              )}
            </RegistroHistorico>
          ))}
        </ListaHistorico>
      ) : (
        <ListaHistorico rotulo="Atribuições">
          {demanda.atribuicoes.map((a) => (
            <RegistroHistorico
              key={a.id_atribuicao_demanda}
              tipo="sistema"
              icone="assignment_ind"
              data={`${dataHora(a.data_atribuicao)} até ${a.data_fim ? dataHora(a.data_fim) : 'o momento'}`}
            >
              <span className="block text-light-on-surface">
                {a.usuario?.nome_completo ?? 'Fila da equipe'} · {a.equipe.nome}
              </span>
              {a.observacao && <span className="block">{a.observacao}</span>}
            </RegistroHistorico>
          ))}
        </ListaHistorico>
      )}
    </>
  )
}
