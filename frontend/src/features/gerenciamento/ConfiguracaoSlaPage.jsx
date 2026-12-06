import { useState } from 'react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import Checkbox from '@/components/ui/Checkbox'
import Field from '@/components/ui/Field'
import IconButton from '@/components/ui/IconButton'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useToast } from '@/components/ui/toast-context'
import { useSession } from '@/app/session/session-context'
import {
  useAtualizarSla,
  useCatalogo,
  useConfiguracaoSla,
  useReferencias,
  useRestaurarSlaPadrao,
} from '@/services/queries'
import { AguardarConsultas, ErroOperacao } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { Nota, PaginaGerenciamento } from './componentes'
import { DIAS_SEMANA, ehGerente } from './regras'

/*
 * Gerenciamento — Configuração de SLA (gerenciamento_configura_o_de_sla; RN §6 e §10.1).
 *
 * - Prazos de resolução em horas úteis por Tipo de Serviço + Prioridade;
 * - calendário de expediente: dias da semana, início, término e intervalos;
 * - alerta em 80% (aprovado; não configurável) e feriados importados (somente leitura);
 * - versões com autor e restauração da configuração padrão.
 *
 * Operações existentes: PUT /configuracoes/sla e POST
 * /configuracoes/sla/restaurar-padrao, exclusivas do perfil Gerente. Os demais
 * perfis consultam. Os novos prazos valem para Demandas classificadas depois da
 * alteração; as existentes mantêm o SLA atribuído (o SLA não é reiniciado).
 */

const chave = (idTipo, idPrioridade) => `${idTipo}-${idPrioridade}`

/** Valores do formulário a partir da configuração devolvida pela API. */
const prazosDo = (config) =>
  Object.fromEntries(
    config.prazos.map((p) => [
      chave(p.id_tipo_servico, p.id_prioridade),
      String(p.prazo_resolucao_horas),
    ]),
  )

export default function ConfiguracaoSlaPage() {
  const sla = useConfiguracaoSla()
  const catalogo = useCatalogo()
  const referencias = useReferencias()
  return (
    <PaginaGerenciamento>
      <AguardarConsultas
        queries={[sla, catalogo, referencias]}
        titulo="Não foi possível carregar a configuração de SLA"
        carregando="Carregando a configuração de SLA"
      >
        {() => (
          <Configuracao
            sla={sla.data}
            catalogo={catalogo.data}
            prioridades={[...referencias.data.prioridades].sort((a, b) => b.nivel - a.nivel)}
          />
        )}
      </AguardarConsultas>
    </PaginaGerenciamento>
  )
}

function Configuracao({ sla, catalogo, prioridades }) {
  const { user } = useSession()
  const toast = useToast()
  const gerente = ehGerente(user)
  const atualizar = useAtualizarSla()
  const [restaurando, setRestaurando] = useState(false)
  const [prazos, setPrazos] = useState(() => prazosDo(sla))
  const [calendario, setCalendario] = useState(() => structuredClone(sla.calendario))
  const [descricao, setDescricao] = useState('')

  function carregar(config) {
    setPrazos(prazosDo(config))
    setCalendario(structuredClone(config.calendario))
    setDescricao('')
  }

  function salvar(event) {
    event.preventDefault()
    atualizar.mutate(
      {
        descricao: descricao.trim() || undefined,
        calendario,
        prazos: sla.prazos.map((p) => ({
          id_tipo_servico: p.id_tipo_servico,
          id_prioridade: p.id_prioridade,
          prazo_resolucao_horas: Number(prazos[chave(p.id_tipo_servico, p.id_prioridade)]),
        })),
      },
      {
        onSuccess: (nova) => {
          carregar(nova)
          toast(`Configuração de SLA salva (versão ${nova.numero_versao}).`)
        },
      },
    )
  }

  return (
    <form
      noValidate
      onSubmit={salvar}
      aria-label="Configuração de SLA"
      className="grid grid-cols-1 items-start gap-section xl:grid-cols-12"
    >
      <div className="xl:col-span-12">
        <Prazos
          catalogo={catalogo}
          prioridades={prioridades}
          prazos={prazos}
          editavel={gerente}
          onChange={(k, valor) => setPrazos((atual) => ({ ...atual, [k]: valor }))}
        />
      </div>
      <div className="flex flex-col gap-section xl:col-span-8">
        <Calendario calendario={calendario} editavel={gerente} onChange={setCalendario} />

        {gerente ? (
          <Card className="flex flex-col gap-gutter-lg">
            <Field label="Descrição da alteração" hint="Opcional. Fica registrada na versão.">
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                  placeholder="Ex.: Prioridade Alta ajustada para 4h úteis"
                />
              )}
            </Field>
            <ErroOperacao error={atualizar.error} />
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="secondary" icon="restart_alt" onClick={() => setRestaurando(true)}>
                Restaurar padrões
              </Button>
              <Button type="submit" icon="save" loading={atualizar.isPending}>
                Salvar configuração
              </Button>
            </div>
          </Card>
        ) : (
          <Nota>
            A configuração de SLA é de responsabilidade do Gerente. Você pode consultá-la.
          </Nota>
        )}
      </div>

      <aside className="flex flex-col gap-section xl:col-span-4">
        <Versoes sla={sla} />
        <Feriados feriados={sla.feriados} />
      </aside>

      {restaurando && (
        <RestaurarModal onRestaurado={carregar} onClose={() => setRestaurando(false)} />
      )}
    </form>
  )
}

function Prazos({ catalogo, prioridades, prazos, editavel, onChange }) {
  const subcategoria = (id) => catalogo.subcategorias.find((s) => s.id_subcategoria === id)
  const categoria = (id) => catalogo.categorias.find((c) => c.id_categoria === id)

  return (
    <Card as="section" aria-label="Prazos de resolução" padding="none" className="flex flex-col">
      <div className="p-gutter-xl">
        <CardHeader
          icon="timer"
          title="Prazos de resolução em horas úteis"
          subtitle="Definidos por Tipo de Serviço e Prioridade. Alerta de vencimento ao atingir 80% do prazo."
        />
      </div>
      <Table>
        <THead>
          <tr>
            <TH>Tipo de serviço</TH>
            {prioridades.map((p) => (
              <TH key={p.id_prioridade}>{p.nome} (h)</TH>
            ))}
          </tr>
        </THead>
        <TBody>
          {catalogo.tipos_servico.map((tipo) => {
            const sub = subcategoria(tipo.id_subcategoria)
            const rotulo = `${sub.nome} — ${tipo.nome}`
            return (
              <TR key={tipo.id_tipo_servico}>
                <TD className="min-w-56">
                  <span className="block text-body-md">{rotulo}</span>
                  <span className="block text-light-on-surface-variant">
                    {categoria(sub.id_categoria)?.nome}
                  </span>
                </TD>
                {prioridades.map((p) => {
                  const k = chave(tipo.id_tipo_servico, p.id_prioridade)
                  return (
                    <TD key={p.id_prioridade} variant={editavel ? 'text' : 'mono'}>
                      {editavel ? (
                        <div className="w-20">
                          <Input
                            type="number"
                            min="1"
                            step="1"
                            size="sm"
                            inputMode="numeric"
                            aria-label={`Prazo ${p.nome}: ${rotulo}`}
                            value={prazos[k] ?? ''}
                            onChange={(event) => onChange(k, event.target.value)}
                          />
                        </div>
                      ) : (
                        `${prazos[k]}h`
                      )}
                    </TD>
                  )
                })}
              </TR>
            )
          })}
        </TBody>
      </Table>
    </Card>
  )
}

function Calendario({ calendario, editavel, onChange }) {
  const alterar = (campos) => onChange({ ...calendario, ...campos })
  const alternarDia = (dia) =>
    alterar({
      dias_semana: calendario.dias_semana.includes(dia)
        ? calendario.dias_semana.filter((d) => d !== dia)
        : [...calendario.dias_semana, dia].sort(),
    })
  const alterarIntervalo = (indice, campos) =>
    alterar({
      intervalos: calendario.intervalos.map((intervalo, i) =>
        i === indice ? { ...intervalo, ...campos } : intervalo,
      ),
    })

  return (
    <Card
      as="section"
      aria-label="Calendário de horas úteis"
      className="flex flex-col gap-gutter-lg"
    >
      <CardHeader
        icon="calendar_month"
        title="Calendário de horas úteis"
        subtitle="Expediente usado na contagem do SLA. Feriados importados não contam."
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-label text-label-md text-light-on-surface">
          Dias de expediente
        </legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {DIAS_SEMANA.map((dia) => (
            <Checkbox
              key={dia.value}
              label={dia.label}
              checked={calendario.dias_semana.includes(dia.value)}
              onChange={() => alternarDia(dia.value)}
              disabled={!editavel}
            />
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2">
        <Field label="Início do expediente">
          {({ id }) => (
            <Input
              id={id}
              type="time"
              value={calendario.hora_inicio}
              onChange={(event) => alterar({ hora_inicio: event.target.value })}
              disabled={!editavel}
            />
          )}
        </Field>
        <Field label="Fim do expediente">
          {({ id }) => (
            <Input
              id={id}
              type="time"
              value={calendario.hora_fim}
              onChange={(event) => alterar({ hora_fim: event.target.value })}
              disabled={!editavel}
            />
          )}
        </Field>
      </div>
      <div className="flex flex-col gap-gutter-sm">
        <h3 className="font-label text-label-md text-light-on-surface">Intervalos</h3>
        {calendario.intervalos.length ? (
          <ul aria-label="Intervalos do expediente" className="flex flex-col gap-gutter-sm">
            {calendario.intervalos.map((intervalo, indice) => (
              <li key={indice} className="flex flex-wrap items-center gap-2">
                <div className="w-36">
                  <Input
                    type="time"
                    size="sm"
                    aria-label={`Início do intervalo ${indice + 1}`}
                    value={intervalo.inicio}
                    onChange={(event) => alterarIntervalo(indice, { inicio: event.target.value })}
                    disabled={!editavel}
                  />
                </div>
                <span className="font-body text-body-sm text-light-on-surface-variant">até</span>
                <div className="w-36">
                  <Input
                    type="time"
                    size="sm"
                    aria-label={`Fim do intervalo ${indice + 1}`}
                    value={intervalo.fim}
                    onChange={(event) => alterarIntervalo(indice, { fim: event.target.value })}
                    disabled={!editavel}
                  />
                </div>
                {editavel && (
                  <IconButton
                    icon="delete"
                    label={`Remover intervalo ${indice + 1}`}
                    onClick={() =>
                      alterar({ intervalos: calendario.intervalos.filter((_, i) => i !== indice) })
                    }
                  />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Expediente contínuo, sem intervalos.
          </p>
        )}
        {editavel && (
          <div>
            <Button
              size="sm"
              variant="secondary"
              icon="add"
              onClick={() =>
                alterar({
                  intervalos: [...calendario.intervalos, { inicio: '12:00', fim: '13:00' }],
                })
              }
            >
              Adicionar intervalo
            </Button>
          </div>
        )}
      </div>
      <p className="border-t border-light-outline-variant pt-gutter-md font-body text-body-sm text-light-on-surface-variant">
        Demandas criadas fora do expediente começam a contar na próxima abertura. Transferências,
        redistribuições e devoluções para revisão não reiniciam o SLA.
      </p>
    </Card>
  )
}

function Versoes({ sla }) {
  return (
    <Card as="section" aria-label="Histórico de alterações" className="flex flex-col gap-gutter-md">
      <CardHeader
        icon="history"
        title="Histórico de alterações"
        action={<Badge tone="primary">{`Versão ${sla.numero_versao}`}</Badge>}
      />
      <ol aria-label="Versões da configuração" className="flex flex-col gap-gutter-sm">
        {sla.versoes.map((versao) => (
          <li
            key={versao.id_versao_sla}
            className="rounded-sm bg-light-surface-container-low p-gutter-md font-body text-body-sm"
          >
            <p className="flex flex-wrap items-center justify-between gap-2 font-label text-label-md text-light-on-surface">
              <span>{versao.descricao}</span>
              {versao.data_fim == null && <Badge tone="success">Vigente</Badge>}
            </p>
            <p className="text-light-on-surface-variant">
              {`Versão ${versao.numero_versao} · ${versao.autor?.nome_completo ?? 'Sistema'} · ${dataHora(versao.data_inicio)}`}
            </p>
          </li>
        ))}
      </ol>
    </Card>
  )
}

function Feriados({ feriados }) {
  const data = (iso) => iso.split('-').reverse().join('/')
  return (
    <Card as="section" aria-label="Feriados importados" className="flex flex-col gap-gutter-md">
      <CardHeader
        icon="event_busy"
        title="Feriados importados"
        subtitle="Importados pelo sistema; não há cadastro manual."
      />
      <ul className="flex flex-col divide-y divide-light-outline-variant font-body text-body-sm">
        {feriados.map((feriado) => (
          <li key={feriado.data} className="flex justify-between gap-2 py-2">
            <span className="text-light-on-surface">{feriado.nome}</span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              {data(feriado.data)}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function RestaurarModal({ onRestaurado, onClose }) {
  const toast = useToast()
  const restaurar = useRestaurarSlaPadrao()
  return (
    <Modal
      open
      onClose={onClose}
      title="Restaurar a configuração padrão de SLA?"
      description="Prazos e calendário voltam aos valores padrão do sistema em uma nova versão. As demandas existentes mantêm o SLA já atribuído."
    >
      <div className="flex flex-col gap-gutter-lg">
        <ErroOperacao error={restaurar.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={restaurar.isPending}>
            Cancelar
          </Button>
          <Button
            loading={restaurar.isPending}
            onClick={() =>
              restaurar.mutate(undefined, {
                onSuccess: (config) => {
                  onRestaurado(config)
                  toast('Configuração padrão de SLA restaurada.')
                  onClose()
                },
              })
            }
          >
            Restaurar padrões
          </Button>
        </div>
      </div>
    </Modal>
  )
}
