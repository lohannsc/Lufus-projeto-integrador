import { useState } from 'react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useToast } from '@/components/ui/toast-context'
import { useSession } from '@/app/session/session-context'
import { useAtualizarLimite, useDepartamentos, useLimites } from '@/services/queries'
import { plural } from '@/features/visao-geral/indicadores'
import { AguardarConsultas, ErroOperacao } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { Nota, PaginaGerenciamento, Restrito } from './componentes'
import { ehGerente, escopoDaGestao } from './regras'

/*
 * Gerenciamento — Limite de Demandas Simultâneas (gerenciamento_limite_de_demandas; RN §7).
 *
 * Limite por Equipe (GET /configuracoes/limites), com a ocupação atual dos
 * Atendentes Técnicos vinculados e o histórico de alterações. O Gerente altera
 * o limite (PUT /configuracoes/limites/:idEquipe); a API valida o valor e
 * registra o histórico. As Equipes da Central não têm limite e o Supervisor
 * não está sujeito a ele. Ao reduzir o limite, quem estiver acima mantém as
 * Demandas atuais e só deixa de assumir novas até ficar abaixo do valor.
 */

const noLimite = (equipe) =>
  equipe.atendentes.filter((a) => a.demandas_ativas >= equipe.limite_demandas_simultaneas)

export default function LimiteDemandasPage() {
  const { user } = useSession()
  const limites = useLimites()
  const departamentos = useDepartamentos()
  return (
    <PaginaGerenciamento>
      <AguardarConsultas
        queries={[limites, departamentos]}
        titulo="Não foi possível carregar os limites"
        carregando="Carregando os limites de demandas"
      >
        {() => {
          const noEscopo = ({ id_equipe: id }) =>
            escopoDaGestao(user, limites.data.equipes).equipe(id)
          const equipes = limites.data.equipes.filter(noEscopo)
          return equipes.length ? (
            <Limites
              limites={{ equipes, historico: limites.data.historico.filter(noEscopo) }}
              departamentos={departamentos.data}
            />
          ) : (
            <Restrito
              titulo="Nenhuma equipe no seu escopo"
              descricao="Os limites aparecem aqui quando você supervisionar uma equipe técnica."
            />
          )
        }}
      </AguardarConsultas>
    </PaginaGerenciamento>
  )
}

function Limites({ limites, departamentos }) {
  const { user } = useSession()
  const [idEquipe, setIdEquipe] = useState(limites.equipes[0]?.id_equipe)
  const equipe = limites.equipes.find((e) => e.id_equipe === idEquipe) ?? limites.equipes[0]
  const departamento = (id) => departamentos.find((d) => d.id_departamento === id)?.nome

  return (
    <div className="grid grid-cols-1 items-start gap-section xl:grid-cols-12">
      <div className="flex flex-col gap-section xl:col-span-8">
        <Card
          as="section"
          aria-label="Limite ativo por atendente técnico"
          className="flex flex-col gap-gutter-lg"
        >
          <CardHeader
            icon="tune"
            title="Limite ativo por atendente técnico"
            subtitle="Aplicável ao assumir novas demandas na fila da equipe."
            action={
              <Badge tone="primary">{plural(equipe.limite_demandas_simultaneas, 'demanda')}</Badge>
            }
          />
          <div className="w-full sm:w-[28rem]">
            <Field label="Equipe">
              {({ id }) => (
                <Select
                  id={id}
                  value={String(equipe.id_equipe)}
                  onChange={(event) => setIdEquipe(Number(event.target.value))}
                  options={limites.equipes.map((e) => ({
                    value: String(e.id_equipe),
                    label: `${e.nome} · ${departamento(e.id_departamento)}`,
                  }))}
                />
              )}
            </Field>
          </div>
          {ehGerente(user) ? (
            <FormLimite key={equipe.id_equipe} equipe={equipe} />
          ) : (
            <p className="font-body text-body-md text-light-on-surface">
              Máximo de demandas simultâneas: <strong>{equipe.limite_demandas_simultaneas}</strong>
              <span className="block text-body-sm text-light-on-surface-variant">
                A configuração do limite é de responsabilidade do Gerente.
              </span>
            </p>
          )}
          <Nota titulo="Regra de negócio:">
            Supervisores podem assumir demandas e não estão sujeitos a este limite simultâneo. Ao
            reduzir o limite, quem estiver acima dele mantém as demandas atuais e só volta a assumir
            novas quando ficar abaixo do novo valor.
          </Nota>
        </Card>

        <Card as="section" aria-label="Limites por equipe" padding="none" className="flex flex-col">
          <div className="p-gutter-xl">
            <CardHeader icon="groups" title="Limites por equipe" />
          </div>
          <Table>
            <THead>
              <tr>
                <TH>Equipe</TH>
                <TH>Departamento</TH>
                <TH>Limite</TH>
                <TH>Técnicos</TH>
                <TH>No limite</TH>
              </tr>
            </THead>
            <TBody>
              {limites.equipes.map((e) => (
                <TR key={e.id_equipe} selected={e.id_equipe === equipe.id_equipe}>
                  <TD className="text-body-md">{e.nome}</TD>
                  <TD>{departamento(e.id_departamento)}</TD>
                  <TD variant="numero">{e.limite_demandas_simultaneas}</TD>
                  <TD variant="numero">{e.atendentes.length}</TD>
                  <TD
                    variant="numero"
                    className={noLimite(e).length ? 'text-light-warning' : undefined}
                  >
                    {noLimite(e).length}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      </div>

      <aside className="flex flex-col gap-section xl:col-span-4">
        <Ocupacao equipe={equipe} />
        <Historico historico={limites.historico} equipes={limites.equipes} />
      </aside>
    </div>
  )
}

function FormLimite({ equipe }) {
  const toast = useToast()
  const atualizar = useAtualizarLimite()
  const [valor, setValor] = useState(String(equipe.limite_demandas_simultaneas))

  function salvar(event) {
    event.preventDefault()
    atualizar.mutate(
      { idEquipe: equipe.id_equipe, limite: valor },
      {
        onSuccess: () =>
          toast(
            `Limite da equipe ${equipe.nome} atualizado para ${plural(Number(valor), 'demanda')}.`,
          ),
      },
    )
  }

  return (
    <form
      noValidate
      onSubmit={salvar}
      aria-label="Alterar limite"
      className="flex flex-col gap-gutter-lg"
    >
      <div className="w-full sm:w-80">
        <Field label="Máximo de demandas simultâneas">
          {({ id }) => (
            <Input
              id={id}
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={valor}
              onChange={(event) => setValor(event.target.value)}
            />
          )}
        </Field>
      </div>
      <ErroOperacao error={atualizar.error} />
      <div className="flex justify-end border-t border-light-outline-variant pt-gutter-md">
        <Button type="submit" icon="save" loading={atualizar.isPending}>
          Salvar limite
        </Button>
      </div>
    </form>
  )
}

function Ocupacao({ equipe }) {
  const limite = equipe.limite_demandas_simultaneas
  const cheios = noLimite(equipe)
  return (
    <Card
      as="section"
      aria-label="Ocupação atual dos técnicos"
      className="flex flex-col gap-gutter-md"
    >
      <CardHeader icon="groups" title="Ocupação atual dos técnicos" subtitle={equipe.nome} />
      <dl className="flex flex-col gap-gutter-sm font-label text-label-md">
        <div className="flex items-center justify-between gap-2 rounded-sm bg-light-surface-container-low p-gutter-md">
          <dt className="text-light-on-surface">{`Técnicos no limite (${limite}/${limite})`}</dt>
          <dd className="font-label text-label-md text-light-warning tabular-nums">
            {plural(cheios.length, 'atendente')}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-sm bg-light-surface-container-low p-gutter-md">
          <dt className="text-light-on-surface">{`Técnicos disponíveis (< ${limite})`}</dt>
          <dd className="font-label text-label-md text-light-success tabular-nums">
            {plural(equipe.atendentes.length - cheios.length, 'atendente')}
          </dd>
        </div>
      </dl>
      {equipe.atendentes.length ? (
        <ul
          aria-label={`Técnicos de ${equipe.nome}`}
          className="flex flex-col divide-y divide-light-outline-variant font-body text-body-sm"
        >
          {equipe.atendentes.map((a) => (
            <li key={a.id_usuario} className="flex justify-between gap-2 py-2">
              <span className="text-light-on-surface">{a.nome_completo}</span>
              <span
                className={
                  a.demandas_ativas >= limite
                    ? 'font-label text-label-md text-light-warning tabular-nums'
                    : 'font-label text-label-md text-light-on-surface-variant tabular-nums'
                }
              >
                {`${a.demandas_ativas} / ${limite}`}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Nenhum atendente técnico vinculado à equipe.
        </p>
      )}
    </Card>
  )
}

function Historico({ historico, equipes }) {
  const nome = (id) => equipes.find((e) => e.id_equipe === id)?.nome ?? 'Equipe'
  return (
    <Card
      as="section"
      aria-label="Histórico de alterações do limite"
      className="flex flex-col gap-gutter-md"
    >
      <CardHeader icon="history" title="Histórico de alterações" />
      {historico.length ? (
        <ol className="flex flex-col gap-gutter-sm">
          {historico.map((h) => (
            <li
              key={h.id_historico_limite}
              className="rounded-sm bg-light-surface-container-low p-gutter-md font-body text-body-sm"
            >
              <p className="font-label text-label-md text-light-on-surface">
                {`${nome(h.id_equipe)}: ${h.valor_anterior} → ${h.valor_novo}`}
              </p>
              <p className="text-light-on-surface-variant">
                {`${h.autor?.nome_completo ?? '—'} · ${dataHora(h.data_hora)}`}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Nenhuma alteração registrada.
        </p>
      )}
    </Card>
  )
}
