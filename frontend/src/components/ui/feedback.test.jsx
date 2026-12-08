// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'
import SessionProvider from '@/app/session/SessionProvider'
import Alert from '@/components/ui/Alert'
import EmptyState from '@/components/ui/EmptyState'
import Field, { FieldError } from '@/components/ui/Field'
import ToastProvider from '@/components/ui/ToastProvider'
import { TOAST_DURATIONS, useToast } from '@/components/ui/toast-context'
import { AguardarConsultas, ErroOperacao } from '@/features/triagem/componentes'
import { U } from '@/test/fixtures'

/*
 * Padronização de feedback: notificações (toast), alertas inline, erros de
 * validação, falha de carregamento e telas de sistema.
 */

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function Disparar({ mensagem, tone }) {
  const toast = useToast()
  return <button onClick={() => toast(mensagem, tone ? { tone } : undefined)}>disparar</button>
}

function renderToast(props) {
  render(
    <ToastProvider>
      <Disparar {...props} />
    </ToastProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'disparar' }))
}

const regiaoEducada = () => screen.getByRole('status')
const regiaoAssertiva = () => document.querySelector('[aria-live="assertive"]')

describe('notificações (toast)', () => {
  it.each([
    ['success', 'check_circle', 'text-dark-success', 'Sucesso'],
    ['info', 'info', 'text-dark-info', 'Informação'],
  ])('%s: ícone e cor semântica, anúncio educado', (tone, icone, cor, rotulo) => {
    renderToast({ mensagem: 'Mensagem de teste.', tone })
    const pill = within(regiaoEducada()).getByText('Mensagem de teste.').parentElement
    expect(pill.dataset.tone).toBe(tone)
    const icon = pill.querySelector('.material-symbols-outlined')
    expect(icon.textContent).toBe(icone)
    expect(icon.className).toContain(cor)
    expect(icon.getAttribute('aria-hidden')).toBe('true')
    expect(within(pill).getByText(`${rotulo}:`).className).toContain('sr-only')
    expect(regiaoAssertiva().textContent).toBe('')
  })

  it.each([
    ['error', 'error', 'text-dark-error', 'Erro'],
    ['warning', 'warning', 'text-dark-warning', 'Atenção'],
  ])('%s: ícone e cor semântica, anúncio imediato', (tone, icone, cor, rotulo) => {
    renderToast({ mensagem: 'Falhou.', tone })
    const pill = within(regiaoAssertiva()).getByText('Falhou.').parentElement
    expect(pill.querySelector('.material-symbols-outlined').textContent).toBe(icone)
    expect(pill.querySelector('.material-symbols-outlined').className).toContain(cor)
    expect(within(pill).getByText(`${rotulo}:`)).toBeTruthy()
    expect(regiaoEducada().textContent).toBe('')
  })

  it('sem cores decorativas da marca indicando estado', () => {
    for (const tone of ['success', 'error', 'warning', 'info']) {
      renderToast({ mensagem: `m-${tone}`, tone })
      const pill = screen.getByText(`m-${tone}`).parentElement
      expect(pill.innerHTML).not.toMatch(/eclipse-(teal|coral|amber)/)
      cleanup()
    }
  })

  it('tom desconhecido usa sucesso; padrão é sucesso', () => {
    renderToast({ mensagem: 'Sem tom.' })
    expect(screen.getByText('Sem tom.').parentElement.dataset.tone).toBe('success')
    cleanup()
    renderToast({ mensagem: 'Tom inválido.', tone: 'roxo' })
    expect(screen.getByText('Tom inválido.').parentElement.dataset.tone).toBe('success')
  })

  it('duração por estado: erro permanece mais que sucesso', () => {
    vi.useFakeTimers()
    expect(TOAST_DURATIONS.error).toBeGreaterThan(TOAST_DURATIONS.success)
    expect(TOAST_DURATIONS.warning).toBeGreaterThan(TOAST_DURATIONS.success)

    renderToast({ mensagem: 'Salvo.' })
    act(() => vi.advanceTimersByTime(TOAST_DURATIONS.success))
    expect(screen.queryByText('Salvo.')).toBeNull()
    cleanup()

    renderToast({ mensagem: 'Erro ao salvar.', tone: 'error' })
    act(() => vi.advanceTimersByTime(TOAST_DURATIONS.success))
    expect(screen.getByText('Erro ao salvar.')).toBeTruthy()
    act(() => vi.advanceTimersByTime(TOAST_DURATIONS.error - TOAST_DURATIONS.success))
    expect(screen.queryByText('Erro ao salvar.')).toBeNull()
  })

  it('pausa com o ponteiro ou o foco e pode ser dispensada pelo teclado', () => {
    vi.useFakeTimers()
    renderToast({ mensagem: 'Erro importante.', tone: 'error' })
    const pill = screen.getByText('Erro importante.').parentElement
    fireEvent.mouseEnter(pill)
    act(() => vi.advanceTimersByTime(TOAST_DURATIONS.error * 2))
    expect(screen.getByText('Erro importante.')).toBeTruthy()
    fireEvent.mouseLeave(pill)
    act(() => vi.advanceTimersByTime(TOAST_DURATIONS.error))
    expect(screen.queryByText('Erro importante.')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'disparar' }))
    const fechar = screen.getByRole('button', { name: 'Fechar notificação' })
    fireEvent.focus(fechar)
    act(() => vi.advanceTimersByTime(TOAST_DURATIONS.error * 2))
    expect(screen.getByText('Erro importante.')).toBeTruthy()
    fireEvent.click(fechar)
    expect(screen.queryByText('Erro importante.')).toBeNull()
  })
})

describe('alertas inline e validação', () => {
  it('Alert: papel conforme o estado, ícone fora do texto anunciado', () => {
    render(
      <>
        <Alert tone="error">Falha ao salvar.</Alert>
        <Alert tone="warning">Atenção.</Alert>
        <Alert tone="success">Salvo.</Alert>
        <Alert tone="info" title="Dica">
          Texto.
        </Alert>
      </>,
    )
    expect(screen.getAllByRole('alert').map((a) => a.textContent)).toEqual([
      'Falha ao salvar.',
      'Atenção.',
    ])
    expect(screen.getAllByRole('status').map((a) => a.textContent)).toEqual([
      'Salvo.',
      'DicaTexto.',
    ])
    const icones = [...document.querySelectorAll('[data-tone] > .material-symbols-outlined')]
    expect(icones.map((i) => i.textContent)).toEqual(['error', 'warning', 'check_circle', 'info'])
    expect(icones.map((i) => i.className.match(/text-light-[a-z]+/)[0])).toEqual([
      'text-light-error',
      'text-light-warning',
      'text-light-success',
      'text-light-info',
    ])
  })

  it('ErroOperacao usa o alerta de erro, com a mensagem específica da API', () => {
    const { rerender } = render(<ErroOperacao error={new Error('Limite da equipe atingido.')} />)
    const alerta = screen.getByRole('alert')
    expect(alerta.textContent).toBe('Limite da equipe atingido.')
    expect(alerta.parentElement.dataset.tone).toBe('error')
    rerender(<ErroOperacao error={{}} />)
    expect(screen.getByRole('alert').textContent).toBe('Não foi possível concluir a operação.')
    rerender(<ErroOperacao error={null} />)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('erro de validação do Field: texto anunciado, ícone de erro e vínculo com o campo', () => {
    render(
      <Field label="Parecer" error="Informe a justificativa.">
        {({ id, describedBy, invalid }) => (
          <input id={id} aria-describedby={describedBy} aria-invalid={invalid} />
        )}
      </Field>,
    )
    const alerta = screen.getByRole('alert')
    expect(alerta.textContent).toBe('Informe a justificativa.')
    expect(screen.getByLabelText('Parecer').getAttribute('aria-describedby')).toBe(alerta.id)
    expect(alerta.previousSibling.textContent).toBe('error')
    expect(alerta.parentElement.className).toContain('text-light-error')
  })

  it('FieldError fora de um campo (ex.: período inválido)', () => {
    render(<FieldError>A data inicial deve ser anterior ou igual à data final.</FieldError>)
    expect(screen.getByRole('alert').textContent).toBe(
      'A data inicial deve ser anterior ou igual à data final.',
    )
  })
})

describe('falha de carregamento', () => {
  it('estado de erro anunciado, com a mensagem da API e nova tentativa', () => {
    const refetch = vi.fn()
    render(
      <ToastProvider>
        <AguardarConsultas
          queries={[
            { isError: false, isPending: false },
            { isError: true, error: new Error('Sem permissão para consultar.'), refetch },
          ]}
          titulo="Não foi possível carregar os usuários"
          carregando="Carregando"
        >
          {() => <p>conteúdo</p>}
        </AguardarConsultas>
      </ToastProvider>,
    )
    const alerta = screen.getByRole('alert')
    expect(alerta.textContent).toBe(
      'Não foi possível carregar os usuáriosSem permissão para consultar.',
    )
    expect(screen.queryByText('conteúdo')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('EmptyState: tom neutro por padrão; tom de erro no ícone', () => {
    render(<EmptyState title="Vazio" />)
    expect(document.querySelector('[aria-hidden="true"]').className).toContain('text-light-primary')
    expect(screen.queryByRole('alert')).toBeNull()
    cleanup()
    render(<EmptyState icon="error" tone="error" role="alert" title="Falha" />)
    expect(document.querySelector('[aria-hidden="true"]').className).toContain('text-light-error')
    expect(screen.getByRole('alert').textContent).toBe('Falha')
  })
})

describe('telas de sistema', () => {
  const STORAGE = 'lufus.demo.session'
  function renderRotas(rotas, path) {
    const router = createMemoryRouter(rotas, { initialEntries: [path] })
    render(
      <QueryClientProvider client={createQueryClient()}>
        <SessionProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </SessionProvider>
      </QueryClientProvider>,
    )
    return router
  }
  const h1 = (name) => screen.findByRole('heading', { level: 1, name })

  beforeEach(() => {
    window.scrollTo = () => {}
    sessionStorage.clear()
  })

  it('página não encontrada: identificação, orientação e ação de retorno', async () => {
    sessionStorage.setItem(STORAGE, JSON.stringify({ status: 'active', userId: U.camila }))
    const router = renderRotas(routes, '/rota-inexistente')
    await h1('Página não encontrada')
    expect(screen.getByText('Erro 404')).toBeTruthy()
    expect(screen.getByText(/Retorne à página inicial/)).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: 'Ir para a página inicial' }))
    expect(await h1('Visão Geral — Atendente Técnico')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/')
  })

  it('acesso negado: sem detalhes da área pedida e com retorno a uma área acessível', async () => {
    sessionStorage.setItem(STORAGE, JSON.stringify({ status: 'active', userId: U.beatriz }))
    const router = renderRotas(routes, '/administracao/auditoria')
    await h1('Acesso negado')
    const tela = screen.getByRole('region', { name: 'Acesso negado' })
    // Não revela a área pedida (a frase do protótipo cita "a administração" de forma genérica).
    expect(tela.textContent).not.toMatch(/auditoria|\/administracao/i)
    expect(screen.getByRole('link', { name: 'Sair da página' })).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: 'Voltar para a Visão Geral' }))
    expect(await h1('Visão Geral')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/')
  })

  it('sessão encerrada: orientação e retorno ao login, como antes', async () => {
    sessionStorage.setItem(STORAGE, JSON.stringify({ status: 'expired', userId: U.camila }))
    const router = renderRotas(routes, '/demandas')
    await h1('Sua sessão expirou')
    expect(screen.getByText('Sessão encerrada')).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: 'Voltar para o login' }))
    expect(await h1('Login')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('erro inesperado: tela de sistema em português, sem detalhes técnicos', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    function Quebra() {
      throw new Error('detalhe técnico interno')
    }
    const raiz = routes[0]
    renderRotas([{ ...raiz, children: [{ path: '/', element: <Quebra /> }] }], '/')
    await h1('Algo deu errado')
    expect(screen.getByText('Não foi possível exibir esta página')).toBeTruthy()
    expect(document.body.textContent).not.toContain('detalhe técnico interno')
    expect(screen.getByRole('button', { name: 'Ir para a página inicial' })).toBeTruthy()
  })
})
