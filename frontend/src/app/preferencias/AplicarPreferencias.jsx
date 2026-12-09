import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import {
  PREFERENCIAS_PADRAO,
  aplicarNoDocumento,
  consumirEntrada,
  destinoPaginaInicial,
  usePreferencias,
} from './preferencias'

/**
 * Aplica as preferências de acessibilidade do usuário autenticado em toda a
 * interface; sem sessão, volta ao padrão (telas de autenticação e sistema).
 */
export default function AplicarPreferencias() {
  const { user } = useSession()
  const [preferencias] = usePreferencias(user?.id)

  useEffect(() => {
    aplicarNoDocumento(user ? preferencias : PREFERENCIAS_PADRAO)
  }, [user, preferencias])

  return null
}

/**
 * Página inicial preferida: na primeira tela interna após a entrada, se ela
 * for a raiz (Visão Geral), abre a página escolhida em Configurações.
 * Links diretos para outras páginas são respeitados.
 */
export function AplicarPaginaInicial() {
  const { user } = useSession()
  const [preferencias] = usePreferencias(user?.id)
  const { pathname } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!user || !consumirEntrada(user.id) || pathname !== PATHS.visaoGeral) return
    const destino = destinoPaginaInicial(user, preferencias.paginaInicial)
    if (destino !== PATHS.visaoGeral) navigate(destino, { replace: true })
  }, [user, preferencias.paginaInicial, pathname, navigate])

  return null
}
