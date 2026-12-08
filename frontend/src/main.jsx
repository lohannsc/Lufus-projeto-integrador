import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/index.css'
import App from '@/App.jsx'

// MSW atende apenas os módulos de negócio legados; autenticação e PostgREST são reais.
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
