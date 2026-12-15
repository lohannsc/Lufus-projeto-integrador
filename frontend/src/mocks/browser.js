import { setupWorker } from 'msw/browser'
import { enablePersistence } from './db'
import { handlers } from './handlers'

/**
 * Inicia o Mock Service Worker no navegador. As requisições a /api são
 * respondidas pelos handlers; as demais seguem normalmente.
 */
export async function startMockApi() {
  enablePersistence(window.sessionStorage)
  const worker = setupWorker(...handlers)
  await worker.start({
    onUnhandledRequest: 'bypass',
    onUnhandledFrame: 'bypass',
    quiet: !import.meta.env.DEV,
  })
}
