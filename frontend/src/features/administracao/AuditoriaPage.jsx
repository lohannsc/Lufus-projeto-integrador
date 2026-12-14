import { useState } from 'react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { rotuloStatus } from '@/components/ui/statusApresentacao'
import { useAuditoria } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { PaginaAdministracao } from './componentes'

/*
 * Administração — Auditoria Geral (IS-13; PA-14.1 a PA-14.5).
 *
 * Visão global da origem canônica de eventos (a mesma que alimenta o
 * Histórico do Fluxo de Tickets e Demandas). Somente leitura: não há edição
 * nem exclusão. Filtros por período, usuário, tipo de evento e módulo; o
 * painel de detalhes mostra apenas os metadados aplicáveis ao evento.
 * Exclusiva do Administrador (área de Administração e API).
 */

const PAGINA = 50

const FILTROS_VAZIOS = { inicio: '', fim: '', usuario: '', modulo: '', tipo: '' }

/** Rótulos dos metadados da PA-14.4, na ordem de exibição. */
const METADADOS = [
  ['valoresAnteriores', 'Valores anteriores'],
  ['valoresNovos', 'Valores novos'],
  ['justificativa', 'Justificativa'],
  ['origemOperacao', 'Origem da operação'],
  ['registrosRelacionados', 'Registros relacionados'],
  ['detalhes', 'Detalhes'],
  ['efeitosDecorrentes', 'Efeitos decorrentes'],
]

const autorDe = (evento) => evento.usuario?.nome_completo ?? 'Sistema (automático)'

export default function AuditoriaPage() {
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS)
  const [selecionado, setSelecionado] = useState(null)
  const [limite, setLimite] = useState(PAGINA)
  const auditoria = useAuditoria(filtros)

  const alterar = (campo) => (event) => {
    const valor = event.target.value
    setFiltros((atual) => ({
      ...atual,
      [campo]: valor,
      // Tipo de evento fora do módulo escolhido deixa de valer.
      ...(campo === 'modulo' ? { tipo: '' } : {}),
    }))
    setLimite(PAGINA)
    setSelecionado(null)
  }

  // Catálogo dos filtros: o último carregado (mantido durante a nova consulta).
  const catalogo = auditoria.data

  return (
    <PaginaAdministracao>
      <Card as="section" aria-label="Auditoria Geral" padding="none" className="flex flex-col">
        <div
          role="search"
          aria-label="Filtros da auditoria"
          className="grid grid-cols-1 gap-gutter-sm p-gutter-xl sm:grid-cols-2 xl:grid-cols-5"
        >
          <Input
            size="sm"
            type="date"
            aria-label="Data inicial"
            value={filtros.inicio}
            onChange={alterar('inicio')}
          />
          <Input
            size="sm"
            type="date"
            aria-label="Data final"
            value={filtros.fim}
            onChange={alterar('fim')}
          />
          <Select
            size="sm"
            aria-label="Usuário"
            value={filtros.usuario}
            onChange={alterar('usuario')}
          >
            <option value="">Todos os usuários</option>
            <option value="sistema">Sistema (automático)</option>
            {catalogo?.autores.map((u) => (
              <option key={u.id_usuario} value={u.id_usuario}>
                {u.nome_completo}
              </option>
            ))}
          </Select>
          <Select size="sm" aria-label="Módulo" value={filtros.modulo} onChange={alterar('modulo')}>
            <option value="">Todos os módulos</option>
            {catalogo?.modulos.map((m) => (
              <option key={m.codigo} value={m.codigo}>
                {m.nome}
              </option>
            ))}
          </Select>
          <SeletorTipo catalogo={catalogo} filtros={filtros} onChange={alterar('tipo')} />
        </div>
        <div className="flex justify-end px-gutter-xl pb-gutter-md">
          <Button
            variant="link"
            size="sm"
            onClick={() => {
              setFiltros(FILTROS_VAZIOS)
              setSelecionado(null)
              setLimite(PAGINA)
            }}
          >
            Limpar filtros
          </Button>
        </div>
      </Card>

      <AguardarConsultas
        queries={[auditoria]}
        titulo="Não foi possível carregar a auditoria"
        carregando="Carregando os eventos de auditoria"
      >
        {() => (
          <div className="grid grid-cols-1 items-start gap-gutter-xl xl:grid-cols-12">
            <ListaEventos
              eventos={auditoria.data.eventos}
              limite={limite}
              onMais={() => setLimite((l) => l + PAGINA)}
              selecionado={selecionado}
              onSelecionar={setSelecionado}
            />
            <DetalhesEvento
              evento={auditoria.data.eventos.find((e) => e.id_evento === selecionado) ?? null}
            />
          </div>
        )}
      </AguardarConsultas>
    </PaginaAdministracao>
  )
}

/** Tipos agrupados por módulo; tipos apenas previstos aparecem desabilitados. */
function SeletorTipo({ catalogo, filtros, onChange }) {
  const modulos = (catalogo?.modulos ?? []).filter(
    (m) => !filtros.modulo || m.codigo === filtros.modulo,
  )
  const tipos = catalogo?.tipos ?? []
  const previstosSemModulo = filtros.modulo ? [] : tipos.filter((t) => t.modulo == null)
  const opcao = (t) => (
    <option key={t.codigo} value={t.codigo} disabled={t.previsto} title={t.motivo ?? undefined}>
      {t.previsto ? `${t.nome} (previsto)` : t.nome}
    </option>
  )
  return (
    <Select size="sm" aria-label="Tipo de evento" value={filtros.tipo} onChange={onChange}>
      <option value="">Todos os eventos</option>
      {modulos.map((m) => (
        <optgroup key={m.codigo} label={m.nome}>
          {tipos.filter((t) => t.modulo === m.codigo).map(opcao)}
        </optgroup>
      ))}
      {previstosSemModulo.length > 0 && (
        <optgroup label="Sessão (previsto)">{previstosSemModulo.map(opcao)}</optgroup>
      )}
    </Select>
  )
}

function ListaEventos({ eventos, limite, onMais, selecionado, onSelecionar }) {
  const visiveis = eventos.slice(0, limite)
  return (
    <Card
      as="section"
      aria-label="Eventos de auditoria"
      padding="none"
      className="flex flex-col xl:col-span-8"
    >
      <div className="p-gutter-xl pb-gutter-md">
        <CardHeader
          icon="history"
          title="Eventos"
          subtitle={
            eventos.length === 1 ? '1 evento encontrado' : `${eventos.length} eventos encontrados`
          }
        />
      </div>
      {eventos.length === 0 ? (
        <EmptyState
          icon="manage_search"
          title="Nenhum evento encontrado"
          description="Nenhum evento auditável corresponde aos filtros informados."
        />
      ) : (
        <>
          <Table>
            <THead>
              <tr>
                <TH>Data e hora</TH>
                <TH>Usuário</TH>
                <TH>Módulo</TH>
                <TH>Evento</TH>
                <TH>Registro afetado</TH>
                <TH align="right" acoes>
                  Detalhes
                </TH>
              </tr>
            </THead>
            <TBody>
              {visiveis.map((e) => (
                <TR key={e.id_evento} selected={e.id_evento === selecionado}>
                  <TD variant="mono">{dataHora(e.data_hora)}</TD>
                  <TD>{autorDe(e)}</TD>
                  <TD>{e.modulo.nome}</TD>
                  <TD>{e.tipo.nome}</TD>
                  <TD>{e.entidade?.rotulo ?? '—'}</TD>
                  <TD align="right">
                    <Button
                      variant="link"
                      size="sm"
                      aria-label={`Ver detalhes do evento ${e.id_evento}`}
                      aria-pressed={e.id_evento === selecionado}
                      onClick={() => onSelecionar(e.id_evento)}
                    >
                      Ver detalhes
                    </Button>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          {eventos.length > visiveis.length && (
            <div className="flex justify-center p-gutter-md">
              <Button variant="secondary" size="sm" onClick={onMais}>
                Mostrar mais ({eventos.length - visiveis.length} restantes)
              </Button>
            </div>
          )}
        </>
      )}
      <p className="px-gutter-xl pb-gutter-xl font-body text-body-sm text-light-on-surface-variant">
        Registros imutáveis: não podem ser editados nem excluídos. Acessos e navegação não são
        registrados enquanto não houver autenticação real (PA-14.2).
      </p>
    </Card>
  )
}

/** Valores anteriores/novos: pares rótulo → valor; status com o rótulo oficial. */
function Valores({ valores, modulo }) {
  return (
    <dl className="flex flex-col gap-1">
      {Object.entries(valores).map(([rotulo, valor]) => (
        <div key={rotulo} className="flex flex-wrap gap-x-2">
          <dt className="font-semibold">{rotulo}:</dt>
          <dd>
            {rotulo === 'Status' && modulo === 'demandas' ? rotuloStatus('demanda', valor) : valor}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function DetalhesEvento({ evento }) {
  return (
    <Card
      as="section"
      aria-label="Detalhes do evento"
      className="flex flex-col gap-gutter-md xl:col-span-4"
    >
      <CardHeader icon="info" title="Detalhes do evento" />
      {!evento ? (
        <p className="font-body text-body-md text-light-on-surface-variant">
          Selecione um evento para ver os detalhes.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <span className="flex flex-wrap items-center gap-2">
              <Badge tone="outline">{evento.modulo.nome}</Badge>
              <strong className="font-body text-body-md">{evento.tipo.nome}</strong>
            </span>
            <p className="font-body text-body-md">{evento.descricao}</p>
          </div>
          <dl className="grid grid-cols-1 gap-gutter-sm font-body text-body-sm">
            <Item rotulo="Data e hora">{dataHora(evento.data_hora)}</Item>
            <Item rotulo="Usuário">{autorDe(evento)}</Item>
            {evento.entidade?.rotulo && (
              <Item rotulo="Registro afetado">{evento.entidade.rotulo}</Item>
            )}
            {METADADOS.filter(([chave]) => evento.metadados[chave] != null).map(
              ([chave, rotulo]) => {
                const valor = evento.metadados[chave]
                return (
                  <Item key={chave} rotulo={rotulo}>
                    {chave.startsWith('valores') ? (
                      <Valores valores={valor} modulo={evento.modulo.codigo} />
                    ) : Array.isArray(valor) ? (
                      <ul className="list-disc pl-5">
                        {valor.map((v) => (
                          <li key={v}>{v}</li>
                        ))}
                      </ul>
                    ) : (
                      valor
                    )}
                  </Item>
                )
              },
            )}
          </dl>
        </>
      )}
    </Card>
  )
}

function Item({ rotulo, children }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-light-on-surface-variant">{rotulo}</dt>
      <dd>{children}</dd>
    </div>
  )
}
