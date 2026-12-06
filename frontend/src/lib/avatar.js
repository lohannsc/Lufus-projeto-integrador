/*
 * Preparação da foto de perfil (protótipo de Meu Perfil: "PNG ou JPG de até
 * 2 MB"). A imagem é reduzida para 256 px antes do envio para caber no
 * armazenamento da demonstração. Sem backend real, a foto não é publicada.
 */
export const AVATAR_TIPOS = ['image/png', 'image/jpeg']
export const AVATAR_TAMANHO_MAX = 2 * 1024 * 1024
const LADO = 256

export class AvatarInvalidoError extends Error {}

export function validarAvatar(file) {
  if (!file || !AVATAR_TIPOS.includes(file.type) || file.size > AVATAR_TAMANHO_MAX) {
    throw new AvatarInvalidoError(
      'Selecione uma imagem PNG ou JPG de até 2 MB para atualizar seu avatar.',
    )
  }
}

/** Valida e converte a imagem em data URL reduzida (recorte quadrado central). */
export async function prepararAvatar(file) {
  validarAvatar(file)
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new AvatarInvalidoError('Não foi possível ler a imagem selecionada.')
  })
  const lado = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = LADO
  canvas.height = LADO
  canvas
    .getContext('2d')
    .drawImage(
      bitmap,
      (bitmap.width - lado) / 2,
      (bitmap.height - lado) / 2,
      lado,
      lado,
      0,
      0,
      LADO,
      LADO,
    )
  bitmap.close?.()
  return canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85)
}
