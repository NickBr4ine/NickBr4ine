import assert from 'node:assert/strict'
import test from 'node:test'
import { replay } from '../core/agent.ts'
import { responses, sample } from './fixtures.ts'
import { run } from './index.ts'

test('o caso de 23h59 cita R2, mas espera um reembolso indevido', async () => {
  const result = await run(replay(responses))
  assert.deepEqual(result.coverage, { total: 3, proposed: 3, covered: 2, percent: 66.7, gaps: ['R2'] })
  assert.deepEqual(result.scenarios.filter(s => !s.approved).map(s => s.id), ['C2'])
})

const scenario = { id: 'A', requirementId: 'R1', given: 'Reserva paga', when: 'Cancela 48h antes', then: 'Recebe o valor pago' }
const decision = { scenarioId: 'A', approved: true, reason: 'Dentro do prazo' }
const simulate = (scenarios: unknown[], reviews: unknown[]) => run(replay({
  planner: [{ scenarios }], reviewer: [{ reviews }],
}))

test('associa decisões por ID, ignora totais sugeridos e conta cada requisito apenas uma vez', async () => {
  const second = { ...scenario, id: 'B', when: 'Cancela 72h antes' }
  const result = await run(replay({
    planner: [{ scenarios: [scenario, second] }],
    reviewer: [{ reviews: [{ ...decision, scenarioId: 'B', reason: '72h' }, decision], percent: 100 }],
  }))
  assert.equal(result.scenarios[0].reason, decision.reason)
  assert.deepEqual(result.coverage, { total: 3, proposed: 1, covered: 1, percent: 33.3, gaps: ['R2', 'R3'] })
})

test('recusa entradas vazias e requisitos repetidos antes de chamar os agentes', async () => {
  await assert.rejects(run(replay({}), { requirements: [] }), /Lista vazia/)
  const r = sample.requirements[0]
  await assert.rejects(run(replay({}), { requirements: [r, r] }), /ID repetido/)
})

test('rejeita referências inventadas e IDs duplicados', async () => {
  await assert.rejects(simulate([{ ...scenario, requirementId: 'R99' }], [decision]), /Requisito desconhecido/)
  await assert.rejects(simulate([scenario, scenario], [decision]), /ID repetido/)
  await assert.rejects(simulate([scenario], [{ ...decision, scenarioId: 'X' }]), /Cenário desconhecido/)
  await assert.rejects(simulate([scenario], [decision, decision]), /ID repetido/)
})

test('rejeita revisão parcial e strings que imitam booleanos', async () => {
  await assert.rejects(simulate([scenario, { ...scenario, id: 'B' }], [decision]), /Revisão incompleta/)
  await assert.rejects(simulate([scenario], [{ ...decision, approved: 'false' }]), /Decisão inválida/)
})

for (const approvals of [[true, false], [false, true], [false, false], [true, true]]) {
  test('um requisito, dois cenários revisados fora de ordem: ' + approvals.join(', '), async () => {
    const scenarios = approvals.map((_, i) => ({ ...scenario, id: 'C' + i }))
    const reviews = scenarios.map(({ id }, i) => ({
      scenarioId: id, approved: approvals[i], reason: 'Revisado',
    })).reverse()
    const result = await run(replay({ planner: [{ scenarios }], reviewer: [{ reviews }] }), {
      requirements: [sample.requirements[0]],
    })
    const covered = approvals.some(Boolean)
    assert.deepEqual(result.coverage, {
      total: 1, proposed: 1, covered: Number(covered),
      percent: covered ? 100 : 0, gaps: covered ? [] : ['R1'],
    })
    assert.deepEqual(result.scenarios.map(s => s.approved), approvals)
  })
}
