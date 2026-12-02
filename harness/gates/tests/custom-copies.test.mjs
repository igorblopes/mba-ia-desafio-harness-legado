// Independência das regras próprias entre cópias (B1-COP-001, B2-COP-001, B3-COP-001; Passo 11).
//
// Duas cópias DESCARTÁVEIS da revisão candidata, como o avaliador: copia-a (clone + alterações não
// commitadas) e copia-b (git worktree da copia-a). As dependências entram por hard link da origem
// (os gates não escrevem em node_modules). Para cada regra própria, o exemplo versionado de
// harness/violacoes/ é aplicado numa só cópia; as duas rodam o COMANDO OFICIAL (npm run gates,
// execução integral) AO MESMO TEMPO; a cópia com a violação reprova com a linha "B<n> <arquivo>" e
// a outra continua aprovada; depois a violação é removida e as duas voltam a aprovar. A cópia que
// recebe a violação alterna (A, B, A) para cobrir os dois sentidos.
// Evidências: GATES_EVIDENCE=<pasta> grava a saída de cada execução.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, describe, test } from 'node:test'
import { makeCandidate } from '../../env/tests/candidate.mjs'
import { repoRoot, violationsOf } from './helpers.mjs'

const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'gates proprias copias ')))
const A = path.join(work, 'copia-a')
const B = path.join(work, 'copia-b')
const evid = process.env.GATES_EVIDENCE ? path.resolve(process.env.GATES_EVIDENCE) : null
if (evid) fs.mkdirSync(evid, { recursive: true })
after(() => {
  spawnSync('git', ['worktree', 'remove', '--force', B], { cwd: A })
  fs.rmSync(work, { recursive: true, force: true })
})

const cand = makeCandidate(repoRoot, A)
const wt = spawnSync('git', ['worktree', 'add', '-q', '../copia-b'], { cwd: A, encoding: 'utf8' })
if (wt.status !== 0) throw new Error(`git worktree add falhou: ${wt.stderr}`)
for (const c of [A, B]) {
  for (const p of ['.', 'api', 'web']) {
    const r = spawnSync('cp', ['-al', path.join(repoRoot, p, 'node_modules'), path.join(c, p, 'node_modules')], { encoding: 'utf8' })
    if (r.status !== 0) throw new Error(`cópia de node_modules falhou (${c}/${p}): ${r.stderr}`)
  }
}

let seq = 0
// Roda o comando oficial (run.mjs da própria cópia, execução integral) nas cópias pedidas, ao mesmo tempo.
const gatesAt = (copies, label) =>
  Promise.all(
    copies.map(
      (copy) =>
        new Promise((resolve) => {
          const c = spawn(process.execPath, [path.join(copy, 'harness', 'gates', 'run.mjs')], { cwd: copy })
          let out = ''
          c.stdout.on('data', (b) => (out += b))
          c.stderr.on('data', (b) => (out += b))
          c.on('close', (code) => {
            const name = `${String(++seq).padStart(2, '0')}-${label}-${copy === A ? 'A' : 'B'}`
            if (evid) fs.writeFileSync(path.join(evid, `${name}.log`), `$ node harness/gates/run.mjs   (cwd ${copy}; concorrente com: ${copies.length - 1} outra)\ncódigo ${code}\n\n${out}`)
            resolve({ code, out, lines: violationsOf(out) || [], tmp: (/Temporários \.+ (\S+)/.exec(out) || [])[1], id: (/Cópia \.+ (\S+)/.exec(out) || [])[1] })
          })
        }),
    ),
  )
const status = (c) => spawnSync('git', ['status', '--porcelain'], { cwd: c, encoding: 'utf8' }).stdout.trim()
const example = (name) => {
  const base = path.join(repoRoot, 'harness', 'violacoes', name, 'arquivos')
  const out = []
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name.endsWith('.modelo')) out.push([path.relative(base, p).replace(/\.modelo$/, '').split(path.sep).join('/'), fs.readFileSync(p, 'utf8')])
    }
  }
  walk(base)
  return out
}
if (evid) fs.writeFileSync(path.join(evid, '00-copias.txt'), `origem ${repoRoot} (HEAD ${cand.baseHead}; ${cand.overlaid} alteração(ões) não commitada(s))\nA=${A}\nB=${B} (worktree de A)\nnode ${process.version}\n`)

describe('regras próprias em duas cópias (execução concorrente)', () => {
  test('estado inicial: A e B aprovadas, cada uma com a própria identidade e o próprio temporário', async () => {
    const [a, b] = await gatesAt([A, B], 'inicial')
    assert.equal(a.code, 0, a.out.slice(-3000))
    assert.equal(b.code, 0, b.out.slice(-3000))
    assert.notEqual(a.id, b.id)
    assert.notEqual(a.tmp, b.tmp)
    for (const r of [a, b]) for (const id of ['B1', 'B2', 'B3']) assert.match(r.out, new RegExp(`\\[${id}\\] +PASS`))
  })

  for (const [rule, name, target] of [
    ['B1', 'B1-a-url-fixa-no-front', 'A'],
    ['B2', 'B2-a-job-com-prisma', 'B'],
    ['B3', 'B3-a-fetch-na-pagina', 'A'],
  ]) {
    test(`${rule}-COP-001 violação de ${rule} só na cópia ${target}: ela reprova, a outra continua aprovada; restauração`, async () => {
      const dirty = target === 'A' ? A : B
      const clean = target === 'A' ? B : A
      const files = example(name)
      for (const [rel, content] of files) {
        fs.mkdirSync(path.dirname(path.join(dirty, rel)), { recursive: true })
        fs.writeFileSync(path.join(dirty, rel), content)
      }
      let d, c
      try {
        ;[d, c] = await gatesAt([dirty, clean], `${rule}-violacao-em-${target}`)
      } finally {
        for (const [rel] of files) fs.rmSync(path.join(dirty, rel), { force: true })
      }
      assert.equal(d.code, 1, d.out.slice(-3000))
      for (const [rel] of files) assert.ok(d.lines.includes(`${rule} ${rel}`), `${rule}: lista final de ${target} sem "${rule} ${rel}"\n${d.lines.join('\n')}`)
      assert.ok(d.lines.every((l) => /^(B\d+|G10) /.test(l)), `linhas inesperadas: ${d.lines.join(' · ')}`)
      assert.equal(c.code, 0, c.out.slice(-3000))
      assert.deepEqual(c.lines, [])
      for (const [rel] of files) assert.equal(fs.existsSync(path.join(clean, rel)), false)
      assert.equal(status(A), '')
      assert.equal(status(B), '')
      const [a2, b2] = await gatesAt([A, B], `${rule}-restaurada`)
      assert.equal(a2.code, 0, a2.out.slice(-3000))
      assert.equal(b2.code, 0, b2.out.slice(-3000))
    })
  }
})
