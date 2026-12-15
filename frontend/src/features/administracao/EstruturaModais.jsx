import { CadastroModal, SituacaoModal } from './CadastroModais'

/*
 * Modais de Departamentos e Equipes, usados nas listas e nos detalhes. São
 * cadastros estruturais: não definem função operacional nem supervisor.
 */

export function DepartamentoModal({ departamento, onClose }) {
  return (
    <CadastroModal
      cadastro="departamentos"
      registro={departamento && { ...departamento, id: departamento.id_departamento }}
      description="Cadastro estrutural. Os supervisores são definidos na Alocação, pelo Gerente."
      onClose={onClose}
    />
  )
}

export function DepartamentoSituacao({ departamento, onClose }) {
  return (
    <SituacaoModal
      cadastro="departamentos"
      registro={{ ...departamento, id: departamento.id_departamento }}
      aviso="O departamento deixa de receber novas equipes e supervisores. Não pode haver equipes ativas, supervisores nem Demandas ativas."
      onClose={onClose}
    />
  )
}

export function EquipeModal({ equipe, departamentos, onClose }) {
  return (
    <CadastroModal
      cadastro="equipes"
      registro={equipe && { ...equipe, id: equipe.id_equipe }}
      // A Central mantém só as equipes padrão; o departamento atual continua na lista.
      departamentos={departamentos.filter(
        (d) => !d.padrao && (d.ativo || d.id_departamento === equipe?.id_departamento),
      )}
      description="Cadastro estrutural. Membros e supervisores são definidos na Alocação, pelo Gerente."
      onClose={onClose}
    />
  )
}

export function EquipeSituacao({ equipe, onClose }) {
  return (
    <SituacaoModal
      cadastro="equipes"
      registro={{ ...equipe, id: equipe.id_equipe }}
      aviso="A equipe deixa de receber Demandas e alocações. Não pode haver Demandas ativas, membros, supervisores nem subcategorias atendidas."
      onClose={onClose}
    />
  )
}
