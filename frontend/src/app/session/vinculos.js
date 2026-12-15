/*
 * Vínculos (equipes e supervisão) da sessão real enquanto os dados operacionais
 * são simulados. Os IDs do banco real e os da simulação podem divergir, e as
 * telas filtram filas e equipes pelos IDs simulados. Por isso:
 * - cada vínculo real é associado ao registro simulado de mesmo nome;
 * - sem nenhum correspondente, vale o vínculo da conta simulada equivalente
 *   (evita "Nenhuma equipe disponível" para um atendente com equipe).
 * Identidade, perfil e função continuam vindo somente da API real.
 */

const mesmoNome = (a, b) => a?.trim().toLowerCase() === b?.trim().toLowerCase()

function associar(reais, registros, chaves) {
  return reais.flatMap((real) => {
    const registro = registros.find((r) => mesmoNome(r.nome, real.nome))
    if (!registro) return []
    return { ...real, ...Object.fromEntries(chaves.map((c) => [c, registro[c]])) }
  })
}

/** `simulados`: usuarioView da conta simulada equivalente, ou null sem simulação. */
export function vinculosDaSessao(real, simulados, db) {
  if (!simulados) return { equipes: real.equipes, supervisao: real.supervisao }

  const comDepartamento = (equipe) => ({
    ...equipe,
    departamento_nome: db.departamentos.find((d) => d.id_departamento === equipe.id_departamento)
      ?.nome,
  })
  const equipesDe = (lista = []) => associar(lista, db.equipes, ['id_equipe', 'id_departamento'])

  const equipes = equipesDe(real.equipes)
  const supervisao = {
    equipes: equipesDe(real.supervisao.equipes),
    departamentos: associar(real.supervisao.departamentos ?? [], db.departamentos, [
      'id_departamento',
    ]),
  }
  const semSupervisao = !supervisao.equipes.length && !supervisao.departamentos.length

  return {
    equipes: equipes.length ? equipes : simulados.equipes.map(comDepartamento),
    supervisao: semSupervisao
      ? {
          equipes: simulados.supervisao.equipes.map(comDepartamento),
          departamentos: simulados.supervisao.departamentos,
        }
      : supervisao,
  }
}
