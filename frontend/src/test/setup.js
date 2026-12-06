import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { enablePersistence, resetDb, setClock } from '@/mocks/db'
import { server } from '@/mocks/node'
import { setSessionUser } from '@/services/http'
import { AGORA } from './fixtures'

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

beforeEach(() => {
  setClock(() => new Date(AGORA))
  enablePersistence(null)
  resetDb()
  setSessionUser(null)
})

afterEach(() => server.resetHandlers())
afterAll(() => server.close())
