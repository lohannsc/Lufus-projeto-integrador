import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Icon from '@/components/ui/Icon'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { getDb, resetDb } from '@/mocks/db'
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
      label: `${funcoes.get(u.id_funcao_operacional) ?? 'Não Atribuído'} — ${u.nome_completo}`,
    }))
}

function restoreData() {
  resetDb()
  window.location.assign(PATHS.visaoGeral)
}
export default function DevToolbar() {
  const { status, user, lastUserId, signIn, expire } = useSession()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [accounts] = useState(demoAccounts)

  // Troca de perfil e retomada recarregam a aplicação na Visão Geral: a página
  // atual não é reavaliada com o novo perfil (evita um Acesso negado indevido).
  function startAs(userId) {
    signIn(userId)
    window.location.assign(PATHS.visaoGeral)
  }

  function simulateExpiration() {
    expire()
    navigate(PATHS.sessaoExpirada, { replace: true })
  }

  const button =
    'w-full rounded-full border border-white/20 px-3 py-1.5 text-left font-label text-label-md text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="fixed bottom-3 left-3 z-[70] font-body" data-dev-toolbar>
      {open && (
        <div
          id="dev-toolbar-panel"
          className="mb-2 flex w-64 flex-col gap-2.5 rounded-md border border-dashed border-eclipse-amber/70 bg-eclipse-obsidian/95 p-3 text-white shadow-2xl"
        >
          <p className="font-mono text-mono-sm tracking-wider text-eclipse-amber uppercase">
            Somente desenvolvimento
          </p>
          <label className="flex flex-col gap-1 font-label text-label-sm text-white/75">
            Usuário simulado
            <select
              value={user?.id ?? ''}
              onChange={(event) => startAs(event.target.value)}
              className="rounded-sm border-white/25 bg-white/10 py-1.5 text-body-sm text-white focus:border-white/50 focus:ring-white/20"
            >
              <option value="" disabled className="text-black">
                Sem sessão ativa
              </option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id} className="text-black">
                  {account.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={button}
            onClick={simulateExpiration}
            disabled={status !== 'active'}
          >
            Simular sessão expirada
          </button>
          <button
            type="button"
            className={button}
            onClick={() => startAs(lastUserId)}
            disabled={status !== 'expired'}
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
          'font-mono text-mono-sm text-eclipse-amber shadow-lg hover:bg-eclipse-obsidian',
        )}
      >
        <Icon name="bolt" size={16} />
        DEV
      </button>
    </div>
  )
}
