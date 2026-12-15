import { useState } from 'react'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { FieldError } from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import ProgressBar from '@/components/ui/ProgressBar'
import Select from '@/components/ui/Select'
import StatCard from '@/components/ui/StatCard'
import { TBody, TD, TH, THead, TR, Table } from '@/components/ui/Table'
import { useServicosRealizados } from '@/services/queries'
import { baixarArquivo, TIPO_PDF, TIPO_XLSX } from '@/lib/exportacao/baixar'
import { SEM_DADOS, plural } from '@/features/visao-geral/indicadores'
import { AguardarConsultas } from '@/features/triagem/componentes'
import { Nota } from './componentes'
import { pdfProdutividade, xlsxProdutividade } from './exportacaoProdutividade'
import {
  MESES,
  PERIODOS_PRODUTIVIDADE,
  formatarPercentual,
  intervaloDoPeriodo,
  mesAtual,
  nomeArquivoProdutividade,
  nomeDoGrupo,
  nomeDoServico,
  resumirProdutividade,
} from './produtividade'

/*
 * Relatório de produtividade de Serviços realizados (Documento Mestre §12.7;
 * RD §9.4), na página de Relatórios.
 *
 * - Por profissional: serviços concluídos, quais serviços e a frequência de cada um.
 * - Por Grupo de serviços: total, distribuição e serviços mais frequentes, pela
 *   classificação atual do Catálogo de serviços (independente da classificação
 *   das Demandas).
 * - Filtros: Hoje, Últimos 7 dias, Este mês (padrão), Mês anterior, Mês e ano
 *   (consulta direta de meses anteriores) e Período personalizado. O período vale para todos os indicadores, tabelas e para a
 *   exportação.
 * - Exportação PDF e Excel: exclusiva deste relatório; os relatórios gerais
 *   continuam sem exportação.
 */

const nomeProfissional = (p) => p?.nome_completo ?? 'Não identificado'

export default function ProdutividadeServicos({ supervisor }) {
  const [periodo, setPeriodo] = useState('este-mes')
  const [datas, setDatas] = useState(() => ({ inicio: '', fim: '', mes: mesAtual() }))
  const intervalo = intervaloDoPeriodo(periodo, datas)
  const valido = intervalo.erro == null
  const consulta = useServicosRealizados(
    valido ? { inicio: intervalo.inicio, fim: intervalo.fim } : null,
  )
  const resumo = consulta.data ? resumirProdutividade(consulta.data) : null
  const escopo = supervisor ? 'Equipes do escopo de supervisão' : 'Toda a organização'

  function exportar(formato) {
    const bytes =
      formato === 'pdf'
        ? pdfProdutividade(resumo, intervalo, escopo)
        : xlsxProdutividade(resumo, intervalo, escopo)
    baixarArquivo(
      bytes,
      nomeArquivoProdutividade(intervalo, formato),
      formato === 'pdf' ? TIPO_PDF : TIPO_XLSX,
    )
  }

  const exportavel = valido && resumo != null
  return (
    <Card as="section" aria-label="Serviços realizados" className="flex flex-col gap-gutter-lg">
      <CardHeader
        icon="task_alt"
        title="Serviços realizados"
        subtitle="Produtividade por profissional e por Grupo de serviços do Catálogo de serviços. Contam somente os serviços concluídos e confirmados no encaminhamento ou na redistribuição, com o crédito de quem os marcou. O período considera a data de conclusão do serviço."
      />

      <div
        role="group"
        aria-label="Filtros de Serviços realizados"
        className="flex flex-wrap items-end gap-gutter-sm"
      >
        <div className="w-full sm:w-56">
          <Select
            size="sm"
            aria-label="Período de Serviços realizados"
            value={periodo}
            onChange={(event) => setPeriodo(event.target.value)}
            options={PERIODOS_PRODUTIVIDADE}
          />
        </div>
        {periodo === 'mes-ano' && (
          <SeletorMesAno valor={datas.mes} onChange={(mes) => setDatas((d) => ({ ...d, mes }))} />
        )}
        {periodo === 'personalizado' && (
          <>
            <div className="w-full sm:w-44">
              <Input
                size="sm"
                type="date"
                aria-label="Data inicial"
                value={datas.inicio}
                onChange={(event) => setDatas((d) => ({ ...d, inicio: event.target.value }))}
              />
            </div>
            <div className="w-full sm:w-44">
              <Input
                size="sm"
                type="date"
                aria-label="Data final"
                value={datas.fim}
                onChange={(event) => setDatas((d) => ({ ...d, fim: event.target.value }))}
              />
            </div>
          </>
        )}
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Button
            size="sm"
            variant="secondary"
            icon="picture_as_pdf"
            aria-label="Exportar PDF de Serviços realizados"
            disabled={!exportavel}
            onClick={() => exportar('pdf')}
          >
            Exportar PDF
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon="table_view"
            aria-label="Exportar Excel de Serviços realizados"
            disabled={!exportavel}
            onClick={() => exportar('xlsx')}
          >
            Exportar Excel
          </Button>
        </div>
      </div>

      {valido ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Período: <span className="font-mono">{intervalo.rotulo}</span>
        </p>
      ) : (
        <FieldError>{intervalo.erro}</FieldError>
      )}

      {valido && (
        <AguardarConsultas
          queries={[consulta]}
          titulo="Não foi possível carregar os Serviços realizados"
          carregando="Carregando os Serviços realizados"
        >
          {() => <ConteudoProdutividade resumo={resumo} />}
        </AguardarConsultas>
      )}
      {supervisor && <Nota>Serviços realizados nas equipes do seu escopo de supervisão.</Nota>}
    </Card>
  )
}

function ConteudoProdutividade({ resumo }) {
  const maisFrequente = resumo.maisFrequentes[0]
  return (
    <>
      <section
        aria-label="Indicadores de Serviços realizados"
        className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard label="Serviços concluídos" value={resumo.total} />
        <StatCard label="Profissionais" value={resumo.porProfissional.length} />
        <StatCard label="Grupos de serviços" value={resumo.porGrupo.length} />
        <StatCard
          label="Serviço mais frequente"
          valueKind={maisFrequente ? 'text' : 'number'}
          value={maisFrequente ? nomeDoServico(maisFrequente.servico) : SEM_DADOS}
          helper={
            maisFrequente
              ? plural(maisFrequente.quantidade, 'vez', 'vezes')
              : 'Sem serviços no período'
          }
        />
      </section>

      {resumo.total === 0 ? (
        <EmptyState
          icon="task_alt"
          title="Sem serviços realizados no período"
          description="Nenhum serviço concluído e confirmado no período selecionado."
        />
      ) : (
        <>
          <Secao titulo="Produtividade por profissional">
            <Table>
              <THead>
                <tr>
                  <TH>Profissional</TH>
                  <TH>Serviços concluídos</TH>
                  <TH>Serviços e frequência</TH>
                </tr>
              </THead>
              <TBody>
                {resumo.porProfissional.map((p) => (
                  <TR key={p.profissional?.id_usuario ?? 'nao-identificado'}>
                    <TD className="text-body-md">{nomeProfissional(p.profissional)}</TD>
                    <TD variant="numero">{p.quantidade}</TD>
                    <TD>
                      <ListaFrequencia servicos={p.servicos} comGrupo />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </Secao>

          <Secao titulo="Produtividade por Grupo de serviços">
            <Table>
              <THead>
                <tr>
                  <TH>Grupo de serviços</TH>
                  <TH>Serviços concluídos</TH>
                  <TH>Distribuição</TH>
                  <TH>Serviços mais frequentes</TH>
                </tr>
              </THead>
              <TBody>
                {resumo.porGrupo.map((g) => (
                  <TR key={g.grupo?.id_grupo_servico ?? 'pendente'}>
                    <TD className="text-body-md">{nomeDoGrupo(g.grupo)}</TD>
                    <TD variant="numero">{g.quantidade}</TD>
                    <TD>
                      <div className="flex min-w-32 items-center gap-2">
                        <ProgressBar
                          value={g.percentual}
                          size="sm"
                          label={`Distribuição de ${nomeDoGrupo(g.grupo)}`}
                        />
                        <span className="font-label text-label-md">
                          {formatarPercentual(g.percentual)}
                        </span>
                      </div>
                    </TD>
                    <TD>
                      <ListaFrequencia servicos={g.servicos} />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </Secao>

          <Secao titulo="Serviços mais frequentes">
            <Table>
              <THead>
                <tr>
                  <TH>Serviço</TH>
                  <TH>Grupo de serviços</TH>
                  <TH>Quantidade</TH>
                </tr>
              </THead>
              <TBody>
                {resumo.maisFrequentes.map((s) => (
                  <TR key={s.servico.id_servico_catalogo}>
                    <TD className="text-body-md">{nomeDoServico(s.servico)}</TD>
                    <TD>{nomeDoGrupo(s.grupo)}</TD>
                    <TD variant="numero">{s.quantidade}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </Secao>
        </>
      )}
    </>
  )
}

function Secao({ titulo, children }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-gutter-sm">
      <h3 className="font-title text-title-md text-light-on-surface">{titulo}</h3>
      <div className="overflow-x-auto rounded-sm border border-light-outline-variant">
        {children}
      </div>
    </section>
  )
}

function ListaFrequencia({ servicos, comGrupo = false }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {servicos.map((s) => (
        <li key={s.servico.id_servico_catalogo} className="font-body text-body-sm">
          {nomeDoServico(s.servico)}
          {comGrupo && (
            <span className="text-light-on-surface-variant"> · {nomeDoGrupo(s.grupo)}</span>
          )}
          <span className="font-label text-label-md text-light-on-surface-variant">
            {' '}
            × {s.quantidade}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Anos oferecidos na seleção de mês e ano: o ano corrente e os quatro anteriores. */
const QUANTIDADE_ANOS = 5

function SeletorMesAno({ valor, onChange }) {
  const [ano, mes] = valor.split('-')
  const anoCorrente = Number(mesAtual().slice(0, 4))
  const anos = Array.from({ length: QUANTIDADE_ANOS }, (_, i) => String(anoCorrente - i))
  return (
    <>
      <div className="w-full sm:w-40">
        <Select
          size="sm"
          aria-label="Mês"
          value={mes}
          onChange={(event) => onChange(`${ano}-${event.target.value}`)}
          options={MESES.map((nome, i) => ({ value: String(i + 1).padStart(2, '0'), label: nome }))}
        />
      </div>
      <div className="w-full sm:w-28">
        <Select
          size="sm"
          aria-label="Ano"
          value={ano}
          onChange={(event) => onChange(`${event.target.value}-${mes}`)}
          options={anos.map((a) => ({ value: a, label: a }))}
        />
      </div>
    </>
  )
}
