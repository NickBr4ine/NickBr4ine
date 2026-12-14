import { list, object, string, type Ask } from '../core/agent.ts'
import { sample } from './fixtures.ts'

const plan = `Proponha cenários de teste para os requisitos recebidos, incluindo valores de fronteira.
Responda em português com JSON {"scenarios":[{"id":"C1","requirementId":"R1","given":"estado inicial","when":"ação","then":"resultado observável"}]}.
Use IDs únicos por cenário e copie o ID do requisito correspondente. Cada cenário testa um requisito.`

const review = `Revise os cenários contra os requisitos originais. Refaça os cálculos e confira os limites.
Reprove resultados incorretos, vagos ou que não comprovem o requisito indicado.
Não altere os cenários. Emita exatamente uma decisão por cenário, em português.
Responda com JSON {"reviews":[{"scenarioId":"C1","approved":true,"reason":"justificativa"}]}.`

function unique<T>(items: T[], key: (item: T) => string): Map<string, T> {
  if (!items.length) throw new Error('Lista vazia.')
  const result = new Map<string, T>()
  for (const item of items) {
    const id = key(item)
    if (result.has(id)) throw new Error(`ID repetido: ${id}`)
    result.set(id, item)
  }
  return result
}

export async function run(ask: Ask, input: unknown = sample) {
  const requirements = list(object(input).requirements, value => {
    const r = object(value)
    return { id: string(r.id), text: string(r.text) }
  })
  const byId = unique(requirements, r => r.id)

  const scenarios = await ask('planner', plan, { requirements }, response => {
    const rows = list(object(response).scenarios, value => {
      const s = object(value)
      const requirementId = string(s.requirementId)
      if (!byId.has(requirementId)) throw new Error(`Requisito desconhecido: ${requirementId}`)
      return {
        id: string(s.id), requirementId,
        given: string(s.given), when: string(s.when), then: string(s.then),
      }
    })
    return unique(rows, s => s.id)
  })

  const decisions = await ask('reviewer', review, { requirements, scenarios: [...scenarios.values()] }, response => {
    const rows = list(object(response).reviews, value => {
      const r = object(value)
      const scenarioId = string(r.scenarioId)
      if (!scenarios.has(scenarioId)) throw new Error(`Cenário desconhecido: ${scenarioId}`)
      if (typeof r.approved !== 'boolean') throw new Error(`Decisão inválida: ${scenarioId}`)
      return { scenarioId, approved: r.approved, reason: string(r.reason) }
    })
    const decisions = unique(rows, r => r.scenarioId)
    if (decisions.size !== scenarios.size) throw new Error('Revisão incompleta.')
    return decisions
  })

  // Vários cenários aprovados para o mesmo requisito contam uma única vez.
  const proposed = new Set<string>()
  const covered = new Set<string>()
  const results = [...scenarios.values()].map(s => {
    const { approved, reason } = decisions.get(s.id)!
    proposed.add(s.requirementId)
    if (approved) covered.add(s.requirementId)
    return { ...s, approved, reason }
  })

  return {
    coverage: {
      total: byId.size,
      proposed: proposed.size,
      covered: covered.size,
      percent: Math.round(1000 * covered.size / byId.size) / 10,
      gaps: [...byId.keys()].filter(id => !covered.has(id)),
    },
    scenarios: results,
  }
}
