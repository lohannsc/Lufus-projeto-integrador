/*
 * Geração de planilhas Excel (.xlsx, Office Open XML) no navegador, sem
 * dependências: pacote ZIP sem compressão (método "stored") com as partes
 * mínimas do SpreadsheetML. Textos como inline strings; números como valores.
 */

const encoder = new TextEncoder()

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

export function crc32(bytes) {
  let crc = 0xffffffff
  for (const byte of bytes) crc = TABELA_CRC[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/** Pacote ZIP sem compressão: [{ nome, conteudo: string }] → Uint8Array. */
export function zipSemCompressao(arquivos) {
  const partes = []
  const central = []
  let deslocamento = 0
  for (const arquivo of arquivos) {
    const nome = encoder.encode(arquivo.nome)
    const dados = encoder.encode(arquivo.conteudo)
    const crc = crc32(dados)

    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(6, 0x0800, true) // nomes em UTF-8
    local.setUint32(14, crc, true)
    local.setUint32(18, dados.length, true)
    local.setUint32(22, dados.length, true)
    local.setUint16(26, nome.length, true)
    partes.push(new Uint8Array(local.buffer), nome, dados)

    const entrada = new DataView(new ArrayBuffer(46))
    entrada.setUint32(0, 0x02014b50, true)
    entrada.setUint16(4, 20, true)
    entrada.setUint16(6, 20, true)
    entrada.setUint16(8, 0x0800, true)
    entrada.setUint32(16, crc, true)
    entrada.setUint32(20, dados.length, true)
    entrada.setUint32(24, dados.length, true)
    entrada.setUint16(28, nome.length, true)
    entrada.setUint32(42, deslocamento, true)
    central.push(new Uint8Array(entrada.buffer), nome)

    deslocamento += 30 + nome.length + dados.length
  }
  const tamanhoCentral = central.reduce((soma, p) => soma + p.length, 0)
  const fim = new DataView(new ArrayBuffer(22))
  fim.setUint32(0, 0x06054b50, true)
  fim.setUint16(8, arquivos.length, true)
  fim.setUint16(10, arquivos.length, true)
  fim.setUint32(12, tamanhoCentral, true)
  fim.setUint32(16, deslocamento, true)

  const todas = [...partes, ...central, new Uint8Array(fim.buffer)]
  const saida = new Uint8Array(todas.reduce((soma, p) => soma + p.length, 0))
  let posicao = 0
  for (const parte of todas) {
    saida.set(parte, posicao)
    posicao += parte.length
  }
  return saida
}

const escaparXml = (texto) =>
  String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')

function coluna(indice) {
  let nome = ''
  for (let n = indice + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    nome = String.fromCharCode(65 + ((n - 1) % 26)) + nome
  }
  return nome
}

/** Nome de aba válido no Excel: até 31 caracteres, sem : \ / ? * [ ]. */
const nomeDeAba = (nome) => nome.replace(/[:\\/?*[\]]/g, ' ').slice(0, 31)

function planilhaXml(linhas, negrito) {
  const conteudo = linhas
    .map((linha, i) => {
      const estilo = negrito.has(i) ? ' s="1"' : ''
      const celulas = linha
        .map((valor, j) => {
          const ref = `${coluna(j)}${i + 1}`
          if (valor == null || valor === '') return `<c r="${ref}"${estilo}/>`
          if (typeof valor === 'number') return `<c r="${ref}"${estilo}><v>${valor}</v></c>`
          return `<c r="${ref}" t="inlineStr"${estilo}><is><t xml:space="preserve">${escaparXml(valor)}</t></is></c>`
        })
        .join('')
      return `<row r="${i + 1}">${celulas}</row>`
    })
    .join('')
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${conteudo}</sheetData></worksheet>`
}

/**
 * Planilha .xlsx: [{ nome, linhas: [[texto | número]], negrito?: [índices] }].
 * Devolve os bytes do arquivo.
 */
export function gerarXlsx(abas) {
  const ns = 'http://schemas.openxmlformats.org'
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const arquivos = [
    {
      nome: '[Content_Types].xml',
      conteudo: `${xml}<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${abas
        .map(
          (_, i) =>
            `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
        )
        .join('')}</Types>`,
    },
    {
      nome: '_rels/.rels',
      conteudo: `${xml}<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      nome: 'xl/workbook.xml',
      conteudo: `${xml}<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets>${abas
        .map(
          (aba, i) =>
            `<sheet name="${escaparXml(nomeDeAba(aba.nome))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`,
        )
        .join('')}</sheets></workbook>`,
    },
    {
      nome: 'xl/_rels/workbook.xml.rels',
      conteudo: `${xml}<Relationships xmlns="${ns}/package/2006/relationships">${abas
        .map(
          (_, i) =>
            `<Relationship Id="rId${i + 1}" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
        )
        .join(
          '',
        )}<Relationship Id="rId${abas.length + 1}" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    {
      nome: 'xl/styles.xml',
      conteudo: `${xml}<styleSheet xmlns="${ns}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`,
    },
    ...abas.map((aba, i) => ({
      nome: `xl/worksheets/sheet${i + 1}.xml`,
      conteudo: planilhaXml(aba.linhas, new Set(aba.negrito ?? [])),
    })),
  ]
  return zipSemCompressao(arquivos)
}

/** Leitura de um ZIP sem compressão (usada nos testes): nome → texto. */
export function lerZipSemCompressao(bytes) {
  const visao = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const decoder = new TextDecoder()
  const arquivos = {}
  let posicao = 0
  while (visao.getUint32(posicao, true) === 0x04034b50) {
    const tamanho = visao.getUint32(posicao + 18, true)
    const tamanhoNome = visao.getUint16(posicao + 26, true)
    const inicio = posicao + 30
    const nome = decoder.decode(bytes.subarray(inicio, inicio + tamanhoNome))
    arquivos[nome] = decoder.decode(
      bytes.subarray(inicio + tamanhoNome, inicio + tamanhoNome + tamanho),
    )
    posicao = inicio + tamanhoNome + tamanho
  }
  return arquivos
}
