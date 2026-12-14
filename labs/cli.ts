import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { localModel, replay, type Ask } from './core/agent.ts'
import { run as review } from './qa/index.ts'
import { run as triage } from './triage/index.ts'
import { responses as reviewExamples } from './qa/fixtures.ts'
import { responses as triageExamples } from './triage/fixtures.ts'

const workflows = {
  qa: { run: review, examples: reviewExamples },
  triage: { run: triage, examples: triageExamples },
}

const help = `Uso: node cli.ts <qa|triage> [--live [--input arquivo.json]]
Sem opções, usa respostas simuladas e não faz requisições.
Com --live, defina MODEL e, opcionalmente, MODEL_PORT (padrão 11434).`

async function main() {
  const { values, positionals } = parseArgs({
    options: { live: { type: 'boolean' }, input: { type: 'string' }, help: { type: 'boolean' } },
    allowPositionals: true,
  })
  if (values.help) return console.log(help)
  const [project] = positionals
  if (positionals.length !== 1 || (project !== 'qa' && project !== 'triage')) throw new Error(help)
  if (values.input !== undefined && !values.live) throw new Error('Uma entrada personalizada exige --live.')
  if (values.live && !process.env.MODEL?.trim()) throw new Error('Defina MODEL com o nome do modelo local.')

  const workflow = workflows[project]
  const provider = values.live
    ? localModel({ model: process.env.MODEL!, port: Number(process.env.MODEL_PORT ?? 11434) })
    : replay(workflow.examples)
  const input: unknown = values.input === undefined
    ? undefined
    : JSON.parse(await readFile(values.input, 'utf8'))
  const steps: string[] = []
  const ask: Ask = (role, instruction, data, parse) => {
    steps.push(role)
    return provider(role, instruction, data, parse)
  }
  const result = await workflow.run(ask, input)
  console.log(JSON.stringify({ project, mode: values.live ? 'local' : 'replay', steps, result }, null, 2))
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Falha ao executar o projeto.')
  process.exitCode = 1
})
