// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import ToastProvider from '@/components/ui/ToastProvider'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'
import SessionProvider from '@/app/session/SessionProvider'
import Spinner from '@/components/ui/Spinner'
import { getDb } from '@/mocks/db'
import { U } from '@/test/fixtures'

/*
 * Configurações pessoais (PA-12): acesso pelo atalho de engrenagem, categorias,
 * preferências que produzem efeito real na interface e persistem por usuário,
 * página inicial e foto de perfil pelo serviço existente.
 */

const STORAGE = 'lufus.demo.session'
const html = document.documentElement

function renderApp(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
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

const entrarComo = (userId) =>
  sessionStorage.setItem(STORAGE, JSON.stringify({ status: 'active', userId }))
const heading = (name) => screen.findByRole('heading', { level: 1, name })
const select = (name) => screen.getByRole('combobox', { name })
const opcoes = (name) =>
  within(select(name))
    .getAllByRole('option')
    .map((o) => o.textContent)
/** Nova entrada na plataforma (como após o login), sem desmontar o navegador. */
function novaEntrada(userId) {
  cleanup()
  sessionStorage.clear()
  entrarComo(userId)
}

beforeEach(() => {
  window.scrollTo = () => {}
  sessionStorage.clear()
  localStorage.clear()
  delete html.dataset.tamanhoTexto
  delete html.dataset.reduzirMovimento
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('acesso às Configurações', () => {
  it.each([U.renata, U.helena, U.bruno, U.camila, U.lucas, U.beatriz])(
    'usuário %i: atalho de engrenagem no canto inferior direito leva à página',
    async (id) => {
      entrarComo(id)
      const router = renderApp('/wiki')
      await heading('Wiki')
      const atalho = screen.getByRole('link', { name: 'Configurações' })
      expect(atalho.className).toMatch(/\bfixed\b/)
      expect(atalho.className).toMatch(/\bright-5\b/)
      expect(atalho.className).toMatch(/\bbottom-5\b/)
      // Abaixo do fundo escurecido do menu em telas estreitas (z-40).
      expect(atalho.className).toMatch(/\bz-30\b/)
      // Mesmo desenho de engrenagem do item Administração da barra lateral.
      const engrenagem = atalho.querySelector('svg path').getAttribute('d')
      expect(engrenagem).toMatch(/^M16 4L18\.6 7\.5/)
      fireEvent.click(atalho)
      expect(await heading('Configurações')).toBeTruthy()
      expect(router.state.location.pathname).toBe('/conta/configuracoes')
      expect(screen.getByRole('link', { name: 'Configurações' }).getAttribute('aria-current')).toBe(
        'page',
      )
    },
  )

  it('categorias na ordem; Meu Perfil continua separado', async () => {
    entrarComo(U.camila)
    const router = renderApp('/conta/configuracoes')
    await heading('Configurações')
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual([
      'Conta e segurança',
      'Aparência',
      'Acessibilidade',
      'Notificações',
      'Preferências de navegação',
    ])
    await router.navigate('/conta/perfil')
    await heading('Meu Perfil')
    expect(screen.queryByRole('combobox', { name: 'Tamanho do texto' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Acessibilidade' })).toBeNull()
  })

  it('sem controles que aparentem funcionar em Aparência e Notificações', async () => {
    entrarComo(U.camila)
    renderApp('/conta/configuracoes')
    await heading('Configurações')
    for (const nome of ['Aparência', 'Notificações']) {
      const secao = screen.getByRole('region', { name: nome })
      expect(within(secao).queryAllByRole('combobox')).toEqual([])
      expect(within(secao).queryAllByRole('checkbox')).toEqual([])
      expect(within(secao).queryAllByRole('button')).toEqual([])
    }
    // Senha: leva à tela existente e informa a dependência da autenticação.
    const conta = screen.getByRole('region', { name: 'Conta e segurança' })
    expect(within(conta).getByRole('link', { name: 'Alterar senha' }).getAttribute('href')).toBe(
      '/conta/senha',
    )
    expect(conta.textContent).toContain('integração da autenticação')
  })
})

describe('acessibilidade: efeito real e persistência', () => {
  it('tamanho do texto e redução de animações valem em toda a interface e persistem', async () => {
    entrarComo(U.camila)
    const router = renderApp('/conta/configuracoes')
    await heading('Configurações')
    expect(opcoes('Tamanho do texto')).toEqual(['Padrão', 'Grande', 'Muito grande'])
    expect(html.dataset.tamanhoTexto).toBeUndefined()

    fireEvent.change(select('Tamanho do texto'), { target: { value: 'grande' } })
    fireEvent.click(screen.getByRole('checkbox', { name: /Reduzir animações/ }))
    expect(html.dataset.tamanhoTexto).toBe('grande')
    expect(html.dataset.reduzirMovimento).toBe('')
    expect(await screen.findByText('Preferência salva.')).toBeTruthy()

    // Vale nas demais páginas.
    await router.navigate('/demandas')
    await heading('Minha Fila de Demandas')
    expect(html.dataset.tamanhoTexto).toBe('grande')

    // Persiste após recarregar a aplicação.
    novaEntrada(U.camila)
    delete html.dataset.tamanhoTexto
    renderApp('/conta/configuracoes')
    await heading('Configurações')
    expect(html.dataset.tamanhoTexto).toBe('grande')
    expect(select('Tamanho do texto').value).toBe('grande')
    expect(screen.getByRole('checkbox', { name: /Reduzir animações/ }).checked).toBe(true)

    fireEvent.change(select('Tamanho do texto'), { target: { value: 'padrao' } })
    expect(html.dataset.tamanhoTexto).toBeUndefined()
  })

  it('cada usuário tem as próprias preferências; sem sessão, a interface volta ao padrão', async () => {
    entrarComo(U.camila)
    const router = renderApp('/conta/configuracoes')
    await heading('Configurações')
    fireEvent.change(select('Tamanho do texto'), { target: { value: 'muito-grande' } })
    expect(html.dataset.tamanhoTexto).toBe('muito-grande')

    fireEvent.click(screen.getByRole('button', { name: 'Sair' }))
    await heading('Login')
    expect(html.dataset.tamanhoTexto).toBeUndefined()
    expect(router.state.location.pathname).toBe('/login')

    novaEntrada(U.beatriz)
    renderApp('/conta/configuracoes')
    await heading('Configurações')
    expect(select('Tamanho do texto').value).toBe('padrao')
    expect(html.dataset.tamanhoTexto).toBeUndefined()
  })

  it('valores corrompidos no armazenamento voltam ao padrão', async () => {
    localStorage.setItem(`lufus.preferencias.${U.camila}`, '{"tamanhoTexto":"enorme"')
    entrarComo(U.camila)
    renderApp('/conta/configuracoes')
    await heading('Configurações')
    expect(select('Tamanho do texto').value).toBe('padrao')
    expect(html.dataset.tamanhoTexto).toBeUndefined()
  })

  it('a escala tipográfica central usa a preferência, sem alterar o tamanho padrão', () => {
    const tema = readFileSync('src/styles/theme.css', 'utf8')
    const tamanhos = tema.match(/--type-[a-z0-9]+-size: [^;]+;/g)
    expect(tamanhos).toHaveLength(12)
    for (const t of tamanhos) expect(t).toMatch(/: calc\([0-9.]+px \* var\(--escala-texto\)\);$/)
    // Tokens compostos da Fase 1 (nomes com hífen interno, fora da expressão acima).
    const compostos = [
      '--type-kpi-secondary-size',
      '--type-h1-compact-size',
      '--type-h1-auth-size',
      '--type-input-auth-size',
      '--type-h2-sub-size',
      '--type-body-secondary-size',
    ]
    for (const token of compostos) {
      expect(tema).toMatch(new RegExp(`${token}: calc\\([0-9.]+px \\* var\\(--escala-texto\\)\\);`))
    }
    expect(tema).toContain('--escala-texto: 1;')
    const prefs = readFileSync('src/styles/preferencias.css', 'utf8')
    expect(prefs).toMatch(/data-tamanho-texto='grande'\] \{\s*--escala-texto: 1\.125;/)
    expect(prefs).toMatch(/data-tamanho-texto='muito-grande'\] \{\s*--escala-texto: 1\.25;/)
    expect(prefs).toMatch(/data-reduzir-movimento\] \*[\s\S]*transition-duration: 0\.01ms/)
  })
})

describe('página inicial', () => {
  it('opções são só as áreas acessíveis ao usuário', async () => {
    entrarComo(U.camila)
    renderApp('/conta/configuracoes')
    await heading('Configurações')
    expect(opcoes('Página inicial')).toEqual(['Visão Geral', 'Atendimento', 'Consulta'])

    novaEntrada(U.beatriz)
    renderApp('/conta/configuracoes')
    await heading('Configurações')
    expect(opcoes('Página inicial')).toEqual(['Visão Geral'])
  })

  it('abre a página escolhida ao entrar, uma vez; links diretos são respeitados', async () => {
    entrarComo(U.camila)
    renderApp('/conta/configuracoes')
    await heading('Configurações')
    fireEvent.change(select('Página inicial'), { target: { value: 'demandas' } })

    // Nova entrada na raiz: abre Minha Fila de Demandas.
    novaEntrada(U.camila)
    let router = renderApp('/')
    expect(await heading('Minha Fila de Demandas')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/demandas')

    // Dentro da mesma entrada, Visão Geral continua acessível pelo menu.
    fireEvent.click(screen.getByRole('link', { name: 'Visão Geral' }))
    expect(await heading('Oi, Camila Duarte')).toBeTruthy()

    // Entrada por link direto: a página pedida é mantida.
    novaEntrada(U.camila)
    router = renderApp('/wiki')
    await heading('Wiki')
    expect(router.state.location.pathname).toBe('/wiki')
  })

  it('área que deixou de ser acessível: abre a Visão Geral', async () => {
    localStorage.setItem(
      `lufus.preferencias.${U.beatriz}`,
      JSON.stringify({ paginaInicial: 'administracao' }),
    )
    entrarComo(U.beatriz)
    const router = renderApp('/')
    expect(await heading('Oi, Beatriz Costa')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/')
  })
})

describe('foto de perfil em Configurações', () => {
  it('altera a própria foto pelo serviço existente e valida o arquivo', async () => {
    vi.stubGlobal('createImageBitmap', async () => ({ width: 40, height: 30 }))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage() {} })
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AA')
    entrarComo(U.camila)
    renderApp('/conta/configuracoes')
    await heading('Configurações')
    const conta = screen.getByRole('region', { name: 'Conta e segurança' })
    const arquivo = within(conta).getByLabelText('Selecionar foto de perfil')

    fireEvent.change(arquivo, {
      target: { files: [new File(['x'], 'nota.txt', { type: 'text/plain' })] },
    })
    expect((await within(conta).findByRole('alert')).textContent).toBe(
      'Selecione uma imagem PNG ou JPG de até 2 MB para atualizar seu avatar.',
    )
    expect(getDb().usuarios.find((u) => u.id_usuario === U.camila).avatar ?? null).toBeNull()

    fireEvent.change(arquivo, {
      target: { files: [new File(['x'], 'foto.png', { type: 'image/png' })] },
    })
    expect(await screen.findByText('Foto de perfil atualizada.')).toBeTruthy()
    expect(getDb().usuarios.find((u) => u.id_usuario === U.camila).avatar).toBe(
      'data:image/png;base64,AA',
    )
    // Somente o próprio usuário é alterado.
    expect(getDb().usuarios.find((u) => u.id_usuario === U.beatriz).avatar ?? null).toBeNull()
    await waitFor(() => expect(within(conta).queryByRole('alert')).toBeNull())
  })
})

describe('retorno da tela Alterar senha', () => {
  const trilha = () => within(screen.getByRole('banner')).getByRole('link')
  const cancelar = () => screen.getByRole('link', { name: 'Cancelar' })

  it('acessada por Configurações: retorno e Cancelar levam a Configurações', async () => {
    entrarComo(U.camila)
    const router = renderApp('/conta/configuracoes')
    await heading('Configurações')
    const conta = screen.getByRole('region', { name: 'Conta e segurança' })
    fireEvent.click(within(conta).getByRole('link', { name: 'Alterar senha' }))
    await heading('Alterar senha')
    expect(trilha().textContent).toContain('Configurações')
    expect(trilha().getAttribute('href')).toBe('/conta/configuracoes')
    expect(cancelar().getAttribute('href')).toBe('/conta/configuracoes')
    fireEvent.click(trilha())
    expect(await heading('Configurações')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/conta/configuracoes')
  })

  it('acessada por Meu Perfil: retorno e Cancelar continuam em Meu Perfil', async () => {
    entrarComo(U.camila)
    const router = renderApp('/conta/perfil')
    await heading('Meu Perfil')
    fireEvent.click(screen.getByRole('link', { name: 'Alterar senha' }))
    await heading('Alterar senha')
    expect(trilha().textContent).toContain('Meu Perfil')
    expect(trilha().getAttribute('href')).toBe('/conta/perfil')
    expect(cancelar().getAttribute('href')).toBe('/conta/perfil')
    fireEvent.click(cancelar())
    expect(await heading('Meu Perfil')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/conta/perfil')
  })

  it('acesso direto pela URL: retorno padrão para Meu Perfil', async () => {
    entrarComo(U.beatriz)
    renderApp('/conta/senha')
    await heading('Alterar senha')
    expect(trilha().getAttribute('href')).toBe('/conta/perfil')
    expect(cancelar().getAttribute('href')).toBe('/conta/perfil')
  })
})

describe('indicador de carregamento com redução de animações', () => {
  it('mantém o anúncio de carregamento e oferece um símbolo estático de espera', () => {
    render(<Spinner label="Carregando a Visão Geral" />)
    const status = screen.getByRole('status')
    expect(status.textContent).toContain('Carregando a Visão Geral')
    const animado = status.querySelector('.spinner-animado')
    const estatico = status.querySelector('.spinner-estatico')
    expect(animado.textContent).toBe('progress_activity')
    expect(animado.className).toContain('animate-spin')
    expect(estatico.textContent).toBe('hourglass_empty')
    expect(estatico.getAttribute('aria-hidden')).toBe('true')
    expect(estatico.className).not.toContain('animate-spin')
  })

  it('sem a preferência, só o símbolo giratório; com ela, só o estático', () => {
    const css = readFileSync('src/styles/preferencias.css', 'utf8')
    expect(css).toMatch(/\n\.spinner-estatico \{\s*display: none;/)
    expect(css).toMatch(/html\[data-reduzir-movimento\] \.spinner-animado \{\s*display: none;/)
    expect(css).toMatch(
      /html\[data-reduzir-movimento\] \.spinner-estatico \{\s*display: inline-block;/,
    )
    // Vem depois da regra global dos ícones (base.css), que define display: inline-block.
    const index = readFileSync('src/styles/index.css', 'utf8')
    expect(index.indexOf('preferencias.css')).toBeGreaterThan(index.indexOf('base.css'))
  })
})

describe('página inicial e o fluxo de login', () => {
  const preferir = (id, paginaInicial) =>
    localStorage.setItem(`lufus.preferencias.${id}`, JSON.stringify({ paginaInicial }))

  it('login com destino legítimo (link direto antes da sessão): o destino é mantido', async () => {
    preferir(U.camila, 'demandas')
    entrarComo(U.camila)
    const router = renderApp({
      pathname: '/login',
      state: { from: { pathname: '/consulta', search: '?aba=equipes' } },
    })
    expect(await heading('Consulta')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/consulta')
    expect(router.state.location.search).toBe('?aba=equipes')
  })

  it('login sem destino: vai à raiz e abre a página inicial preferida, sem ciclos', async () => {
    preferir(U.camila, 'demandas')
    entrarComo(U.camila)
    const router = renderApp('/login')
    expect(await heading('Minha Fila de Demandas')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/demandas')
    // Sem novos redirecionamentos: a raiz volta a abrir a Visão Geral.
    await router.navigate('/')
    expect(await heading('Oi, Camila Duarte')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/')
  })

  it('sem sessão: a raiz leva ao login e nada é aplicado antes da entrada', async () => {
    preferir(U.camila, 'demandas')
    const router = renderApp('/')
    expect(await heading('Login')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/login')
    expect(sessionStorage.getItem('lufus.paginaInicial.aplicada')).toBeNull()
  })
})
