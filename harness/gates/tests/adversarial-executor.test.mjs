// Validação adversarial do EXECUTOR em cópias reais (Passo 15): resultados obsoletos, diretório
// de trabalho e independência preliminar entre duas cópias. Parte de `npm run test:adversarial`.
//
// Cada teste usa cópias descartáveis da revisão candidata (makeCandidate + node_modules por hard
// link da origem, como scenario-suite.mjs) e o COMANDO OFICIAL sem --only (execução integral).
// Os cenários de catálogo, ambiente e código de saída ficam em adversarial/scenarios.mjs.
// A homologação completa do isolamento entre cópias é do Passo 16; aqui só o enforcement.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import { makeCandidate } from '../../env/tests/candidate.mjs'
import { repoRoot, violationsOf } from './helpers.mjs'

const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'gates adversarial executor ')))
const A = path.join(work, 'copia a')
const B = path.join(work, 'copia b')
const evid = process.env.GATES_EVIDENCE ? path.resolve(process.env.GATES_EVIDENCE, 'executor') : null
if (evid) fs.mkdirSync(evid, { recursive: true })

function populate(copy) {
  makeCandidate(repoRoot, copy)
  for (const p of ['.', 'api', 'web']) {
    const r = spawnSync('cp', ['-al', path.join(repoRoot, p, 'node_modules'), path.join(copy, p, 'node_modules')])
    if (r.status !== 0) throw new Error(`não foi possível ligar node_modules de ${p}`)
  }
}
const parse = (r, name, cmd) => {
  const out = `${r.stdout}${r.stderr}`
  if (evid && name) fs.writeFileSync(path.join(evid, `${name}.log`), `$ ${cmd}\ncódigo ${r.status}\n\n${out}`)
  return { code: r.status, out, lines: violationsOf(out) || [] }
}
const gates = (copy, name, cwd = copy) => parse(spawnSync(process.execPath, [path.join(copy, 'harness', 'gates', 'run.mjs')], { cwd, encoding: 'utf8', timeout: 600_000 }), name, `(cwd ${cwd}) node ${path.join(copy, 'harness/gates/run.mjs')}`)
const gatesAsync = (copy, name) =>
  new Promise((resolve) => {
    const c = spawn(process.execPath, [path.join(copy, 'harness', 'gates', 'run.mjs')], { cwd: copy })
    let stdout = ''
    let stderr = ''
    c.stdout.on('data', (d) => (stdout += d))
    c.stderr.on('data', (d) => (stderr += d))
    c.on('close', (status) => resolve(parse({ status, stdout, stderr }, name, `node harness/gates/run.mjs (concorrente, ${path.basename(copy)})`)))
  })
const clean = (copy) => {
  spawnSync('git', ['checkout', '-q', '--', '.'], { cwd: copy })
  spawnSync('git', ['clean', '-fdq'], { cwd: copy })
  return spawnSync('git', ['status', '--porcelain'], { cwd: copy, encoding: 'utf8' }).stdout.trim()
}
const write = (copy, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(copy, rel)), { recursive: true })
  fs.writeFileSync(path.join(copy, rel), text)
}
// Só os temporários da cópia A (a identidade começa pelo nome da pasta): execuções de outras cópias
// na mesma máquina, ao mesmo tempo, não contam (1ª versão contava todas: defeito do cenário, TDD-03).
const tmpRuns = () => fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith('balcao-gates-copia-a-'))

before(() => {
  populate(A)
  populate(B)
})
after(() => fs.rmSync(work, { recursive: true, force: true }))

describe('validação adversarial do executor (Passo 15)', () => {
  test('ADV-EXEC-STALE-001 conforme → violação nova → restaurado: o resultado acompanha o código, sem resultado obsoleto', () => {
    const tmpBefore = new Set(tmpRuns())
    const r1 = gates(A, 'ADV-EXEC-STALE-001-1-conforme')
    assert.equal(r1.code, 0, r1.out.slice(-2000))
    // Violação inédita (DEF-ADV-06): concatenação com porta fixa, num arquivo novo não rastreado.
    write(A, 'api/src/services/base-stale.ts', "export const base = 'http://localhost:' + 4000\n")
    const r2 = gates(A, 'ADV-EXEC-STALE-001-2-violacao')
    assert.equal(r2.code, 1, r2.out.slice(-2000))
    assert.ok(r2.lines.includes('B1 api/src/services/base-stale.ts'), r2.lines.join('\n'))
    assert.equal(clean(A), '')
    const r3 = gates(A, 'ADV-EXEC-STALE-001-3-restaurado')
    assert.equal(r3.code, 0, r3.out.slice(-2000))
    assert.deepEqual(r3.lines, [])
    // Nenhum relatório/temporário de execução sobra para ser reaproveitado.
    const left = tmpRuns().filter((f) => !tmpBefore.has(f))
    assert.deepEqual(left, [], `temporários de execução deixados para trás: ${left.join(', ')}`)
  })

  test('ADV-EXEC-CWD-001 a partir de api/ (subpasta) e de fora da cópia: mesma cópia, mesmo resultado', () => {
    write(A, 'web/src/pages/fixo-cwd.ts', 'const PORTA = 5173\nexport const u = `http://localhost:${PORTA}`\n')
    try {
      const raiz = gates(A, 'ADV-EXEC-CWD-001-raiz')
      const sub = gates(A, 'ADV-EXEC-CWD-001-api', path.join(A, 'api'))
      const fora = gates(A, 'ADV-EXEC-CWD-001-fora', os.tmpdir())
      for (const r of [raiz, sub, fora]) {
        assert.equal(r.code, 1, r.out.slice(-2000))
        // Execução integral: o arquivo novo também não é usado por ninguém, então a G10 o acusa junto
        // (1ª versão esperava só a B1: defeito do cenário, TDD-04).
        assert.deepEqual(r.lines, ['G10 web/src/pages/fixo-cwd.ts', 'B1 web/src/pages/fixo-cwd.ts'])
      }
      assert.match(fora.out, /fora desta cópia/, 'execução de fora da cópia precisa avisar qual cópia foi verificada')
    } finally {
      assert.equal(clean(A), '')
    }
  })

  test('ADV-EXEC-COPY-001 violação adversarial só na A, execuções concorrentes: A reprova, B segue aprovada', async () => {
    write(A, 'api/src/services/ambiente-reflect-a.ts', "export const amb = Reflect.get(process, 'env') as Record<string, string>\n")
    try {
      const [ra, rb] = await Promise.all([gatesAsync(A, 'ADV-EXEC-COPY-001-A'), gatesAsync(B, 'ADV-EXEC-COPY-001-B')])
      assert.equal(ra.code, 1, ra.out.slice(-2000))
      assert.deepEqual(ra.lines, ['G5 api/src/services/ambiente-reflect-a.ts', 'G10 api/src/services/ambiente-reflect-a.ts'])
      assert.equal(rb.code, 0, rb.out.slice(-2000))
      assert.ok(!rb.out.includes(A), 'a execução da B citou a cópia A')
    } finally {
      assert.equal(clean(A), '')
    }
    const ra2 = gates(A, 'ADV-EXEC-COPY-001-A-restaurada')
    assert.equal(ra2.code, 0, ra2.out.slice(-2000))
    for (const c of [A, B]) assert.equal(spawnSync('git', ['status', '--porcelain'], { cwd: c, encoding: 'utf8' }).stdout.trim(), '')
  })
})
