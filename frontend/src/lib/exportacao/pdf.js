/*
 * Geração de PDF de texto no navegador, sem dependências: páginas A4 com as
 * fontes padrão Helvetica e Helvetica-Bold (WinAnsiEncoding), títulos,
 * parágrafos e tabelas simples. Conteúdo não comprimido.
 */

const LARGURA = 595
const ALTURA = 842
const MARGEM = 48

/** Caracteres fora do Latin-1 com posição no WinAnsiEncoding. */
const WIN_ANSI = {
  '—': 0x97,
  '–': 0x96,
  '…': 0x85,
  '•': 0x95,
  '‘': 0x91,
  '’': 0x92,
  '“': 0x93,
  '”': 0x94,
  '€': 0x80,
}

function paraWinAnsi(texto) {
  let saida = ''
  for (const ch of String(texto)) {
    const codigo = ch.charCodeAt(0)
    if (WIN_ANSI[ch]) saida += String.fromCharCode(WIN_ANSI[ch])
    else if (codigo >= 0x20 && codigo <= 0xff && !(codigo >= 0x7f && codigo < 0xa0)) saida += ch
    else saida += '?'
  }
  return saida
}

const escaparPdf = (texto) =>
  paraWinAnsi(texto).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')

/** Largura aproximada da Helvetica (média de 0,52 em do corpo). */
const larguraDe = (texto, tamanho) => String(texto).length * tamanho * 0.52

function cortar(texto, largura, tamanho) {
  const valor = String(texto)
  if (larguraDe(valor, tamanho) <= largura) return valor
  const caber = Math.max(1, Math.floor(largura / (tamanho * 0.52)) - 1)
  return `${valor.slice(0, caber)}…`
}

/**
 * Documento: lista de blocos
 * - { tipo: 'titulo', texto } | { tipo: 'subtitulo', texto } | { tipo: 'texto', texto }
 * - { tipo: 'tabela', cabecalho: [..], linhas: [[..]], total?: [..], larguras: [frações] }
 * Devolve os bytes do arquivo PDF.
 */
export function gerarPdf(blocos) {
  const paginas = [[]]
  let y = ALTURA - MARGEM
  const util = LARGURA - 2 * MARGEM

  const novaPagina = () => {
    paginas.push([])
    y = ALTURA - MARGEM
  }
  const garantir = (altura) => {
    if (y - altura < MARGEM) novaPagina()
  }
  const escrever = (texto, x, tamanho, negrito = false) => {
    paginas
      .at(-1)
      .push(
        `BT /${negrito ? 'F2' : 'F1'} ${tamanho} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${escaparPdf(texto)}) Tj ET`,
      )
  }
  const linhaHorizontal = () => {
    paginas
      .at(-1)
      .push(
        `0.75 G ${MARGEM} ${(y - 4).toFixed(1)} m ${LARGURA - MARGEM} ${(y - 4).toFixed(1)} l S 0 G`,
      )
  }

  for (const bloco of blocos) {
    if (bloco.tipo === 'titulo') {
      garantir(28)
      escrever(cortar(bloco.texto, util, 16), MARGEM, 16, true)
      y -= 26
    } else if (bloco.tipo === 'subtitulo') {
      garantir(40)
      y -= 8
      escrever(cortar(bloco.texto, util, 12), MARGEM, 12, true)
      y -= 20
    } else if (bloco.tipo === 'texto') {
      garantir(16)
      escrever(cortar(bloco.texto, util, 10), MARGEM, 10)
      y -= 15
    } else if (bloco.tipo === 'tabela') {
      const xs = []
      let x = MARGEM
      for (const fracao of bloco.larguras) {
        xs.push(x)
        x += fracao * util
      }
      const linha = (valores, negrito) => {
        garantir(16)
        valores.forEach((valor, i) => {
          const largura = bloco.larguras[i] * util - 6
          escrever(cortar(valor ?? '', largura, 9), xs[i], 9, negrito)
        })
        y -= 15
      }
      linha(bloco.cabecalho, true)
      linhaHorizontal()
      y -= 2
      if (!bloco.linhas.length) linha(['Nenhum registro no período.'], false)
      for (const valores of bloco.linhas) linha(valores, false)
      if (bloco.total) {
        linhaHorizontal()
        y -= 2
        linha(bloco.total, true)
      }
      y -= 8
    }
  }

  // Objetos: 1 catálogo, 2 páginas, 3 e 4 fontes, depois página + conteúdo.
  const objetos = []
  const kids = paginas.map((_, i) => `${5 + i * 2} 0 R`).join(' ')
  objetos.push('<< /Type /Catalog /Pages 2 0 R >>')
  objetos.push(`<< /Type /Pages /Kids [${kids}] /Count ${paginas.length} >>`)
  objetos.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  objetos.push(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  )
  paginas.forEach((comandos, i) => {
    const total = paginas.length > 1 ? `Página ${i + 1} de ${paginas.length}` : ''
    const rodape = total
      ? `BT /F1 8 Tf ${LARGURA - MARGEM - larguraDe(total, 8)} 28 Td (${escaparPdf(total)}) Tj ET`
      : ''
    const conteudo = [...comandos, rodape].filter(Boolean).join('\n')
    objetos.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGURA} ${ALTURA}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
    )
    objetos.push(`<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`)
  })

  // Todos os caracteres estão no intervalo 0–255: um caractere = um byte.
  let arquivo = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'
  const posicoes = []
  objetos.forEach((objeto, i) => {
    posicoes.push(arquivo.length)
    arquivo += `${i + 1} 0 obj\n${objeto}\nendobj\n`
  })
  const xref = arquivo.length
  arquivo += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
  arquivo += posicoes.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')
  arquivo += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`

  const bytes = new Uint8Array(arquivo.length)
  for (let i = 0; i < arquivo.length; i += 1) bytes[i] = arquivo.charCodeAt(i)
  return bytes
}

/** Texto do PDF em Latin-1 (usado nos testes para conferir o conteúdo). */
export const textoDoPdf = (bytes) => Array.from(bytes, (b) => String.fromCharCode(b)).join('')
