// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { canAccessArea } from '@/app/access'
import { createQueryClient } from '@/app/queryClient'
import { getDb } from '@/mocks/db'
import { useAssumirDemanda, useDemandas } from '@/services/queries'
import { U } from '@/test/fixtures'
import SessionProvider from './SessionProvider'
import { useSession } from './session-context'

/*
 * Integração entre componentes, estado compartilhado, serviços e mocks:
 * a sessão carrega o usuário pela API e duas partes da tela que exibem a
 * mesma Demanda permanecem coerentes após uma alteração.
 */

function renderApp(children) {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <SessionProvider>{children}</SessionProvider>
    </QueryClientProvider>,
  )
}

function SessionInfo() {
  const { status, user, signIn, signOut } = useSession()
  return (
    <div>
      <p data-testid="status">{status}</p>
      {user && (
        <p data-testid="user">
          {user.name} | {user.subtitle} | {user.visao} |{' '}
          {['triagem', 'demandas', 'administracao'].filter((a) => canAccessArea(user, a)).join(',')}
        </p>
      )}
      <button onClick={() => signIn(U.camila)}>entrar camila</button>
      <button onClick={() => signIn(U.beatriz)}>entrar beatriz</button>
      <button onClick={() => signIn(U.renata)}>entrar renata</button>
      <button onClick={signOut}>sair</button>
    </div>
  )
}

const ATIVAS = ['em-atendimento', 'aguardando-validacao', 'em-revisao']

function MinhaFila() {
  const { data } = useDemandas({ responsavel: 'eu', status: ATIVAS })
  return <p data-testid="minha-fila">{data ? data.length : '...'}</p>
}

function FilaDaEquipe() {
  const { data } = useDemandas({ equipe: 3, status: ['pendente'] })
  const assumir = useAssumirDemanda()
  if (!data) return null
  return (
    <ul>
      {data.map((d) => (
        <li key={d.id_demanda}>
          {d.codigo}
          <button onClick={() => assumir.mutate(d.id_demanda)}>assumir {d.codigo}</button>
        </li>
      ))}
      {assumir.error && <li role="alert">{assumir.error.message}</li>}
    </ul>
  )
}

function Fila() {
  const { user } = useSession()
  return user ? (
    <>
      <MinhaFila />
      <FilaDaEquipe />
    </>
  ) : null
}

beforeEach(() => sessionStorage.clear())
afterEach(cleanup)

describe('sessão integrada à camada de dados', () => {
  it('carrega o usuário pela API e deriva visão, rótulo e áreas acessíveis', async () => {
    renderApp(<SessionInfo />)
    expect(screen.getByTestId('status').textContent).toBe('signed-out')

    fireEvent.click(screen.getByText('entrar camila'))
    await waitFor(() =>
      expect(screen.getByTestId('user').textContent).toBe(
        'Camila Duarte | Atendente Técnico | tecnico | triagem,demandas',
      ),
    )

    fireEvent.click(screen.getByText('entrar beatriz'))
    await waitFor(() =>
      expect(screen.getByTestId('user').textContent).toBe(
        'Beatriz Costa | Sem alocação operacional | nao-atribuido | ',
      ),
    )

    fireEvent.click(screen.getByText('entrar renata'))
    await waitFor(() =>
      expect(screen.getByTestId('user').textContent).toContain(
        'administrador | triagem,demandas,administracao',
      ),
    )
    expect(JSON.parse(sessionStorage.getItem('lufus.demo.session'))).toEqual({
      status: 'active',
      userId: U.renata,
    })
  })

  it('encerra a sessão guardada de um usuário inativo', async () => {
    sessionStorage.setItem(
      'lufus.demo.session',
      JSON.stringify({ status: 'active', userId: U.thiago }),
    )
    renderApp(<SessionInfo />)
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('signed-out'))
    expect(screen.queryByTestId('user')).toBeNull()
  })

  it('mantém filas coerentes após uma alteração (cache compartilhado)', async () => {
    sessionStorage.setItem(
      'lufus.demo.session',
      JSON.stringify({ status: 'active', userId: U.camila }),
    )
    renderApp(<Fila />)

    await waitFor(() => expect(screen.getByTestId('minha-fila').textContent).toBe('4'))
    fireEvent.click(await screen.findByText('assumir DM-7818'))

    // A fila pessoal e a fila da Equipe refletem a mesma alteração.
    await waitFor(() => expect(screen.getByTestId('minha-fila').textContent).toBe('5'))
    await waitFor(() => expect(screen.queryByText('DM-7818')).toBeNull())
    const demanda = getDb().demandas.find((d) => d.numero_demanda === 7818)
    expect(demanda.id_usuario_responsavel).toBe(U.camila)
  })

  it('exibe a mensagem de regra devolvida pela API', async () => {
    sessionStorage.setItem(
      'lufus.demo.session',
      JSON.stringify({ status: 'active', userId: U.marina }),
    )
    renderApp(<Fila />)
    fireEvent.click(await screen.findByText('assumir DM-7818'))
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Somente atendentes da Equipe ou o Supervisor podem assumir esta Demanda.',
    )
  })
})
