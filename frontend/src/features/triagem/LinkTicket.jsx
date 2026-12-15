import { Link } from 'react-router'
import { caminhoTicketPara } from '@/app/access'
import { useSession } from '@/app/session/session-context'

/** Código do Ticket com link para os detalhes, na área que o usuário acessa. */
export default function LinkTicket({ ticket, className = 'hover:underline' }) {
  const { user } = useSession()
  return (
    <Link to={caminhoTicketPara(user, ticket.id_ticket)} className={className}>
      {ticket.codigo}
    </Link>
  )
}
