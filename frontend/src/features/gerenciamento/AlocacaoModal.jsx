import { useState } from 'react'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Checkbox from '@/components/ui/Checkbox'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Modal, { ModalRodape } from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import { useToast } from '@/components/ui/toast-context'
import { useAlocarUsuario, useDemandas } from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'
import { Nota } from './componentes'

/*
 * Alocar função / Editar alocação pelo Gerente (IS-12; Documento Mestre §5.3
 * e §5.4). O título segue a regra binária: "Alocar função" para quem está Não
 * alocado e "Editar alocação" para quem já tem função operacional.
 * A API (src/mocks/domain/usuarios.js) aplica e valida todas as regras:
 * - Atendente Técnico: Departamento e uma Equipe ativa dele.
 * - Atendente de Triagem: vínculo automático com a Central, sem escolha de Equipe.
 * - Supervisor: um nível, de departamento ou de equipe. Quem já supervisiona
 *   mais de um vínculo no mesmo nível (PA-4) vê os demais e decide mantê-los.
 * - Funções oferecidas: apenas Atendente Técnico, Atendente de Triagem e
 *   Supervisor, independentemente dos perfis de acesso da conta (M-17).
 *   Contas com perfil ou função de Gerente ou Administrador são protegidas: o
 *   modal mostra o alcance "Toda a operação" e bloqueia a mudança.
 * - Movimentar o atendente para outra Equipe depende de decisão (RN §9.1): a
 *   Equipe atual fica fixa; recusas indiretas (último vínculo de atendente,
 *   Demandas fora do novo escopo) vêm da API e são exibidas no modal.
 * - Mudança de função que retira a capacidade de atender (Técnico ou
 *   Supervisor para outra função): o modal mostra antes as Demandas afetadas,
 *   pela regra existente (IS-6) — em validação permanecem na validação; as
 *   demais voltam à fila da Equipe de origem.
 */

const ATENDEM = ['tecnico', 'supervisor']
const ATRIBUIVEIS = ['tecnico', 'triagem', 'supervisor']
const GESTAO = ['gerente', 'administrador']
const FINALIZADAS = ['encerrada', 'cancelado']

/** Funções atribuíveis pela Alocação, independentes dos perfis da conta (M-17). */
function funcoesPermitidas(funcoes) {
  return funcoes.filter((f) => f.ativo !== false && ATRIBUIVEIS.includes(f.codigo))
}

/** Motivo do bloqueio, quando a Alocação não se aplica à conta (mesmas regras da API). */
function motivoBloqueio(usuario) {
  const protegidos = usuario.perfis.filter((p) => GESTAO.includes(p.codigo))
  if (protegidos.length) {
    return `A função operacional de contas com perfil ${protegidos
      .map((p) => p.nome)
      .join(' e ')} não é alterada pela Alocação.`
  }
  if (GESTAO.includes(usuario.funcao?.codigo)) {
    return `A função de Gestão (${usuario.funcao.nome}) não é atribuída nem alterada pela Alocação.`
  }
  return null
}

/** Vínculos de supervisão vigentes no nível informado: [{ id, nome }]. */
function vinculosNoNivel(usuario, nivel) {
  return nivel === 'departamento'
    ? usuario.supervisao.departamentos.map((d) => ({ id: d.id_departamento, nome: d.nome }))
    : usuario.supervisao.equipes.map((e) => ({ id: e.id_equipe, nome: e.nome }))
}

function estadoInicial(usuario, equipes) {
  const { supervisao } = usuario
  const equipe =
    usuario.funcao?.codigo === 'supervisor' ? supervisao.equipes[0] : usuario.equipes[0]
  const departamento =
    supervisao.departamentos[0]?.id_departamento ??
    equipes.find((e) => e.id_equipe === equipe?.id_equipe)?.id_departamento
  return {
    funcao: ATRIBUIVEIS.includes(usuario.funcao?.codigo) ? usuario.funcao.codigo : '',
    nivel: supervisao.equipes.length ? 'equipe' : 'departamento',
    id_departamento: departamento ? String(departamento) : '',
    id_equipe: equipe ? String(equipe.id_equipe) : '',
    encerrar: [], // demais vínculos de supervisão que deixam de valer
  }
}

/** Seletor com rótulo, opção vazia e mensagem de erro. */
function CampoSelect({ label, error, vazio, opcoes, ...props }) {
  return (
    <Field label={label} required error={error}>
      {({ id, describedBy, invalid }) => (
        <Select id={id} aria-describedby={describedBy} invalid={invalid} {...props}>
          {vazio && <option value="">{vazio}</option>}
          {opcoes.map((o) => (
            <option key={o.value} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  )
}

function CampoFixo({ label, valor, hint }) {
  return (
    <Field label={label} hint={hint}>
      {({ id, describedBy }) => (
        <Input id={id} aria-describedby={describedBy} readOnly tabIndex={-1} value={valor} />
      )}
    </Field>
  )
}

/** Cabeçalho do modal: pessoa, e-mail e perfil de acesso (somente leitura). */
function Pessoa({ usuario }) {
  return (
    <section
      aria-label="Usuário"
      className="flex flex-wrap items-center gap-gutter-md rounded-sm border border-[#eae4ee] bg-light-surface-container-low p-gutter-md"
    >
      <Avatar name={usuario.nome_completo} src={usuario.avatar} />
      <div className="min-w-0 flex-1">
        <p className="font-title text-title-md text-light-on-surface">{usuario.nome_completo}</p>
        <p className="font-body text-body-sm break-all text-light-on-surface-variant">
          {usuario.email}
        </p>
      </div>
      <dl>
        <dt className="font-label text-label-sm text-light-on-surface-variant">Perfil de Acesso</dt>
        <dd className="font-body text-body-sm font-semibold text-light-on-surface">
          {usuario.perfis.map((p) => p.nome).join(', ') || 'Sem perfil de acesso'}
        </dd>
      </dl>
    </section>
  )
}

export default function AlocacaoModal({ usuario, funcoes, equipes, departamentos, onClose }) {
  const toast = useToast()
  const alocar = useAlocarUsuario()
  const [dados, setDados] = useState(() => estadoInicial(usuario, equipes))
  const [erros, setErros] = useState({})
  const alterar = (novos) => {
    setDados((atual) => ({ ...atual, ...novos }))
    setErros({})
  }

  const anterior = usuario.funcao?.codigo ?? null
  const titulo = usuario.funcao ? 'Editar alocação' : 'Alocar função'
  const bloqueio = motivoBloqueio(usuario)

  if (bloqueio) {
    return (
      <Modal
        open
        onClose={onClose}
        size="alocacao"
        title={titulo}
        footer={
          <Button variant="secondary" onClick={onClose}>
            Fechar
          </Button>
        }
      >
        <Pessoa usuario={usuario} />
        <CampoFixo label="Função operacional" valor={usuario.funcao?.nome ?? 'Não alocado'} />
        <CampoFixo label="Alcance" valor="Toda a operação" />
        <p role="alert" className="font-body text-body-sm text-light-on-surface">
          {bloqueio}
        </p>
      </Modal>
    )
  }

  const operacionais = departamentos.filter((d) => d.ativo && !d.padrao)
  const doDepartamento = equipes.filter(
    (e) => e.ativo && String(e.id_departamento) === dados.id_departamento,
  )
  const tecnico = dados.funcao === 'tecnico'
  const supervisor = dados.funcao === 'supervisor'
  const pedeEquipe = tecnico || (supervisor && dados.nivel === 'equipe')
  // Mesma função de atendente com Equipe vigente: a Equipe não muda (RN §9.1 pendente).
  const equipeFixa = tecnico && anterior === 'tecnico' && usuario.equipes.length > 0
  const desatribui = ATENDEM.includes(anterior) && dados.funcao && !ATENDEM.includes(dados.funcao)
  const escolhido = Number(dados.nivel === 'equipe' ? dados.id_equipe : dados.id_departamento)
  const demais = supervisor
    ? vinculosNoNivel(usuario, dados.nivel)
        .slice(1)
        .filter((v) => v.id !== escolhido)
    : []

  function enviar(event) {
    event.preventDefault()
    const faltando = {
      funcao: !dados.funcao && 'Selecione a função operacional.',
      id_departamento:
        (tecnico || supervisor) && !dados.id_departamento && 'Selecione o departamento.',
      id_equipe: pedeEquipe && !dados.id_equipe && 'Selecione a equipe.',
    }
    if (Object.values(faltando).some(Boolean)) {
      setErros(faltando)
      return
    }
    const mantidos = demais.map((v) => v.id).filter((id) => !dados.encerrar.includes(id))
    const escopo = supervisor ? [escolhido, ...mantidos] : []
    alocar.mutate(
      {
        id: usuario.id_usuario,
        funcao: dados.funcao,
        // Triagem sem Equipe: a API vincula a pessoa à Central.
        id_equipe: tecnico ? dados.id_equipe : null,
        ids_equipes_supervisao: dados.nivel === 'equipe' ? escopo : [],
        ids_departamentos_supervisao: dados.nivel === 'departamento' ? escopo : [],
      },
      {
        onSuccess: ({ desatribuidas }) => {
          toast(
            desatribuidas.length
              ? `Alocação de ${usuario.nome_completo} atualizada; ${desatribuidas.length} ${
                  desatribuidas.length === 1 ? 'demanda desatribuída' : 'demandas desatribuídas'
                } pela mudança de função.`
              : `Alocação de ${usuario.nome_completo} atualizada.`,
          )
          onClose()
        },
      },
    )
  }

  return (
    <Modal open onClose={onClose} size="alocacao" title={titulo}>
      <form noValidate onSubmit={enviar} className="flex flex-col gap-gutter-lg">
        <Pessoa usuario={usuario} />
        <CampoSelect
          label="Função operacional"
          error={erros.funcao}
          vazio="Selecione a função"
          opcoes={funcoesPermitidas(funcoes).map((f) => ({ value: f.codigo, label: f.nome }))}
          value={dados.funcao}
          onChange={(event) => alterar({ funcao: event.target.value })}
        />

        {dados.funcao === 'triagem' && (
          <CampoFixo
            label="Departamento"
            valor="Central"
            hint="Vínculo automático: o Atendente de Triagem atua na Central."
          />
        )}

        {supervisor && (
          <CampoSelect
            label="Nível de supervisão"
            opcoes={[
              { value: 'departamento', label: 'Supervisor de departamento' },
              { value: 'equipe', label: 'Supervisor de equipe' },
            ]}
            value={dados.nivel}
            onChange={(event) => alterar({ nivel: event.target.value, encerrar: [] })}
          />
        )}

        {(tecnico || supervisor) && (
          <CampoSelect
            label="Departamento"
            error={erros.id_departamento}
            vazio="Selecione o departamento"
            opcoes={operacionais.map((d) => ({ value: d.id_departamento, label: d.nome }))}
            value={dados.id_departamento}
            disabled={equipeFixa}
            onChange={(event) => alterar({ id_departamento: event.target.value, id_equipe: '' })}
          />
        )}
        {pedeEquipe && (
          <CampoSelect
            label="Equipe"
            error={erros.id_equipe}
            vazio={dados.id_departamento ? 'Selecione a equipe' : 'Selecione antes o departamento'}
            opcoes={doDepartamento.map((e) => ({ value: e.id_equipe, label: e.nome }))}
            value={dados.id_equipe}
            disabled={equipeFixa || !dados.id_departamento}
            onChange={(event) => alterar({ id_equipe: event.target.value })}
          />
        )}
        {equipeFixa && (
          <Nota>
            A movimentação do atendente para outra Equipe ainda depende de decisão (RN §9.1); a
            Equipe atual é mantida.
          </Nota>
        )}

        {demais.length > 0 && (
          <fieldset className="flex flex-col gap-gutter-sm">
            <legend className="pb-1 font-label text-label-sm text-light-on-surface">
              Também supervisiona (desmarque para encerrar)
            </legend>
            {demais.map((v) => (
              <Checkbox
                key={v.id}
                label={v.nome}
                checked={!dados.encerrar.includes(v.id)}
                onChange={() =>
                  alterar({
                    encerrar: dados.encerrar.includes(v.id)
                      ? dados.encerrar.filter((id) => id !== v.id)
                      : [...dados.encerrar, v.id],
                  })
                }
              />
            ))}
          </fieldset>
        )}

        {desatribui && <ImpactoMudanca usuario={usuario} />}

        <ErroOperacao error={alocar.error} />
        <ModalRodape>
          <Button variant="secondary" onClick={onClose} disabled={alocar.isPending}>
            Cancelar
          </Button>
          <Button type="submit" loading={alocar.isPending}>
            {usuario.funcao ? 'Salvar alocação' : 'Alocar função'}
          </Button>
        </ModalRodape>
      </form>
    </Modal>
  )
}

/** Demandas afetadas pela mudança de função, antes da confirmação (IS-6). */
function ImpactoMudanca({ usuario }) {
  const demandas = useDemandas({ responsavel: usuario.id_usuario })
  const ativas = (demandas.data ?? []).filter((d) => !FINALIZADAS.includes(d.status.codigo))
  const validacao = ativas.filter((d) => d.status.codigo === 'aguardando-validacao')
  const fila = ativas.filter((d) => d.status.codigo !== 'aguardando-validacao')
  const codigos = (lista) => lista.map((d) => d.codigo).join(', ')

  return (
    <section
      aria-label="Demandas afetadas pela mudança de função"
      className="flex flex-col gap-1.5 rounded-sm border border-light-warning/40 bg-light-surface-container-low p-gutter-md font-body text-body-sm text-light-on-surface"
    >
      <strong className="font-semibold">Mudança de função</strong>
      {demandas.isPending ? (
        <p>Verificando as demandas atribuídas…</p>
      ) : ativas.length ? (
        <>
          <p>
            A nova função não atende Demandas: {ativas.length}{' '}
            {ativas.length === 1 ? 'demanda ficará' : 'demandas ficarão'} sem responsável.
          </p>
          {fila.length > 0 && (
            <p>Voltam à fila da Equipe de origem como Para retomada: {codigos(fila)}.</p>
          )}
          {validacao.length > 0 && (
            <p>Permanecem na validação da Central (Em validação): {codigos(validacao)}.</p>
          )}
        </>
      ) : (
        <p>Nenhuma demanda ativa atribuída: nada será desatribuído.</p>
      )}
    </section>
  )
}
