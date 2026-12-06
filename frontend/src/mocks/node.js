import { setupServer } from 'msw/node'
import { handlers } from './handlers'

/** Servidor MSW para os testes automatizados (Node). */
export const server = setupServer(...handlers)
