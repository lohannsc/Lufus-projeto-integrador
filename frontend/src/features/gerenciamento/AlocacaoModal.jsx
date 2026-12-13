import { useState } from 'react'
import Button from '@/components/ui/Button'
import Checkbox from '@/components/ui/Checkbox'
import Field from '@/components/ui/Field'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import { useToast } from '@/components/ui/toast-context'
import { useAlocarUsuario, useDemandas } from '@/services/queries'
import { ErroOperacao } from '@/features/triagem/componentes'
import { Nota } from './componentes'

/*
 * Alocar função / Editar alocação pelo Gerente (IS-12; Documento Mestre §5.3
 * e §5.4). Um único modal concentra função, Equipe e escopo de supervisão.
 * A API (src/mocks/domain/usuarios.js) aplica e valida todas as regras:
 * - Atendente Técnico: uma Equipe técnica; Atendente de Triagem: uma Equipe
 *   da Central; Supervisor: Equipes OU Departamentos (um único nível).
 * - Funções oferecidas: apenas Atendente Técnico, Atendente de Triagem e
 *   Supervisor, e, se a conta tiver perfil de acesso, somente as que
 *   correspondem a ele (mesmo código). Gerente e Administrador não são
 *   atribuídos nem alterados aqui; nesses casos o modal explica o bloqueio.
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

/** Funções atribuíveis compatíveis com o perfil de acesso (sem perfil: todas). */
function funcoesPermitidas(usuario, funcoes) {
  const perfis = usuario.perfis.map((p) => p.codigo)
  return funcoes.filter(
    (f) =>
      f.ativo !== false &&
      ATRIBUIVEIS.includes(f.codigo) &&
      (!perfis.length || perfis.includes(f.codigo)),
  )
}

/** Motivo do bloqueio, quando a Alocação não se aplica à conta. */
function motivoBloqueio(usuario, permitidas) {
  if (GESTAO.includes(usuario.funcao?.codigo)) {
    return `A função de Gestão (${usuario.funcao.nome}) não é atribuída nem alterada pela Alocação.`
  }
  if (!permitidas.length) {
    return `O perfil de acesso (${usuario.perfis
      .map((p) => p.nome)
      .join(
        ', ',
      )}) não corresponde a nenhuma função atribuível pela Alocação (Atendente Técnico, Atendente de Triagem ou Supervisor).`
  }
  return null
}
const FINALIZADAS = ['encerrada', 'cancelado']

function estadoInicial(usuario) {
  const supervisao = usuario.supervisao
  return {
    funcao: ATRIBUIVEIS.includes(usuario.funcao?.codigo) ? usuario.funcao.codigo : '',
    id_equipe: usuario.equipes[0] ? String(usuario.equipes[0].id_equipe) : '',
    nivel: supervisao.departamentos.length ? 'departamentos' : 'equipes',
    equipes: supervisao.equipes.map((e) => e.id_equipe),
    departamentos: supervisao.departamentos.map((d) => d.id_departamento),
  }
}

export default function AlocacaoModal({ usuario, funcoes, equipes, departamentos, onClose }) {
  const toast = useToast()
  const alocar = useAlocarUsuario()
  const [dados, setDados] = useState(() => estadoInicial(usuario))
  const [erro, setErro] = useState(null)
  const alterar = (campo, valor) => {
    setDados((atual) => ({ ...atual, [campo]: valor }))
    setErro(null)
  }

  const anterior = usuario.funcao?.codigo ?? null
  const permitidas = funcoesPermitidas(usuario, funcoes)
  const bloqueio = motivoBloqueio(usuario, permitidas)
  const central = (e) => departamentos.find((d) => d.id_departamento === e.id_departamento)?.padrao
  const ativas = equipes.filter((e) => e.ativo)
  const equipesTecnicas = ativas.filter((e) => !central(e))
  const equipesCentral = ativas.filter((e) => central(e))
  const operacionais = departamentos.filter((d) => d.ativo && !d.padrao)
  // Mesma função de atendente com Equipe vigente: a Equipe não muda (RN §9.1 pendente).
  const equipeFixa =
    ['tecnico', 'triagem'].includes(dados.funcao) &&
    dados.funcao === anterior &&
    usuario.equipes.length > 0
  const desatribui = ATENDEM.includes(anterior) && dados.funcao && !ATENDEM.includes(dados.funcao)

  function enviar(event) {
    event.preventDefault()
    if (!dados.funcao) {
      setErro('Selecione a função operacional.')
      return
    }
    const supervisor = dados.funcao === 'supervisor'
    alocar.mutate(
      {
        id: usuario.id_usuario,
        funcao: dados.funcao,
        id_equipe: ['tecnico', 'triagem'].includes(dados.funcao) ? dados.id_equipe || null : null,
        ids_equipes_supervisao: supervisor && dados.nivel === 'equipes' ? dados.equipes : [],
        ids_departamentos_supervisao:
          supervisor && dados.nivel === 'departamentos' ? dados.departamentos : [],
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

  const alternar = (campo, id) =>
    alterar(
      campo,
      dados[campo].includes(id) ? dados[campo].filter((x) => x !== id) : [...dados[campo], id],
    )

  if (bloqueio) {
    return (
      <Modal
        open
        onClose={onClose}
        size="sm"
        title={usuario.funcao ? 'Editar alocação' : 'Alocar função'}
        description={usuario.nome_completo}
      >
        <div className="flex flex-col gap-gutter-lg">
          <p role="alert" className="font-body text-body-md text-light-on-surface">
            {bloqueio}
          </p>
          <div className="flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Fechar
            </Button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={usuario.funcao ? 'Editar alocação' : 'Alocar função'}
      description={usuario.nome_completo}
    >
      <form noValidate onSubmit={enviar} className="flex flex-col gap-gutter-lg">
        <Field label="Função operacional" required error={erro}>
          {({ id, describedBy, invalid }) => (
            <Select
              id={id}
              aria-describedby={describedBy}
              invalid={invalid}
              value={dados.funcao}
              onChange={(event) => alterar('funcao', event.target.value)}
            >
              <option value="">Selecione a função</option>
              {permitidas.map((f) => (
                <option key={f.codigo} value={f.codigo}>
                  {f.nome}
                </option>
              ))}
            </Select>
          )}
        </Field>

        {['tecnico', 'triagem'].includes(dados.funcao) && (
          <Field
            label={dados.funcao === 'tecnico' ? 'Equipe' : 'Equipe da Central de Atendimento'}
            required
          >
            {({ id }) => (
              <Select
                id={id}
                value={dados.id_equipe}
                disabled={equipeFixa}
                onChange={(event) => alterar('id_equipe', event.target.value)}
              >
                <option value="">Selecione a equipe</option>
                {(dados.funcao === 'tecnico' ? equipesTecnicas : equipesCentral).map((e) => (
                  <option key={e.id_equipe} value={String(e.id_equipe)}>
                    {e.nome}
                    {dados.funcao === 'tecnico' ? ` · ${e.departamento?.nome ?? ''}` : ''}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        {equipeFixa && (
          <Nota>
            A movimentação do atendente para outra Equipe ainda depende de decisão (RN §9.1); a
            Equipe atual é mantida.
          </Nota>
        )}

        {dados.funcao === 'supervisor' && (
          <fieldset className="flex flex-col gap-gutter-md">
            <legend className="mb-gutter-sm font-title text-title-md text-light-on-surface">
              Escopo de supervisão
            </legend>
            <Select
              aria-label="Nível do escopo"
              value={dados.nivel}
              onChange={(event) => alterar('nivel', event.target.value)}
            >
              <option value="equipes">Equipes</option>
              <option value="departamentos">Departamentos</option>
            </Select>
            <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
              {dados.nivel === 'equipes'
                ? equipesTecnicas.map((e) => (
                    <Checkbox
                      key={e.id_equipe}
                      label={e.nome}
                      description={e.departamento?.nome}
                      checked={dados.equipes.includes(e.id_equipe)}
                      onChange={() => alternar('equipes', e.id_equipe)}
                    />
                  ))
                : operacionais.map((d) => (
                    <Checkbox
                      key={d.id_departamento}
                      label={d.nome}
                      checked={dados.departamentos.includes(d.id_departamento)}
                      onChange={() => alternar('departamentos', d.id_departamento)}
                    />
                  ))}
            </div>
          </fieldset>
        )}

        {desatribui && <ImpactoMudanca usuario={usuario} />}

        <ErroOperacao error={alocar.error} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={alocar.isPending}>
            Cancelar
          </Button>
          <Button type="submit" loading={alocar.isPending}>
            {usuario.funcao ? 'Salvar alocação' : 'Alocar função'}
          </Button>
        </div>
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
