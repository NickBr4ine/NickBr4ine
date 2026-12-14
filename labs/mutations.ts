import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Change one rule at a time. Only temporary copies are edited.
const mutations = [
  ['triage', 'second.matched.length < 2', 'second.matched.length < 1'],
  ['triage', 'second.matched.length < 2', 'second.matched.length < 3'],
  ['triage', 'best.matched.length < 3', 'best.matched.length < 2'],
  ['triage', 'best.matched.length < 3', 'best.matched.length < 4'],
  ['triage', 'shared.length < 3', 'shared.length < 2'],
  ['triage', 'slice(0, 6)', 'slice(0, 7)'],
  ['triage', 'text.length > 2000', 'text.length >= 2000'],
  ['qa', 'if (approved) covered.add(s.requirementId)',
    'if (approved) covered.add(s.requirementId); else covered.delete(s.requirementId)'],
  ['qa', 'covered.size / byId.size', 'covered.size / 3'],
] as const

const root = fileURLToPath(new URL('.', import.meta.url))
const copy = mkdtempSync(join(tmpdir(), 'agent-labs-'))

function suite(project: string) {
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', project + '/' + project + '.test.ts'], {
    cwd: copy, encoding: 'utf8',
  })
  if (result.error || !result.stdout.includes('# tests ') || result.signal) {
    throw result.error ?? new Error('Falha ao executar a suíte de ' + project)
  }
  return result
}

try {
  for (const path of ['core', 'qa', 'triage', 'package.json']) {
    cpSync(join(root, path), join(copy, path), { recursive: true })
  }
  for (const name of ['qa', 'triage']) {
    if (suite(name).status !== 0) throw new Error('Os testes originais falharam em ' + name)
  }
  let detected = 0
  for (const [project, original, change] of mutations) {
    const file = join(copy, project, 'index.ts')
    const code = readFileSync(file, 'utf8')
    if (code.split(original).length !== 2) throw new Error('Atualize a mutação de ' + original)
    writeFileSync(file, code.replace(original, change))
    const { status, stdout } = suite(project)
    writeFileSync(file, code)
    if (status === 0) {
      console.error('Sem detecção:', project, change)
    } else if (stdout.includes('ERR_ASSERTION')) {
      detected++
      console.log('Detectada:', project, change)
    } else {
      throw new Error('Falha inesperada na mutação de ' + original + '\n' + stdout)
    }
  }
  console.log(`${detected}/${mutations.length} alterações detectadas`)
  if (detected !== mutations.length) process.exitCode = 1
} finally {
  rmSync(copy, { recursive: true, force: true })
}
