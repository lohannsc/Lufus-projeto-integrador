import { lazy, Suspense } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'

// Carregada apenas em desenvolvimento; fica fora do build de produção.
const DevToolbar = import.meta.env.DEV ? lazy(() => import('./dev/DevToolbar')) : null

/** Raiz de todas as rotas: restauração de rolagem e ferramenta de desenvolvimento. */
export default function RootLayout() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
      {DevToolbar && (
        <Suspense fallback={null}>
          <DevToolbar />
        </Suspense>
      )}
    </>
  )
}
