import { useState } from 'react'
import { useSearchParams } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import StatCard from '@/components/ui/StatCard'
import { Tab, TabList } from '@/components/ui/Tabs'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useAuditoria } from '@/services/queries'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { dataHora } from '@/features/triagem/regras'
import { Destaque } from '@/features/visao-geral/componentes'
import { contem } from '@/features/gerenciamento/regras'
import { CabecalhoLista, PaginaAdministracao } from './componentes'
import EventoModal from './EventoModal'
import { ABAS_AUDITORIA } from './regras'

/*
 * Administração — Auditoria e Registros (IS-13; PA-14.1 a PA-14.5; propostas
 * Stitch "Logs de Auditoria" e "Auditoria e Registros").
 *
 * Três abas na URL (?aba=): Registros de Acesso, Histórico de Alterações e
 * Auditoria Operacional. As duas últimas leem a origem canônica de eventos (a
 * mesma do Histórico do Fluxo), separada por módulo. Os acessos ainda não são
 * registrados (PA-14.2): a aba diz isso, sem eventos fictícios.
 * Tudo é somente leitura: não há edição nem exclusão.
 */

const PAGINA = 50

const FILTROS_VAZIOS = { inicio: '', fim: '', usuario: '', modulo: '', tipo: '' }

const autorDe = (evento) => evento.usuario?.nome_completo ?? 'Sistema (automático)'

export default function AuditoriaPage() {
  const [params, setParams] = useSearchParams()
  const aba =
    ABAS_AUDITORIA.find((a) => a.valor === params.get('aba')) ??
    ABAS_AUDITORIA.find((a) => a.valor === 'alteracoes')
  return (
    <PaginaAdministracao>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <TabList label="Tipos de registro">
          {ABAS_AUDITORIA.map((a) => (
            <Tab
              key={a.valor}
              icon={a.icone}
              active={a === aba}
              onClick={() => setParams({ aba: a.valor }, { replace: true })}
            >
              {a.rotulo}
            </Tab>
          ))}
        </TabList>
        <Badge tone="neutral" icon="lock">
          Registros imutáveis
        </Badge>
      </div>
      {aba.valor === 'acessos' ? (
        <RegistrosDeAcesso />
      ) : (
        // A chave limpa filtros e paginação ao trocar de aba.
        <Eventos key={aba.valor} aba={aba} />
      )}
    </PaginaAdministracao>
  )
}

/** Acessos: sem fonte de dados até existir autenticação real (PA-14.2). */
function RegistrosDeAcesso() {
  const auditoria = useAuditoria()
  return (
    <Card as="section" aria-label="Registros de Acesso" padding="none" className="overflow-hidden">
      <CabecalhoLista
        titulo="Registros de Acesso"
        apoio="Entradas, saídas e tentativas de login."
      />
      <EmptyState
        icon="login"
        title="Acessos ainda não registrados"
        description="O Lufus passará a registrar os acessos quando a autenticação real estiver ativa. Até lá, nenhum dado é exibido aqui."
      />
      <AguardarConsultas
        queries={[auditoria]}
        titulo="Não foi possível carregar os tipos de registro"
        carregando="Carregando os tipos de registro"
      >
        {() => (
          <div className="flex flex-col gap-gutter-sm border-t border-light-outline-variant p-gutter-xl">
            <h3 className="font-label text-label-md font-semibold text-light-on-surface">
              Registros previstos
            </h3>
            <ul aria-label="Registros previstos" className="flex flex-wrap gap-2">
              {auditoria.data.tipos
                .filter((t) => t.modulo == null)
                .map((t) => (
                  <li key={t.codigo}>
                    <Badge tone="outline">{t.nome}</Badge>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </AguardarConsultas>
    </Card>
  )
}

function Eventos({ aba }) {
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS)
  const [busca, setBusca] = useState('')
  const [limite, setLimite] = useState(PAGINA)
  const [aberto, setAberto] = useState(null)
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
  }
  const limpar = () => {
    setFiltros(FILTROS_VAZIOS)
    setBusca('')
    setLimite(PAGINA)
  }

  // Catálogo dos filtros: o último carregado (mantido durante a nova consulta).
  const catalogo = auditoria.data
  const modulos = catalogo?.modulos.filter((m) => aba.modulos.includes(m.codigo)) ?? []
  const tipos = catalogo?.tipos.filter((t) => aba.modulos.includes(t.modulo) && !t.previsto) ?? []
  const eventos = (catalogo?.eventos ?? [])
    .filter((e) => aba.modulos.includes(e.modulo.codigo))
    .filter((e) => contem(busca, e.descricao, e.entidade?.rotulo, e.tipo.nome, autorDe(e)))
  const automaticos = eventos.filter((e) => e.usuario == null).length

  return (
    <>
      {catalogo && (
        <Destaque titulo={aba.rotulo} descricao={aba.descricao} label="Indicadores da auditoria">
          <StatCard label="Eventos encontrados" value={eventos.length} />
          <StatCard label="Feitos por usuários" value={eventos.length - automaticos} />
          <StatCard label="Automáticos" value={automaticos} helper="Registrados pelo sistema" />
          <StatCard
            label="Usuários envolvidos"
            value={new Set(eventos.filter((e) => e.usuario).map((e) => e.usuario.id_usuario)).size}
          />
        </Destaque>
      )}
      <Card
        as="section"
        aria-label="Eventos de auditoria"
        padding="none"
        className="overflow-hidden"
      >
        <CabecalhoLista
          titulo="Eventos"
          apoio={
            eventos.length === 1 ? '1 evento encontrado' : `${eventos.length} eventos encontrados`
          }
          acao={
            <Button variant="link" size="sm" onClick={limpar}>
              Limpar filtros
            </Button>
          }
        />
        <div
          role="search"
          aria-label="Filtros da auditoria"
          className="grid grid-cols-1 gap-gutter-sm p-gutter-xl sm:grid-cols-2 xl:grid-cols-6"
        >
          <Input
            size="sm"
            type="search"
            icon="search"
            aria-label="Buscar registros"
            placeholder="Buscar registro..."
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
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
            {modulos.map((m) => (
              <option key={m.codigo} value={m.codigo}>
                {m.nome}
              </option>
            ))}
          </Select>
          <Select
            size="sm"
            aria-label="Tipo de evento"
            value={filtros.tipo}
            onChange={alterar('tipo')}
          >
            <option value="">Todos os eventos</option>
            {modulos
              .filter((m) => !filtros.modulo || m.codigo === filtros.modulo)
              .map((m) => (
                <optgroup key={m.codigo} label={m.nome}>
                  {tipos
                    .filter((t) => t.modulo === m.codigo)
                    .map((t) => (
                      <option key={t.codigo} value={t.codigo}>
                        {t.nome}
                      </option>
                    ))}
                </optgroup>
              ))}
          </Select>
        </div>
        <AguardarConsultas
          queries={[auditoria]}
          titulo="Não foi possível carregar a auditoria"
          carregando="Carregando os eventos de auditoria"
        >
          {() => (
            <ListaEventos
              eventos={eventos}
              limite={limite}
              onMais={() => setLimite((l) => l + PAGINA)}
              onAbrir={setAberto}
            />
          )}
        </AguardarConsultas>
      </Card>
      {aberto && <EventoModal evento={aberto} onClose={() => setAberto(null)} />}
    </>
  )
}

function ListaEventos({ eventos, limite, onMais, onAbrir }) {
  if (eventos.length === 0) {
    return (
      <EmptyState
        icon="manage_search"
        title="Nenhum evento encontrado"
        description="Nenhum evento corresponde aos filtros informados."
      />
    )
  }
  const visiveis = eventos.slice(0, limite)
  return (
    <>
      <Table>
        <THead>
          <tr>
            <TH>Data e hora</TH>
            <TH>Responsável</TH>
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
            <TR key={e.id_evento}>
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
                  onClick={() => onAbrir(e)}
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
          <Button variant="secondary" onClick={onMais}>
            Mostrar mais ({eventos.length - visiveis.length} restantes)
          </Button>
        </div>
      )}
    </>
  )
}
