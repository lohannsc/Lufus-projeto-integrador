import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/index.css'
import App from '@/App.jsx'

/*
 * Sem backend nesta fase (Espec. §2): a API é simulada pelo MSW em todos os
 * ambientes. Para usar uma API real, defina VITE_API_MOCK=false e VITE_API_URL.
 */
async function prepareApi() {
  if (import.meta.env.VITE_API_MOCK === 'false') return
  const { startMockApi } = await import('@/mocks/browser')
  await startMockApi()
}

prepareApi().then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
