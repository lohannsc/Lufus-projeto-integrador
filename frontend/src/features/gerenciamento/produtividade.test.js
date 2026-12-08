import { describe, expect, it } from 'vitest'
import { textoDoPdf } from '@/lib/exportacao/pdf'
import { lerZipSemCompressao } from '@/lib/exportacao/xlsx'
import { AGORA } from '@/test/fixtures'
import { pdfProdutividade, xlsxProdutividade } from './exportacaoProdutividade'
import {
  PERIODOS_PRODUTIVIDADE,
  intervaloDoPeriodo,
  nomeArquivoProdutividade,
  resumirProdutividade,
  tabelasProdutividade,
} from './produtividade'

/*
 * Relatório de produtividade de Serviços realizados: períodos, agrupamentos e
 * exportações (Documento Mestre §12.7). AGORA: sexta-feira, 04/12/2026, 10:30
 * em Brasília.
 */

const pessoa = (id, nome) => ({ id_usuario: id, nome_completo: nome })
const grupo = (id, nome, ativo = true) => ({ id_grupo_servico: id, nome, ativo })
const servico = (id, nome, ativo = true) => ({ id_servico_catalogo: id, nome, ativo })
const CAMILA = pessoa(5, 'Camila Duarte')
const BRUNO = pessoa(3, 'Bruno Santos')
const REDES = grupo(1, 'Redes e conectividade')
const ESTACOES = grupo(2, 'Estações de trabalho e periféricos', false)
const CABO = servico(2, 'Substituição de cabo de rede')
const VPN = servico(3, 'Reconfiguração de cliente VPN')
const DRIVERS = servico(7, 'Atualização de drivers', false)

let id = 0
const linha = (profissional, s, g) => ({
  id_item_checklist: (id += 1),
  profissional,
  servico: s,
  grupo: g,
})
const LINHAS = [
  linha(CAMILA, CABO, REDES),
  linha(CAMILA, CABO, REDES),
  linha(CAMILA, DRIVERS, ESTACOES),
  linha(BRUNO, VPN, REDES),
  linha(BRUNO, servico(14, 'Ajuste de configuração de proxy'), null),
]

describe('períodos aprovados', () => {
  it('mantém os cinco filtros aprovados e acrescenta Mês e ano, sem os antigos 7, 30 e 90 dias', () => {
    expect(PERIODOS_PRODUTIVIDADE.map((p) => p.label)).toEqual([
      'Hoje',
      'Últimos 7 dias',
      'Este mês',
      'Mês anterior',
      'Mês e ano',
      'Período personalizado',
    ])
  })

  it('Mês e ano: o mês civil escolhido inteiro, inclusive em anos anteriores', () => {
    const mes = (valor) => {
      const { inicio, fim, rotulo, erro } = intervaloDoPeriodo('mes-ano', { mes: valor }, AGORA)
      return erro ?? [inicio, fim, rotulo]
    }
    expect(mes('2026-10')).toEqual([
      '2026-10-01T03:00:00.000Z',
      '2026-11-01T03:00:00.000Z',
      '01/10/2026 a 31/10/2026',
    ])
    expect(mes('2025-12')).toEqual([
      '2025-12-01T03:00:00.000Z',
      '2026-01-01T03:00:00.000Z',
      '01/12/2025 a 31/12/2025',
    ])
    expect(mes('2024-02')[2]).toBe('01/02/2024 a 29/02/2024')
    // O mês corrente inteiro e o Mês anterior coincidem com os filtros existentes.
    expect(intervaloDoPeriodo('mes-ano', { mes: '2026-11' }, AGORA)).toEqual(
      intervaloDoPeriodo('mes-anterior', {}, AGORA),
    )
    expect(mes('2026-13')).toBe('Selecione o mês e o ano.')
    expect(mes(undefined)).toBe('Selecione o mês e o ano.')
    // Os dados do período personalizado não interferem nos demais filtros.
    expect(intervaloDoPeriodo('hoje', { mes: '2020-01', inicio: '2020-01-01' }, AGORA).rotulo).toBe(
      '04/12/2026',
    )
  })

  it('calcula cada intervalo em dias civis de Brasília', () => {
    const intervalo = (periodo, datas) => {
      const { inicio, fim, rotulo } = intervaloDoPeriodo(periodo, datas, AGORA)
      return [inicio, fim, rotulo]
    }
    expect(intervalo('hoje')).toEqual([
      '2026-12-04T03:00:00.000Z',
      '2026-12-05T03:00:00.000Z',
      '04/12/2026',
    ])
    expect(intervalo('ultimos-7-dias')).toEqual([
      '2026-11-28T03:00:00.000Z',
      '2026-12-05T03:00:00.000Z',
      '28/11/2026 a 04/12/2026',
    ])
    expect(intervalo('este-mes')).toEqual([
      '2026-12-01T03:00:00.000Z',
      '2026-12-05T03:00:00.000Z',
      '01/12/2026 a 04/12/2026',
    ])
    expect(intervalo('mes-anterior')).toEqual([
      '2026-11-01T03:00:00.000Z',
      '2026-12-01T03:00:00.000Z',
      '01/11/2026 a 30/11/2026',
    ])
    expect(intervalo('personalizado', { inicio: '2026-10-15', fim: '2026-11-02' })).toEqual([
      '2026-10-15T03:00:00.000Z',
      '2026-11-03T03:00:00.000Z',
      '15/10/2026 a 02/11/2026',
    ])
  })

  it('valida o período personalizado e vira o ano no mês anterior', () => {
    expect(intervaloDoPeriodo('personalizado', {}, AGORA).erro).toBe(
      'Informe a data inicial e a data final.',
    )
    expect(
      intervaloDoPeriodo('personalizado', { inicio: '2026-12-04', fim: '2026-12-01' }, AGORA).erro,
    ).toBe('A data inicial deve ser anterior ou igual à data final.')
    const janeiro = new Date('2027-01-10T12:00:00.000Z')
    expect(intervaloDoPeriodo('mes-anterior', {}, janeiro).rotulo).toBe('01/12/2026 a 31/12/2026')
    // 02:30 UTC de 01/01 ainda é 31/12 (23:30) em Brasília.
    expect(intervaloDoPeriodo('hoje', {}, new Date('2027-01-01T02:30:00.000Z')).rotulo).toBe(
      '31/12/2026',
    )
  })

  it('nomeia os arquivos pelo período exportado', () => {
    const hoje = intervaloDoPeriodo('hoje', {}, AGORA)
    const mes = intervaloDoPeriodo('mes-anterior', {}, AGORA)
    expect(nomeArquivoProdutividade(hoje, 'pdf')).toBe('servicos-realizados_2026-12-04.pdf')
    expect(nomeArquivoProdutividade(mes, 'xlsx')).toBe(
      'servicos-realizados_2026-11-01_a_2026-11-30.xlsx',
    )
  })
})

describe('agrupamentos', () => {
  const resumo = resumirProdutividade(LINHAS)

  it('por profissional: total, serviços concluídos e frequência de cada serviço', () => {
    expect(
      resumo.porProfissional.map((p) => [
        p.profissional.nome_completo,
        p.quantidade,
        p.servicos.map((s) => [s.servico.nome, s.quantidade]),
      ]),
    ).toEqual([
      [
        'Camila Duarte',
        3,
        [
          ['Substituição de cabo de rede', 2],
          ['Atualização de drivers', 1],
        ],
      ],
      [
        'Bruno Santos',
        2,
        [
          ['Ajuste de configuração de proxy', 1],
          ['Reconfiguração de cliente VPN', 1],
        ],
      ],
    ])
  })

  it('por Grupo de serviços: total, distribuição e serviços mais frequentes', () => {
    expect(resumo.total).toBe(5)
    expect(resumo.porGrupo.map((g) => [g.grupo?.nome ?? null, g.quantidade, g.percentual])).toEqual(
      [
        ['Redes e conectividade', 3, 60],
        ['Estações de trabalho e periféricos', 1, 20],
        [null, 1, 20],
      ],
    )
    expect(resumo.maisFrequentes.map((s) => [s.servico.nome, s.quantidade])[0]).toEqual([
      'Substituição de cabo de rede',
      2,
    ])
    expect(resumo.maisFrequentes.reduce((soma, s) => soma + s.quantidade, 0)).toBe(5)
  })

  it('tabelas de exportação preservam a organização e os totais', () => {
    const [profissional, grupos, frequentes] = tabelasProdutividade(resumo)
    expect(profissional.linhas).toContainEqual([
      'Camila Duarte',
      'Atualização de drivers (inativo)',
      'Estações de trabalho e periféricos (inativo)',
      1,
    ])
    expect(profissional.linhas).toContainEqual(['Total de Camila Duarte', '', '', 3])
    expect(grupos.linhas).toEqual([
      ['Redes e conectividade', 3, '60,0%'],
      ['Estações de trabalho e periféricos (inativo)', 1, '20,0%'],
      ['Pendente de classificação', 1, '20,0%'],
    ])
    expect(grupos.total).toEqual(['Total do período', 5, '100,0%'])
    expect(frequentes.total).toEqual(['Total do período', '', 5])
  })
})

describe('exportação', () => {
  const resumo = resumirProdutividade(LINHAS)
  const intervalo = intervaloDoPeriodo('este-mes', {}, AGORA)

  it('gera PDF com período, escopo, agrupamentos e totais', () => {
    const texto = textoDoPdf(pdfProdutividade(resumo, intervalo, 'Toda a organização'))
    expect(texto.startsWith('%PDF-1.4')).toBe(true)
    expect(texto.trimEnd().endsWith('%%EOF')).toBe(true)
    for (const trecho of [
      'Período: 01/12/2026 a 04/12/2026',
      'Escopo: Toda a organização',
      'Serviços concluídos: 5',
      'Por profissional',
      'Por Grupo de serviços',
      'Serviços mais frequentes',
      'Total de Camila Duarte',
      'Substituição de cabo de rede',
      '60,0%',
    ]) {
      // Texto em WinAnsi: acentos em Latin-1, travessão em 0x97.
      expect(texto).toContain(`(${trecho})`)
    }
    expect(texto).toContain('/BaseFont /Helvetica')
  })

  it('gera Excel com uma aba por agrupamento e os mesmos números', () => {
    const arquivos = lerZipSemCompressao(xlsxProdutividade(resumo, intervalo, 'Toda a organização'))
    expect(Object.keys(arquivos)).toEqual(
      expect.arrayContaining([
        '[Content_Types].xml',
        'xl/workbook.xml',
        'xl/worksheets/sheet1.xml',
        'xl/worksheets/sheet4.xml',
      ]),
    )
    expect(arquivos['xl/workbook.xml']).toContain('name="Por Grupo de serviços"')
    expect(arquivos['xl/worksheets/sheet1.xml']).toContain('Período: 01/12/2026 a 04/12/2026')
    const grupos = arquivos['xl/worksheets/sheet3.xml']
    expect(grupos).toContain('<t xml:space="preserve">Redes e conectividade</t>')
    expect(grupos).toContain('<v>3</v>')
    expect(grupos).toContain('60,0%')
    expect(arquivos['xl/worksheets/sheet2.xml']).toContain('Total de Camila Duarte')
  })
})
