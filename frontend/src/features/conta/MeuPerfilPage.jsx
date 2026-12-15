import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Field from '@/components/ui/Field'
import Icon from '@/components/ui/Icon'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { useToast } from '@/components/ui/toast-context'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { useAtualizarMeuPerfil, useDepartamentos } from '@/services/queries'
import AlterarFotoPerfil from './AlterarFotoPerfil'
import DesempenhoPerfil from './DesempenhoPerfil'
import HistoricoConta from './HistoricoConta'
import AbasPerfil from './AbasPerfil'
import { abaAtual, temDados, temDesempenho } from './perfilIndicadores'

/**
 * Tela 8 — Meu Perfil (proposta lufus_helpdesk_meu_perfil_proposta; RN §12.2).
 *
 * Abas na URL (pílulas AbasPerfil, no cabeçalho): Meu Perfil, Estatísticas
 * (`?aba=estatisticas`) e Histórico (`?aba=historico`).
 * - Card de identidade em largura total, com "Editar" (nome e foto);
 * - Supervisor, Triagem e Técnico: desempenho individual, com "Alterar senha"
 *   no card de identidade;
 * - Administrador, Gerente e não alocado: sem desempenho individual; histórico
 *   da conta e card de Segurança.
 */
export default function MeuPerfilPage() {
  const { user } = useSession()
  const [params] = useSearchParams()
  const aba = abaAtual(user, params)
  const desempenho = temDesempenho(user) && temDados(user)

  return (
    <div className="flex flex-col gap-5">
      <AbasPerfil />
      {aba === 'perfil' && <Identidade user={user} comSenha={desempenho} />}
      {desempenho ? (
        <DesempenhoPerfil user={user} aba={aba} />
      ) : aba === 'perfil' ? (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <HistoricoConta user={user} limite={6} />
          <Seguranca />
        </div>
      ) : (
        <HistoricoConta user={user} />
      )}
    </div>
  )
}

const FORMATO_DATA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const nomes = (lista) => [...new Set(lista)].filter(Boolean).join(', ') || '—'

/** Departamentos dos vínculos já devolvidos por GET /sessao. */
function Departamentos({ equipes, supervisionados }) {
  const { data } = useDepartamentos()
  if (!data) return '…'
  const ids = new Set([
    ...supervisionados.map((d) => d.id_departamento),
    ...equipes.map((e) => e.id_departamento),
  ])
  return nomes(data.filter((d) => ids.has(d.id_departamento)).map((d) => d.nome))
}

function Identidade({ user, comSenha }) {
  const [editando, setEditando] = useState(false)
  const equipes = [...user.equipes, ...user.supervisao.equipes]
  const supervisionados = user.supervisao.departamentos
  const aoLadoDoAvatar = [
    {
      icon: 'calendar_today',
      rotulo: 'Cadastro',
      valor: user.cadastro ? FORMATO_DATA.format(new Date(user.cadastro)) : 'Não disponível',
      mono: Boolean(user.cadastro),
    },
    { icon: 'groups', rotulo: 'Equipe', valor: nomes(equipes.map((e) => e.nome)) },
    { icon: 'badge', rotulo: 'Função', valor: user.funcaoNome ?? 'Não alocado' },
  ]
  const aDireita = [
    {
      icon: 'apartment',
      rotulo: 'Departamento',
      // Na sessão real, o nome do departamento já vem no vínculo.
      valor: user.real ? (
        nomes([...equipes.map((e) => e.departamento_nome), ...supervisionados.map((d) => d.nome)])
      ) : (
        <Departamentos equipes={equipes} supervisionados={supervisionados} />
      ),
    },
    { icon: 'mail', rotulo: 'E-mail', valor: user.email },
    // A API ainda não registra o último acesso.
    { icon: 'schedule', rotulo: 'Último acesso', valor: 'Não disponível' },
  ]

  return (
    <Card
      aria-label="Informações profissionais e da conta"
      padding="md"
      className="flex flex-wrap items-center gap-x-7 gap-y-4"
    >
      <Avatar
        name={user.name}
        src={user.avatar}
        size="lg"
        className="min-h-20 max-w-20 min-w-20 border-2 border-lufus-violet"
      />
      <div className="flex min-w-0 flex-1 basis-72 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <h2 className="font-headline text-headline-md font-bold text-light-on-surface">
              {user.name}
            </h2>
            {user.perfisNomes.map((perfil) => (
              <Badge key={perfil} tone="primary">
                {perfil}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {comSenha && <LinkAlterarSenha />}
            {!user.real && (
              <Button variant="secondary" onClick={() => setEditando(true)}>
                Editar
              </Button>
            )}
          </div>
        </div>
        {/* Dois blocos: ao lado do avatar e junto à margem direita dos botões. */}
        <div className="flex flex-col gap-x-7 gap-y-2 md:flex-row md:justify-between">
          <Dados itens={aoLadoDoAvatar} />
          <Dados itens={aDireita} />
        </div>
        {user.real && (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Edição de nome e foto ainda não disponível na API real.
          </p>
        )}
      </div>
      {editando && <EditarPerfil user={user} onClose={() => setEditando(false)} />}
    </Card>
  )
}

function Dados({ itens }) {
  return (
    <dl className="flex min-w-0 flex-col gap-2">
      {itens.map((item) => (
        <div key={item.rotulo} className="flex min-w-0 items-center gap-2">
          <Icon name={item.icon} size={18} className="shrink-0 text-light-on-surface-variant" />
          <dt className="shrink-0 font-label text-label-md text-light-on-surface-variant">
            {item.rotulo}:
          </dt>
          <dd
            className={
              item.mono
                ? 'min-w-0 font-mono text-mono-sm break-all text-light-on-surface'
                : 'min-w-0 font-label text-label-md break-words text-light-on-surface'
            }
          >
            {item.valor}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function LinkAlterarSenha() {
  return (
    <Button as={Link} to={PATHS.alterarSenha} variant="secondary">
      Alterar senha
    </Button>
  )
}

function Seguranca() {
  return (
    <Card aria-label="Segurança da conta" padding="md" className="flex flex-col gap-3">
      <h2 className="font-headline text-headline-xs text-light-on-surface">Segurança</h2>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        Atualize sua senha periodicamente para manter sua conta protegida.
      </p>
      <div className="flex justify-end border-t border-[#eae4ee] pt-3">
        <LinkAlterarSenha />
      </div>
    </Card>
  )
}

/** Edição do nome completo e da foto (PATCH /sessao/perfil). */
function EditarPerfil({ user, onClose }) {
  const toast = useToast()
  const atualizar = useAtualizarMeuPerfil()
  const [nome, setNome] = useState(user.name)
  const [erro, setErro] = useState(null)

  function salvar(event) {
    event.preventDefault()
    setErro(null)
    // Validação do protótipo (mínimo de 2 caracteres).
    if (nome.trim().length < 2) {
      setErro('Informe um nome completo válido antes de salvar.')
      return
    }
    atualizar.mutate(
      { nome_completo: nome },
      {
        onSuccess: () => {
          toast('Alterações do perfil salvas com sucesso.')
          onClose()
        },
        onError: (error) => setErro(error.message),
      },
    )
  }

  return (
    <Modal open onClose={onClose} title="Editar perfil">
      <form className="flex flex-col gap-5" noValidate onSubmit={salvar}>
        <Field label="Nome completo (editável)" error={erro}>
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              autoComplete="name"
              aria-describedby={describedBy}
              invalid={invalid}
              value={nome}
              onChange={(event) => setNome(event.target.value)}
            />
          )}
        </Field>
        <div className="flex items-center gap-4">
          <Avatar name={user.name} src={user.avatar} size="lg" />
          <div className="flex flex-col gap-1">
            <AlterarFotoPerfil />
            <p className="font-body text-body-sm text-light-on-surface-variant">
              PNG ou JPG de até 2 MB. A foto é salva ao ser escolhida.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#eae4ee] pt-3">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={atualizar.isPending}>
            Salvar alterações
          </Button>
        </div>
      </form>
    </Modal>
  )
}
