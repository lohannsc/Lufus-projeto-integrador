import { useRef, useState } from 'react'
import Button from '@/components/ui/Button'
import { FieldError } from '@/components/ui/Field'
import { useToast } from '@/components/ui/toast-context'
import { AVATAR_TIPOS, prepararAvatar } from '@/lib/avatar'
import { useAtualizarMeuPerfil } from '@/services/queries'

/**
 * Alteração da própria foto de perfil (PATCH /sessao/perfil, serviço da
 * Etapa 4): botão, seleção do arquivo (PNG ou JPEG, até 2 MB) e erro.
 * Usada em Meu Perfil e em Configurações → Conta e segurança.
 */
export default function AlterarFotoPerfil() {
  const toast = useToast()
  const atualizar = useAtualizarMeuPerfil()
  const fileInput = useRef(null)
  const [erroFoto, setErroFoto] = useState(null)
  const [enviandoFoto, setEnviandoFoto] = useState(false)

  async function trocarFoto(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    setErroFoto(null)
    setEnviandoFoto(true)
    try {
      await atualizar.mutateAsync({ avatar: await prepararAvatar(file) })
      toast('Foto de perfil atualizada.')
    } catch (error) {
      setErroFoto(error.message)
    } finally {
      setEnviandoFoto(false)
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        className="self-start px-3 py-1 text-label-sm"
        loading={enviandoFoto}
        onClick={() => fileInput.current?.click()}
      >
        Alterar foto de perfil
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept={AVATAR_TIPOS.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-label="Selecionar foto de perfil"
        onChange={trocarFoto}
      />
      {erroFoto && <FieldError>{erroFoto}</FieldError>}
    </>
  )
}
