import { PATHS } from '@/app/paths'

/*
 * Retorno da tela Alterar senha conforme a origem do acesso: Configurações
 * informa a origem no estado da navegação (`state.origem`); sem origem
 * informada — acesso por Meu Perfil ou pela URL —, o retorno é Meu Perfil.
 * O estado acompanha a entrada do histórico, então o retorno se mantém ao
 * recarregar a página.
 */
export const ORIGEM_CONFIGURACOES = 'configuracoes'

const RETORNOS = {
  [ORIGEM_CONFIGURACOES]: { label: 'Configurações', to: PATHS.configuracoes },
}
const PADRAO = { label: 'Meu Perfil', to: PATHS.meuPerfil }

export function retornoAlterarSenha(location) {
  return RETORNOS[location?.state?.origem] ?? PADRAO
}
