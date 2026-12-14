import assert from 'node:assert/strict'
import { once } from 'node:events'
import { spawnSync } from 'node:child_process'
import { createServer } from 'node:http'
import test from 'node:test'
import { localModel, object, replay, string } from './agent.ts'

test('o replay isola as filas e recusa chamadas extras', async () => {
  const fixtures = { probe: [{ ok: true }] }
  const ask = replay(fixtures)
  const response = await ask('probe', '', {}, object)
  response.ok = false
  await assert.rejects(ask('probe', '', {}, object), /Sem resposta/)
  assert.deepEqual(await replay(fixtures)('probe', '', {}, object), { ok: true })
})

test('o modelo recebe instruções separadas dos dados e devolve uma resposta validada', async t => {
  const requests: { path?: string; method?: string; body: unknown }[] = []
  const server = createServer(async (req, res) => {
    let raw = ''
    for await (const part of req) raw += part
    requests.push({ path: req.url, method: req.method, body: JSON.parse(raw) })
    if (requests.length === 3) return res.writeHead(503).end()
    const content = requests.length === 1 ? '{"answer":"ok"}' : 'inválido'
    res.end(JSON.stringify({ choices: [{ message: { content } }] }))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close() })
  const address = server.address()
  assert(address && typeof address !== 'string')
  const ask = localModel({ model: 'test', port: address.port })
  const data = { comment: 'conteúdo de exemplo' }
  const result = await ask('check', 'Analise.', data, value => string(object(value).answer))
  assert.equal(result, 'ok')
  assert.equal(requests[0].path, '/v1/chat/completions')
  assert.equal(requests[0].method, 'POST')
  const body = object(requests[0].body)
  assert.equal(body.model, 'test')
  const messages = body.messages
  assert(Array.isArray(messages))
  assert.match(messages[0].content, /Analise\./)
  assert.deepEqual(messages[1], { role: 'user', content: JSON.stringify(data) })
  await assert.rejects(ask('check', '', data, object), /JSON válido/)
  await assert.rejects(ask('check', '', data, object), /503/)
})

test('configurações inválidas falham antes da requisição', () => {
  assert.throws(() => localModel({ model: ' ' }))
  for (const port of [-1, NaN, 1.5, 65536]) assert.throws(() => localModel({ model: 'test', port }))
})

test('a CLI distingue a simulação e recusa usar exemplos com dados personalizados', () => {
  const cli = (...args: string[]) => spawnSync(process.execPath, ['cli.ts', ...args], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8', env: { MODEL: '' },
  })
  for (const project of ['qa', 'triage']) {
    const demo = cli(project)
    assert.equal(demo.status, 0, demo.stderr)
    assert.equal(JSON.parse(demo.stdout).mode, 'replay')
  }
  assert.match(cli('qa', '--input', 'anything.json').stderr, /exige --live/)
  assert.match(cli('triage', '--live').stderr, /Defina MODEL/)
  assert.equal(cli('unknown').status, 1)
})
