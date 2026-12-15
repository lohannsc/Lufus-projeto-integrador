import { Navigate, useParams } from 'react-router'
import { caminhoPerfilAdmin } from '@/app/paths'

/** Links salvos de /administracao/perfis/:idPerfil/permissoes. */
export default function PerfilRedirect() {
  return <Navigate to={caminhoPerfilAdmin(useParams().idPerfil)} replace />
}
