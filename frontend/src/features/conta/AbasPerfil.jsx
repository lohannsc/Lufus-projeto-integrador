import { Link, useSearchParams } from 'react-router'
import { Tab, TabList } from '@/components/ui/Tabs'
import { useSession } from '@/app/session/session-context'
import { abaAtual, abasDoPerfil } from './perfilIndicadores'

/** Abas "Meu Perfil | Estatísticas | Histórico", no topo do conteúdo. */
export default function AbasPerfil() {
  const { user } = useSession()
  const [params] = useSearchParams()
  const atual = abaAtual(user, params)
  return (
    <TabList label="Seções do perfil">
      {abasDoPerfil(user).map(({ valor, rotulo, icone }) => (
        <Tab
          key={valor}
          as={Link}
          to={{ search: valor === 'perfil' ? '' : `?aba=${valor}` }}
          icon={icone}
          active={valor === atual}
        >
          {rotulo}
        </Tab>
      ))}
    </TabList>
  )
}
