import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import Icon from '@/components/ui/Icon'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { getDb, resetDb } from '@/mocks/db'
import { listDevAccounts, probePostgrest } from '@/services/auth'
import { cn } from '@/lib/cn'

/**
 * Ferramenta de demonstração — SOMENTE em desenvolvimento (Espec. §9).
 * Não faz parte da interface do produto: troca o usuário simulado, simula a
 * expiração da sessão, restaura os dados simulados e abre o catálogo do
 * Design System. Lê as contas diretamente do banco simulado porque a lista
 * precisa existir antes de haver sessão.
 */

function demoAccounts() {
  const db = getDb()
  const funcoes = new Map(db.funcoesOperacionais.map((f) => [f.id_funcao_operacional, f.nome]))
  return db.usuarios
    .filter((u) => u.ativo)
    .map((u) => ({
      id: u.id_usuario,
      login: u.username,
      label: `${funcoes.get(u.id_funcao_operacional) ?? 'Não alocado'} — ${u.nome_completo}`,
    }))
}

function restoreData() {
  resetDb()
  window.location.assign(PATHS.visaoGeral)
}
export default function DevToolbar() {
  const { status, user, lastUserId, lastLogin, signIn, signOut, expire, real, token } = useSession()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [accounts] = useState(demoAccounts)
  const actualAccounts = useQuery({
    queryKey: ['dev-accounts', token],
    queryFn: () => listDevAccounts(token),
    enabled: Boolean(real && token && open),
    retry: false,
  })
  const choices =
    real && Array.isArray(actualAccounts.data)
      ? actualAccounts.data.map((u) => ({
          id: u.id_usuario,
          login: u.username,
          label: `${u.nome_completo} — ${u.username}`,
        }))
      : accounts

  const [selected, setSelected] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function realLogin(login) {
    if (!login || !password) return setMessage('Selecione uma conta e informe sua senha real.')
    setBusy(true)
    setMessage('')
    try {
      await signIn(login, password)
      setPassword('')
      navigate(PATHS.visaoGeral, { replace: true })
    } catch (e) {
      setMessage(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function toggleMode() {
    try {
      await signOut()
    } catch (e) {
      setMessage(e.message)
      return
    }
    if (real) sessionStorage.setItem('lufus.dev.demo', 'true')
    else sessionStorage.removeItem('lufus.dev.demo')
    window.location.assign(PATHS.login)
  }
  async function check() {
    setBusy(true)
    setMessage('')
    try {
      const rows = await probePostgrest(token)
      setMessage(`PostgREST HTTP 200 — JWT aceito (${rows.length} registro(s) de teste).`)
    } catch (e) {
      setMessage(`${e.status ? `HTTP ${e.status}: ` : ''}${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  // Troca de perfil e retomada recarregam a aplicação na Visão Geral: a página
  // atual não é reavaliada com o novo perfil (evita um Acesso negado indevido).
  function startAs(userId) {
    signIn(userId)
    window.location.assign(PATHS.visaoGeral)
  }

  async function simulateExpiration() {
    try {
      await expire(true)
    } catch (e) {
      setMessage(e.message)
    }
    navigate(PATHS.sessaoExpirada, { replace: true })
  }

  const button =
    'w-full rounded-full border border-white/20 px-3 py-1.5 text-left font-label text-label-md text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="fixed bottom-3 left-3 z-[70] font-body" data-dev-toolbar>
      {open && (
        <div
          id="dev-toolbar-panel"
          className="mb-2 flex max-h-[80vh] w-72 flex-col gap-2.5 overflow-y-auto rounded-md border border-dashed border-eclipse-amber/70 bg-eclipse-obsidian/95 p-3 text-white shadow-2xl"
        >
          <p className="font-label text-label-sm font-semibold text-eclipse-amber uppercase">
            Somente desenvolvimento
          </p>
          <label className="flex flex-col gap-1 font-label text-label-sm text-white/75">
            {real ? 'Conta de teste (login real)' : 'Usuário simulado'}
            <select
              value={
                real
                  ? choices.some((a) => a.login === selected)
                    ? selected
                    : ''
                  : (user?.id ?? '')
              }
              onChange={(event) =>
                real ? setSelected(event.target.value) : startAs(event.target.value)
              }
              className="rounded-sm border-white/25 bg-white/10 py-1.5 text-body-sm text-white focus:border-white/50 focus:ring-white/20"
            >
              <option value="" disabled className="text-black">
                Sem sessão ativa
              </option>
              {choices.map((account) => (
                <option
                  key={account.id}
                  value={real ? account.login : account.id}
                  className="text-black"
                >
                  {account.label}
                </option>
              ))}
            </select>
          </label>
          {real && (
            <>
              <input
                type="text"
                aria-label="Usuário DEV"
                placeholder="Ou digite o usuário/e-mail"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
                className="rounded border-white/25 bg-white/10 text-white"
              />
              <p className="text-xs text-white/70">
                {actualAccounts.isSuccess
                  ? 'Contas consultadas no banco real.'
                  : 'Sugestões da demonstração; a conta deve existir no banco real.'}
              </p>
              <input
                type="password"
                aria-label="Senha da conta DEV"
                placeholder="Senha real da conta"
                autoComplete="off"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded border-white/25 bg-white/10 text-white"
              />
              <button
                type="button"
                className={button}
                disabled={busy || !selected || !password}
                onClick={() => realLogin(selected)}
              >
                Entrar com JWT
              </button>
              <button type="button" className={button} disabled={busy || !token} onClick={check}>
                Testar PostgREST :3001
              </button>
            </>
          )}
          <button
            type="button"
            className={button}
            disabled={busy || import.meta.env.VITE_API_MOCK === 'false'}
            onClick={toggleMode}
          >
            {real ? 'Modo demonstração (sem JWT)' : 'Voltar à autenticação real'}
          </button>
          {!real && (
            <p className="text-xs text-eclipse-amber">Sessão fictícia: não acessa o PostgREST.</p>
          )}
          {message && (
            <p role="status" className="text-xs break-words text-white">
              {message}
            </p>
          )}
          <button
            type="button"
            className={button}
            onClick={simulateExpiration}
            disabled={status !== 'active' || busy}
          >
            Simular sessão expirada
          </button>
          <button
            type="button"
            className={button}
            onClick={() => (real ? realLogin(lastLogin) : startAs(lastUserId))}
            disabled={status !== 'expired' || (real && (!password || busy))}
          >
            Retomar sessão
          </button>
          <button type="button" className={button} onClick={restoreData}>
            Restaurar dados simulados
          </button>
          <Link to={PATHS.designSystem} className={button} onClick={() => setOpen(false)}>
            Catálogo do Design System
          </Link>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls="dev-toolbar-panel"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'flex items-center gap-1.5 rounded-full border border-dashed border-eclipse-amber/70 bg-eclipse-obsidian/90 px-3 py-1.5',
          'font-label text-label-sm font-semibold text-eclipse-amber shadow-lg hover:bg-eclipse-obsidian',
        )}
      >
        <Icon name="bolt" size={16} />
        DEV
      </button>
    </div>
  )
}
