import { gerarPdf } from '@/lib/exportacao/pdf'
import { gerarXlsx } from '@/lib/exportacao/xlsx'
import { tabelasProdutividade } from './produtividade'

/*
 * Exportação do relatório de produtividade de Serviços realizados (PDF e
 * Excel), aprovada somente para este relatório (Documento Mestre §12.7). Os
 * dados vêm do mesmo resumo exibido na tela, com o período ativo e o escopo.
 */

const TITULO = 'Serviços realizados — Relatório de produtividade'
const LARGURAS = {
  'Por profissional': [0.27, 0.38, 0.25, 0.1],
  'Por Grupo de serviços': [0.5, 0.25, 0.25],
  'Serviços mais frequentes': [0.45, 0.4, 0.15],
}

function cabecalhoDoRelatorio(intervalo, escopo) {
  return [`Período: ${intervalo.rotulo}`, `Escopo: ${escopo}`]
}

export function pdfProdutividade(resumo, intervalo, escopo) {
  return gerarPdf([
    { tipo: 'titulo', texto: TITULO },
    ...cabecalhoDoRelatorio(intervalo, escopo).map((texto) => ({ tipo: 'texto', texto })),
    { tipo: 'texto', texto: `Serviços concluídos: ${resumo.total}` },
    ...tabelasProdutividade(resumo).flatMap((tabela) => [
      { tipo: 'subtitulo', texto: tabela.titulo },
      {
        tipo: 'tabela',
        cabecalho: tabela.cabecalho,
        linhas: tabela.linhas,
        total: tabela.total,
        larguras: LARGURAS[tabela.titulo],
      },
    ]),
  ])
}

export function xlsxProdutividade(resumo, intervalo, escopo) {
  const tabelas = tabelasProdutividade(resumo)
  return gerarXlsx([
    {
      nome: 'Resumo',
      linhas: [
        [TITULO],
        ...cabecalhoDoRelatorio(intervalo, escopo).map((texto) => [texto]),
        ['Serviços concluídos', resumo.total],
      ],
      negrito: [0],
    },
    ...tabelas.map((tabela) => ({
      nome: tabela.titulo,
      linhas: [tabela.cabecalho, ...tabela.linhas, tabela.total],
      negrito: [
        0,
        tabela.linhas.length + 1,
        ...tabela.linhas.flatMap((linha, i) =>
          String(linha[0]).startsWith('Total de ') ? [i + 1] : [],
        ),
      ],
    })),
  ])
}
