export const TIPO_PDF = 'application/pdf'
export const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/** Oferece os bytes gerados como download no navegador. */
export function baixarArquivo(bytes, nome, tipo) {
  const url = URL.createObjectURL(new Blob([bytes], { type: tipo }))
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
