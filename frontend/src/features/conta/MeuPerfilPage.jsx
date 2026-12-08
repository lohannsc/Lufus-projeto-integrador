import { useRef, useState } from 'react'
import { Link } from 'react-router'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import { useToast } from '@/components/ui/toast-context'
import { PATHS } from '@/app/paths'
import { useSession } from '@/app/session/session-context'
import { AVATAR_TIPOS, prepararAvatar } from '@/lib/avatar'
import { useAtualizarMeuPerfil, useDepartamentos } from '@/services/queries'

/**
 * Tela 8 — Meu Perfil (pasta conta_meu_perfil; RN §12.2).
 * Esquerda: desempenho pessoal e histórico operacional — sem fonte de dados
 * na Etapa 4; os cartões ficam sem conteúdo até a integração.
 * Direita: foto e nome (editáveis pelo serviço da Etapa 4), informações
 * profissionais e de conta (somente leitura) e segurança.
 */
export default function MeuPerfilPage() {
  const { user } = useSession()

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
      <div className="flex flex-col gap-4 xl:col-span-6">
        <SemDados titulo="Desempenho pessoal" label="Indicadores de desempenho pessoal" />
        <SemDados titulo="Histórico operacional" label="Histórico operacional" />
      </div>

      <div className="flex flex-col gap-4 xl:col-span-6">
        {user.real ? <Card className="flex flex-col gap-3"><Avatar name={user.name} src={user.avatar} size="lg" /><h2 className="font-title text-title-lg">{user.name}</h2><p>{user.email}</p><p>Usuário: {user.username}</p><p>Perfil: {user.perfisNomes.join(', ')}</p><p>Função: {user.funcaoNome ?? 'Não atribuída'}</p><p>Equipes: {nomes(user.equipes)}</p><p>Equipes supervisionadas: {nomes(user.supervisao.equipes)}</p><p>Departamentos: {[...new Set([...user.equipes, ...user.supervisao.equipes].map(e => e.departamento_nome).filter(Boolean).concat(user.supervisao.departamentos.map(d => d.nome)))].join(", ") || "—"}</p><p>Role JWT: {user.role}</p><p className="text-body-sm">Edição de nome e foto ainda não disponível na API real.</p></Card> : <DadosPessoais user={user} />}
        {!user.real && <InformacoesProfissionais user={user} />}
        <Card
          aria-label="Segurança da conta"
          className="flex flex-wrap items-center justify-between gap-gutter-md"
        >
          <div className="min-w-0 flex-1">
            <h2 className="font-title text-title-lg text-light-on-surface">Segurança</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Atualize sua senha periodicamente para manter sua conta protegida.
            </p>
          </div>
          <Button as={Link} to={PATHS.alterarSenha} variant="secondary">
            Alterar senha
          </Button>
        </Card>
      </div>
    </div>
  )
}

/** Cartão do protótipo cujo conteúdo ainda não tem fonte na camada de dados. */
function SemDados({ titulo, label }) {
  return (
    <Card aria-label={label} className="flex flex-col gap-gutter-md">
      <h2 className="font-title text-title-lg text-light-on-surface">{titulo}</h2>
      <EmptyState
        icon="cloud_off"
        title="Informação não disponível"
        description="A camada de dados ainda não fornece estas informações."
        className="p-6"
      />
    </Card>
  )
}

function DadosPessoais({ user }) {
  const toast = useToast()
  const atualizar = useAtualizarMeuPerfil()
  const fileInput = useRef(null)
  const [nome, setNome] = useState(user.name)
  const [erro, setErro] = useState(null)
  const [erroFoto, setErroFoto] = useState(null)
  const [enviandoFoto, setEnviandoFoto] = useState(false)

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
        onSuccess: (usuario) => {
          setNome(usuario.nome_completo)
          toast('Alterações do perfil salvas com sucesso.')
        },
        onError: (error) => setErro(error.message),
      },
    )
  }

  async function trocarFoto(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    setErroFoto(null)
    setEnviandoFoto(true)
    try {
      await atualizar.mutateAsync({ avatar: await prepararAvatar(file) })
      toast('Alterações do perfil salvas com sucesso.')
    } catch (error) {
      setErroFoto(error.message)
    } finally {
      setEnviandoFoto(false)
    }
  }

  return (
    <Card aria-label="Informações pessoais e foto" className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center gap-gutter-lg">
        <Avatar
          name={user.name}
          src={user.avatar}
          size="lg"
          className="h-16 w-16 text-headline-sm"
        />
        <div className="flex flex-col gap-1">
          <h2 className="font-title text-title-lg text-light-on-surface">{user.name}</h2>
          <Button
            variant="secondary"
            size="sm"
            className="self-start px-3 py-1 text-label-sm"
            loading={enviandoFoto}
            onClick={() => fileInput.current?.click()}
          >
            Alterar foto de perfil
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept={AVATAR_TIPOS.join(',')}
            className="sr-only"
            tabIndex={-1}
            aria-label="Selecionar foto de perfil"
            onChange={trocarFoto}
          />
          {erroFoto && (
            <span role="alert" className="font-body text-body-sm text-light-error">
              {erroFoto}
            </span>
          )}
        </div>
      </div>
      <form
        className="flex flex-col gap-3 border-t border-light-outline-variant pt-2"
        noValidate
        onSubmit={salvar}
      >
        <Field label="Nome completo (editável)" error={erro}>
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              autoComplete="name"
              aria-describedby={describedBy}
              invalid={invalid}
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              className="py-2"
            />
          )}
        </Field>
        <div className="flex justify-end">
          <Button type="submit" loading={atualizar.isPending && !enviandoFoto}>
            Salvar alterações
          </Button>
        </div>
      </form>
    </Card>
  )
}

const nomes = (lista) => (lista.length ? lista.map((item) => item.nome).join(', ') : '—')

/** Alocação a partir dos vínculos já devolvidos por GET /sessao. */
function alocacaoDo(user, departamentos = []) {
  const equipes = [
    ...new Map([...user.equipes, ...user.supervisao.equipes].map((e) => [e.id_equipe, e])).values(),
  ]
  const ids = new Set([
    ...user.supervisao.departamentos.map((d) => d.id_departamento),
    ...equipes.map((e) => e.id_departamento),
  ])
  return {
    equipes,
    departamentos: departamentos.filter((d) => ids.has(d.id_departamento)),
  }
}

function InformacoesProfissionais({ user }) {
  const departamentos = useDepartamentos()
  const alocacao = alocacaoDo(user, departamentos.data)
  const itens = [
    { label: 'E-mail', valor: user.email, mono: true },
    { label: 'Perfil de acesso', valor: user.perfisNomes.join(', ') },
    { label: 'Função operacional', valor: user.funcaoNome ?? 'Não atribuída' },
    {
      label: 'Departamento',
      valor: departamentos.data ? nomes(alocacao.departamentos) : '…',
    },
    { label: 'Equipe', valor: nomes(alocacao.equipes) },
  ]
  return (
    <Card aria-label="Informações profissionais e da conta" className="flex flex-col gap-gutter-md">
      <h2 className="font-title text-title-lg text-light-on-surface">
        Informações profissionais e de conta
      </h2>
      <dl className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
        {itens.map((item) => (
          <div key={item.label}>
            <dt className="font-label text-label-sm text-light-on-surface-variant">{item.label}</dt>
            <dd
              className={
                item.mono
                  ? 'mt-0.5 font-mono text-mono-sm break-all text-light-on-surface'
                  : 'mt-0.5 font-label text-label-md text-light-on-surface'
              }
            >
              {item.valor}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
