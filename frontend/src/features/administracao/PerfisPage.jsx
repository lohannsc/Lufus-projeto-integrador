import { useState } from 'react'
import { useSearchParams } from 'react-router'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Checkbox from '@/components/ui/Checkbox'
import EmptyState from '@/components/ui/EmptyState'
import Icon from '@/components/ui/Icon'
import StatCard from '@/components/ui/StatCard'
import { useToast } from '@/components/ui/toast-context'
import { useReferencias, useSalvarPermissoes, useUsuarios } from '@/services/queries'
import { AguardarConsultas, ErroOperacao } from '@/features/triagem/componentes'
import { Destaque } from '@/features/visao-geral/componentes'
import { plural } from '@/features/visao-geral/indicadores'
import { Busca, Nota, Situacao } from '@/features/gerenciamento/componentes'
import { contem } from '@/features/gerenciamento/regras'
import { cn } from '@/lib/cn'
import { CadastroModal, SituacaoModal } from './CadastroModais'
import { CabecalhoLista, PaginaAdministracao } from './componentes'

/*
 * Administração — Perfis de Acesso e Permissões (proposta Stitch "Perfis de
 * Acesso"; RN §8.1 e §10.2): lista de perfis (35%) e matriz de permissões por
 * módulo do menu (65%). O perfil aberto fica na URL (?perfil=ID).
 *
 * Perfis protegidos (Administrador, Gerente e Atendente de Triagem) são
 * somente leitura. O módulo Administração é exclusivo do Administrador.
 */

const contasDoPerfil = (usuarios, perfil) =>
  usuarios.filter((u) => u.perfis.some((p) => p.id_perfil_acesso === perfil.id_perfil_acesso))

export default function PerfisPage() {
  const referencias = useReferencias()
  const usuarios = useUsuarios()
  return (
    <PaginaAdministracao>
      <AguardarConsultas
        queries={[referencias, usuarios]}
        titulo="Não foi possível carregar os perfis"
        carregando="Carregando os perfis de acesso"
      >
        {() => (
          <Perfis
            perfis={referencias.data.perfis_acesso}
            modulos={referencias.data.modulos_permissoes}
            usuarios={usuarios.data}
          />
        )}
      </AguardarConsultas>
    </PaginaAdministracao>
  )
}

function Perfis({ perfis, modulos, usuarios }) {
  const [params, setParams] = useSearchParams()
  const [busca, setBusca] = useState('')
  const [novo, setNovo] = useState(false)
  const escolhido = params.get('perfil')
  const perfil = escolhido
    ? perfis.find((p) => String(p.id_perfil_acesso) === escolhido)
    : perfis[0]
  const abrir = (id) => setParams({ perfil: String(id) }, { replace: true })
  const visiveis = perfis.filter((p) => contem(busca, p.nome, p.descricao))
  const protegidos = perfis.filter((p) => p.protegido).length

  return (
    <div className="flex flex-col gap-section">
      <Destaque
        titulo="Perfis de acesso"
        descricao="O perfil define as permissões; a função operacional é definida na Alocação."
        label="Indicadores de perfis"
      >
        <StatCard label="Perfis cadastrados" value={perfis.length} />
        <StatCard label="Perfis protegidos" value={protegidos} helper="Definidos pelo sistema" />
        <StatCard
          label="Perfis editáveis"
          value={perfis.length - protegidos}
          helper={plural(perfis.filter((p) => p.personalizado).length, 'personalizado')}
        />
        <StatCard
          label="Contas com perfil"
          value={usuarios.filter((u) => u.perfis.length > 0).length}
          helper={`de ${plural(usuarios.length, 'conta')}`}
        />
      </Destaque>

      <div className="grid grid-cols-1 items-start gap-section lg:grid-cols-[minmax(0,35fr)_minmax(0,65fr)]">
        <Card as="section" aria-label="Perfis de acesso" padding="none" className="overflow-hidden">
          <CabecalhoLista
            titulo="Perfis"
            acao={
              <Button icon="add" onClick={() => setNovo(true)}>
                Novo perfil
              </Button>
            }
          />
          <div className="flex flex-col gap-gutter-md p-gutter-md">
            <Busca
              label="Buscar perfis"
              placeholder="Buscar perfil..."
              value={busca}
              onChange={setBusca}
            />
            {visiveis.length ? (
              <ul aria-label="Lista de perfis" className="flex flex-col gap-gutter-sm">
                {visiveis.map((p) => (
                  <li key={p.id_perfil_acesso}>
                    <ItemPerfil
                      perfil={p}
                      contas={contasDoPerfil(usuarios, p).length}
                      ativo={p === perfil}
                      onClick={() => abrir(p.id_perfil_acesso)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Nenhum perfil encontrado" description="Ajuste a busca." />
            )}
          </div>
        </Card>

        {perfil ? (
          // A chave descarta o rascunho de permissões ao trocar de perfil.
          <Matriz
            key={perfil.id_perfil_acesso}
            perfil={perfil}
            modulos={modulos}
            contas={contasDoPerfil(usuarios, perfil)}
          />
        ) : (
          <Card padding="none">
            <EmptyState
              icon="error"
              title="Perfil não encontrado"
              description="Escolha um perfil existente na lista."
            />
          </Card>
        )}
      </div>

      {novo && (
        <CadastroModal
          cadastro="perfis"
          comDescricao
          description="O perfil começa sem permissões: marque-as na matriz depois de criar."
          onClose={() => setNovo(false)}
          onSalvo={(salvo) => abrir(salvo.id_perfil_acesso)}
        />
      )}
    </div>
  )
}

/** Etiqueta do tipo: protegido pelo sistema, personalizado ou padrão editável. */
function TipoPerfil({ perfil }) {
  if (perfil.protegido) {
    return (
      <Badge tone="primary" icon="lock">
        Protegido
      </Badge>
    )
  }
  return perfil.personalizado ? (
    <Badge tone="info">Personalizado</Badge>
  ) : (
    <Badge tone="outline">Padrão editável</Badge>
  )
}

function ItemPerfil({ perfil, contas, ativo, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={perfil.nome}
      onClick={onClick}
      className={cn(
        'flex w-full flex-col gap-1.5 rounded-md border p-gutter-md text-left transition-colors',
        'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
        ativo
          ? 'border-light-primary bg-light-primary-container/40'
          : 'border-light-outline-variant bg-lufus-cream-low/40 hover:border-light-primary/40',
      )}
    >
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-label text-label-lg font-semibold text-light-on-surface">
          {perfil.nome}
        </span>
        <TipoPerfil perfil={perfil} />
      </span>
      {perfil.descricao && (
        <span className="font-body text-body-sm text-light-on-surface-variant">
          {perfil.descricao}
        </span>
      )}
      <span className="flex items-center gap-2 font-label text-label-sm text-light-on-surface-variant">
        {plural(contas, 'conta vinculada', 'contas vinculadas')}
        {!perfil.ativo && <Badge tone="neutral">Inativo</Badge>}
      </span>
    </button>
  )
}

function Matriz({ perfil, modulos, contas }) {
  const toast = useToast()
  const salvar = useSalvarPermissoes()
  const [rascunho, setRascunho] = useState(null)
  const [modal, setModal] = useState(null)
  const marcadas = rascunho ?? perfil.permissoes
  const alterado =
    marcadas.length !== perfil.permissoes.length ||
    marcadas.some((c) => !perfil.permissoes.includes(c))
  const registro = { ...perfil, id: perfil.id_perfil_acesso }

  const marcar = (codigos, marcado) => {
    salvar.reset()
    setRascunho(
      marcado
        ? [...new Set([...marcadas, ...codigos])]
        : marcadas.filter((c) => !codigos.includes(c)),
    )
  }

  function enviar() {
    salvar.mutate(
      { id: perfil.id_perfil_acesso, permissoes: marcadas },
      {
        onSuccess: () => {
          setRascunho(null)
          toast(`Permissões do perfil ${perfil.nome} salvas.`)
        },
      },
    )
  }

  return (
    <Card
      as="section"
      aria-label={`Permissões do perfil ${perfil.nome}`}
      className="flex flex-col gap-gutter-lg"
    >
      <header className="flex flex-wrap items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <h2 className="font-title text-title-lg text-light-on-surface">{perfil.nome}</h2>
            <TipoPerfil perfil={perfil} />
            <Situacao ativo={perfil.ativo} />
          </span>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {[perfil.descricao, plural(contas.length, 'conta vinculada', 'contas vinculadas')]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        {!perfil.protegido && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" icon="edit" onClick={() => setModal('editar')}>
              Editar perfil
            </Button>
            <Button variant="secondary" onClick={() => setModal('situacao')}>
              {perfil.ativo ? 'Inativar perfil' : 'Reativar perfil'}
            </Button>
          </div>
        )}
      </header>

      {perfil.protegido && (
        <Nota titulo="Perfil protegido:">
          as permissões são definidas pelo sistema e não podem ser alteradas. O perfil também não
          pode ser renomeado nem inativado.
        </Nota>
      )}

      <div className="flex flex-col gap-gutter-sm">
        {modulos.map((modulo, i) => (
          <Modulo
            key={modulo.codigo}
            modulo={modulo}
            marcadas={marcadas}
            abertoInicial={i === 0}
            bloqueado={perfil.protegido || Boolean(modulo.exclusivo)}
            exclusivoDeOutro={modulo.exclusivo && modulo.exclusivo !== perfil.codigo}
            onMarcar={marcar}
          />
        ))}
      </div>

      <Nota titulo="Alcance atual:">
        a matriz registra as permissões de cada perfil e audita as mudanças. O acesso às telas ainda
        é decidido pela função operacional e pelos perfis do sistema.
      </Nota>

      <ErroOperacao error={salvar.error} />
      {!perfil.protegido && (
        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-light-outline-variant pt-gutter-md">
          {alterado && (
            <span
              role="status"
              className="mr-auto font-label text-label-md text-light-on-surface-variant"
            >
              Alterações não salvas
            </span>
          )}
          <Button
            variant="secondary"
            disabled={!alterado || salvar.isPending}
            onClick={() => setRascunho(null)}
          >
            Descartar
          </Button>
          <Button disabled={!alterado} loading={salvar.isPending} onClick={enviar}>
            Salvar permissões
          </Button>
        </footer>
      )}

      {modal === 'editar' && (
        <CadastroModal
          cadastro="perfis"
          comDescricao
          registro={registro}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'situacao' && (
        <SituacaoModal
          cadastro="perfis"
          registro={registro}
          aviso="O perfil deixa de ser oferecido no cadastro de contas. Perfis com contas ativas não podem ser inativados."
          onClose={() => setModal(null)}
        />
      )}
    </Card>
  )
}

/** Módulo expansível: contagem, "Selecionar todas" e a lista de permissões. */
function Modulo({ modulo, marcadas, abertoInicial, bloqueado, exclusivoDeOutro, onMarcar }) {
  const [aberto, setAberto] = useState(abertoInicial)
  const codigos = modulo.permissoes.map((p) => p.codigo)
  const total = codigos.filter((c) => marcadas.includes(c)).length
  const todas = total === codigos.length
  const idLista = `permissoes-${modulo.codigo}`
  return (
    <section
      aria-label={modulo.nome}
      className="overflow-hidden rounded-md border border-light-outline-variant"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 bg-light-surface-container-low px-gutter-md py-gutter-sm">
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={idLista}
          onClick={() => setAberto((a) => !a)}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-sm py-1 text-left font-label text-label-lg font-semibold text-light-on-surface focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none"
        >
          <Icon name={aberto ? 'expand_more' : 'chevron_right'} size={20} />
          {modulo.nome}
          <Badge tone={total ? 'primary' : 'neutral'} className="tabular-nums">
            {`${total} de ${codigos.length}`}
          </Badge>
        </button>
        {!bloqueado && (
          <Checkbox
            label="Selecionar todas"
            aria-label={`Selecionar todas: ${modulo.nome}`}
            checked={todas}
            // Estado parcial: só parte das permissões do módulo está marcada.
            ref={(el) => {
              if (el) el.indeterminate = total > 0 && !todas
            }}
            onChange={() => onMarcar(codigos, !todas)}
          />
        )}
      </div>
      <div id={idLista} hidden={!aberto}>
        {exclusivoDeOutro && (
          <p className="border-t border-light-outline-variant px-gutter-md py-2.5 font-body text-body-sm text-light-on-surface-variant">
            Módulo exclusivo do perfil Administrador.
          </p>
        )}
        <ul className="divide-y divide-light-outline-variant border-t border-light-outline-variant">
          {modulo.permissoes.map((p) => (
            <li
              key={p.codigo}
              className="flex flex-wrap items-center justify-between gap-2 px-gutter-md py-2.5"
            >
              <Checkbox
                label={p.nome}
                disabled={bloqueado}
                checked={marcadas.includes(p.codigo)}
                onChange={(event) => onMarcar([p.codigo], event.target.checked)}
              />
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {p.codigo}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
