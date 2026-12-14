import assert from 'node:assert/strict'
import test from 'node:test'
import { object, replay, type Ask } from '../core/agent.ts'
import { responses, sample, tickets } from './fixtures.ts'
import { run } from './index.ts'

test('sugere F-104 com citações verificáveis e sem modificar o catálogo', async () => {
  const original = structuredClone(tickets)
  const result = await run(replay(responses))
  assert.equal(result.decision, 'possible_duplicate')
  assert.equal(result.ticketId, 'F-104')
  assert.ok(sample.text.includes(result.feedbackQuote))
  assert.ok(tickets.some(t => t.id === result.ticketId && t.text.includes(result.ticketQuote)))
  assert.deepEqual(result.shared, ['duplica', 'lancamentos', 'cartao'])
  assert.deepEqual(tickets, original)
})

test('palavras inventadas, repetições e diferenças de caixa não inflam a pontuação', async () => {
  const ask = replay({ search: [{ terms: ['CSV', 'csv', 'extrato', 'duplica', 'CARTÃO'] }] })
  const result = await run(ask, { text: 'O extrato em csv falhou.' })
  assert.equal(result.decision, 'human_review')
  assert.deepEqual(result.trace.terms, ['csv', 'extrato'])
})

test('empate entre F-121 e F-137 interrompe a triagem antes da segunda chamada', async () => {
  const ask = replay({ search: [{ terms: ['calendário', 'trava', 'filtrar'] }] })
  const result = await run(ask, { text: 'Meu calendário trava ao filtrar.' })
  assert.equal(result.decision, 'human_review')
  assert.deepEqual(result.trace.matches.map(hit => hit.id), ['F-121', 'F-137'])
})

test('respeita a dúvida do modelo mesmo com uma forte coincidência de palavras', async () => {
  const ask = replay({ ...responses, triage: [{ decision: 'human_review' }] })
  assert.equal((await run(ask)).decision, 'human_review')
})

for (const [label, change] of [
  ['identificador inventado', { ticketId: 'F-999' }],
  ['citação ausente', { ticketQuote: undefined }],
  ['citação alterada', { feedbackQuote: 'são três cobranças repetidas' }],
  ['citação insuficiente', { ticketQuote: 'CSV' }],
] as const) {
  test(`encaminha para revisão quando há ${label}`, async () => {
    const proposal = { ...object(responses.triage[0]), ...change }
    const result = await run(replay({ ...responses, triage: [proposal] }))
    assert.equal(result.decision, 'human_review')
  })
}

test('rejeita texto em branco antes de consultar o modelo', async () => {
  await assert.rejects(run(replay({}), { text: '  ' }), /texto não vazio/)
})

test('uma citação não pode obter o termo duplica cortando a palavra duplicado', async () => {
  const ask = replay({
    search: [{ terms: ['extrato', 'cartão', 'duplica'] }],
    triage: [{
      decision: 'possible_duplicate', ticketId: 'F-104',
      feedbackQuote: 'O extrato do cartão duplica',
      ticketQuote: 'extrato em CSV duplica os lançamentos do cartão',
    }],
  })
  const result = await run(ask, { text: 'O filtro duplica. O extrato do cartão duplicado já foi corrigido.' })
  assert.equal(result.decision, 'human_review')
})

test('uma citação do chamado não pode cortar o início de uma palavra', async () => {
  const data = object(responses.triage[0])
  const ask = replay({ ...responses, triage: [{ ...data, ticketQuote: 'trato em CSV duplica os lançamentos do cartão' }] })
  assert.equal((await run(ask)).decision, 'human_review')
})

test('aceita a segunda ocorrência completa depois de uma coincidência parcial', async () => {
  const input = { text: 'Microarquivo duplica os lançamentos do cartão. ' + sample.text }
  const data = object(responses.triage[0])
  const ask = replay({ ...responses, triage: [{ ...data, feedbackQuote: 'arquivo duplica os lançamentos do cartão' }] })
  assert.equal((await run(ask, input)).decision, 'possible_duplicate')
})

function onlySearch(terms: string[]): Ask {
  const ask = replay({ search: [{ terms }] })
  return (role, prompt, data, parse) => {
    assert.equal(role, 'search', 'uma correspondência fraca não deve chamar o segundo agente')
    return ask(role, prompt, data, parse)
  }
}

test('um termo de vantagem é insuficiente, mesmo com quatro coincidências', async () => {
  const terms = ['calendário', 'trava', 'filtrar', 'equipe']
  const result = await run(onlySearch(terms), { text: tickets[2].text })
  assert.deepEqual(result.trace.matches.map(hit => hit.matched.length), [4, 3])
  assert.equal(result.decision, 'human_review')
})

test('dois termos em comum não justificam uma segunda chamada', async () => {
  const terms = ['duplica', 'lançamentos']
  const result = await run(onlySearch(terms), { text: 'Duplica lançamentos.' })
  assert.deepEqual(result.trace.matches.map(hit => hit.matched.length), [2])
  assert.equal(result.decision, 'human_review')
})

const text = 'O extrato duplica lançamentos.'
for (const [feedbackQuote, expected] of [
  [text, 'possible_duplicate'],
  ['duplica lançamentos', 'human_review'],
] as const) {
  test('três termos na busca e dois de vantagem, citação: ' + feedbackQuote, async () => {
    const terms = ['extrato', 'duplica', 'lançamentos']
    const proposal = {
      decision: 'possible_duplicate', ticketId: 'F-104', feedbackQuote, ticketQuote: tickets[0].text,
    }
    const result = await run(replay({ search: [{ terms }], triage: [proposal] }), { text })
    assert.deepEqual(result.trace.matches.map(hit => hit.matched.length), [3, 1])
    assert.equal(result.decision, expected)
  })
}

test('2.000 caracteres entram, 2.001 são recusados antes da busca', async () => {
  await assert.doesNotReject(run(onlySearch([]), { text: 'x'.repeat(2000) }))
  await assert.rejects(run(replay({}), { text: 'x'.repeat(2001) }), /2000/)
})

test('aplica o limite de seis termos válidos distintos', async () => {
  const terms = ['um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito']
  const result = await run(onlySearch(terms), { text: terms.join(' ') })
  assert.deepEqual(result.trace.terms, ['dois', 'tres', 'quatro', 'cinco', 'seis', 'sete'])
})
