import { configure } from '@testing-library/react'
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

// A primeira renderização de cada arquivo pode passar do limite padrão (1 s)
// quando a suíte completa ocupa a máquina: espera maior, mesmas asserções.
configure({ asyncUtilTimeout: 3000 })
