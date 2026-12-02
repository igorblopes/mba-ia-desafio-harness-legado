// Independência do executor entre cópias (EXEC-022..024, EXEC-026..028).
// Cria cópias DESCARTÁVEIS da revisão candidata em os.tmpdir(), como o avaliador:
//   copia-a  clone da revisão candidata (inclui as alterações ainda não commitadas)
//   copia-b  git worktree add ../copia-b, a partir da copia-a
// Exercita o comando oficial (run.mjs) e um catálogo controlado (fixtures/copy-cli.mjs) que usa
// o MESMO resolveContext(). Não sobe o ambiente da aplicação (nada de Docker, .env ou portas).
// Evidências: se GATES_EVIDENCE=<pasta>, grava a saída de cada comando lá.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, describe, test } from 'node:test'
import { makeCandidate } from '../../env/tests/candidate.mjs'
import { fixtures, repoRoot } from './helpers.mjs'

const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'gates copias ')))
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

const MARK_FILE = 'api/src/services/marcador-teste-gates.ts'
const MARK = ['GATES', 'TESTE', 'MARCADOR'].join('_')
let seq = 0
const save = (name, r) => {
  if (!evid) return
  fs.writeFileSync(path.join(evid, `${String(++seq).padStart(2, '0')}-${name}.log`), `$ ${r.cmd}\n(cwd ${r.cwd})\ncódigo ${r.code}\n\n${r.out}`)
}
const exec = (copy, script, args, name, cwd = copy) => {
  const file = path.join(copy, ...script.split('/'))
  const r = spawnSync(process.execPath, [file, ...args], { cwd, encoding: 'utf8', timeout: 60_000 })
  const res = { code: r.status, out: `${r.stdout}${r.stderr}`, cmd: `node ${script} ${args.join(' ')}`.trim(), cwd }
  save(name, res)
  return res
}
const official = (copy, name, args = []) => exec(copy, 'harness/gates/run.mjs', args, name)
const controlled = (copy, variant, name) => exec(copy, 'harness/gates/tests/fixtures/copy-cli.mjs', [variant], name)
const execAsync = (copy, variant, name) =>
  new Promise((resolve) => {
    const file = path.join(copy, 'harness', 'gates', 'tests', 'fixtures', 'copy-cli.mjs')
    const c = spawn(process.execPath, [file, variant], { cwd: copy })
    let out = ''
    c.stdout.on('data', (b) => (out += b))
    c.stderr.on('data', (b) => (out += b))
    c.on('close', (code) => {
      const res = { code, out, cmd: `node harness/gates/tests/fixtures/copy-cli.mjs ${variant} (concorrente)`, cwd: copy }
      save(name, res)
      resolve(res)
    })
  })
const field = (out, label) => (new RegExp(`${label} \\.+ (.+)`).exec(out) || [])[1]
const scanned = (out) => Number((/SCANNED (\d+)/.exec(out) || [])[1])
const violations = (out) => out.slice(out.lastIndexOf('-- Violações (')).split('\n').slice(1).filter((l) => l && !l.startsWith('('))
const gitStatus = (copy) => spawnSync('git', ['status', '--porcelain'], { cwd: copy, encoding: 'utf8' }).stdout.trim()
const LOCKS = ['api/package-lock.json', 'web/package-lock.json', 'blackbox/package-lock.json']
const hashes = (copy) => LOCKS.map((f) => spawnSync('git', ['hash-object', f], { cwd: copy, encoding: 'utf8' }).stdout.trim())
const tree = (copy) => spawnSync('git', ['ls-files', '-s', 'api', 'web', 'blackbox', 'kit-gates'], { cwd: copy, encoding: 'utf8' }).stdout
if (evid) fs.writeFileSync(path.join(evid, '00-copias.txt'), `origem ${repoRoot} (HEAD ${cand.baseHead}; ${cand.overlaid} alteração(ões) não commitada(s) incluída(s))\nA=${A} (HEAD ${cand.head})\nB=${B} (worktree de A)\nnode ${process.version}\n`)

const before = { A: hashes(A), B: hashes(B), treeA: tree(A), treeB: tree(B) }

describe('cópias A e B', () => {
  test('EXEC-022 cada cópia resolve o próprio contexto (raiz e identidade distintas)', () => {
    const a = official(A, 'oficial-A')
    const b = official(B, 'oficial-B')
    assert.equal(a.code, 2, a.out)
    assert.equal(b.code, 2, b.out)
    assert.match(field(a.out, 'Cópia'), new RegExp(`\\(${A.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)$`))
    assert.match(field(b.out, 'Cópia'), new RegExp(`\\(${B.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)$`))
    assert.notEqual(field(a.out, 'Cópia').split(' ')[0], field(b.out, 'Cópia').split(' ')[0])
    // Cópias recém-criadas não têm node_modules: as ferramentas ficam BLOCKED e o resultado é
    // ERRO (2) em ambas — nunca aprovação nem resultado emprestado da outra cópia (Passo 8).
    for (const o of [a.out, b.out]) {
      assert.match(o, /Resultado integral: ERRO/)
      assert.match(o, /não instalada em/)
    }
    // chamada a partir da outra cópia: vale a cópia do script, com aviso
    const cross = exec(B, 'harness/gates/run.mjs', [], 'oficial-B-chamado-de-A', A)
    assert.equal(field(cross.out, 'Cópia'), field(b.out, 'Cópia'))
    assert.match(cross.out, /AVISO: o diretório atual .* está fora desta cópia/)
  })

  test('EXEC-026 ambiente da aplicação parado: sem .env, node_modules, .balcao, Docker ou portas', () => {
    for (const c of [A, B]) {
      for (const p of ['api/.env', 'api/node_modules', 'web/node_modules', '.balcao']) assert.equal(fs.existsSync(path.join(c, p)), false, `${c}/${p}`)
    }
    const a = controlled(A, 'marcador', 'controlado-A-parado')
    assert.equal(a.code, 0, a.out)
    assert.ok(scanned(a.out) > 0 || /\[marcador\] PASS/.test(a.out))
  })

  test('EXEC-023 falha introduzida só na A: A reprova com o arquivo da A; B preserva o resultado original', () => {
    const a0 = controlled(A, 'marcador', 'controlado-A-inicial')
    const b0 = controlled(B, 'marcador', 'controlado-B-inicial')
    assert.equal(a0.code, 0, a0.out)
    assert.equal(b0.code, 0, b0.out)
    fs.writeFileSync(path.join(A, MARK_FILE), `// ${MARK}\nexport const marcador = 1\n`)
    try {
      const a1 = controlled(A, 'marcador', 'controlado-A-com-falha')
      const b1 = controlled(B, 'marcador', 'controlado-B-apos-falha-em-A')
      assert.equal(a1.code, 1, a1.out)
      assert.deepEqual(violations(a1.out), [`X1 ${MARK_FILE}`])
      assert.equal(b1.code, 0, b1.out)
      assert.deepEqual(violations(b1.out), [])
      assert.equal(fs.existsSync(path.join(B, MARK_FILE)), false)
    } finally {
      fs.rmSync(path.join(A, MARK_FILE), { force: true })
    }
    const a2 = controlled(A, 'marcador', 'controlado-A-restaurada')
    assert.equal(a2.code, 0, a2.out)
    assert.equal(gitStatus(A), '')
  })

  test('cada cópia usa as próprias dependências: ferramenta instalada só na A não é usada pela B', () => {
    const pkg = path.join(A, 'node_modules', 'fake-tool')
    fs.mkdirSync(path.join(pkg, 'bin'), { recursive: true })
    fs.writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name: 'fake-tool', version: '1.2.3', bin: { 'fake-tool': 'bin/fake.mjs' } }))
    fs.copyFileSync(path.join(fixtures, 'emit.mjs'), path.join(pkg, 'bin', 'fake.mjs'))
    try {
      const a = controlled(A, 'pacote', 'pacote-A')
      const b = controlled(B, 'pacote', 'pacote-B')
      assert.equal(a.code, 0, a.out)
      assert.equal(b.code, 2, b.out)
      assert.match(b.out, /\[pacote\] BLOCKED — ferramenta fake-tool não instalada em node_modules/)
    } finally {
      fs.rmSync(path.join(A, 'node_modules'), { recursive: true, force: true })
    }
  })

  test('EXEC-024 execuções concorrentes (A × B e A × A) sem interferência', async () => {
    fs.writeFileSync(path.join(A, MARK_FILE), `// ${MARK}\nexport const marcador = 1\n`)
    try {
      for (let round = 1; round <= 3; round++) {
        const [a1, b1, a2] = await Promise.all([execAsync(A, 'marcador', `concorrente-r${round}-A1`), execAsync(B, 'marcador', `concorrente-r${round}-B`), execAsync(A, 'marcador', `concorrente-r${round}-A2`)])
        for (const a of [a1, a2]) {
          assert.equal(a.code, 1, a.out)
          assert.deepEqual(violations(a.out), [`X1 ${MARK_FILE}`])
        }
        assert.equal(b1.code, 0, b1.out)
        const tmps = [a1, b1, a2].map((r) => /Temporários \.+ (.+) \(removido\)/.exec(r.out)[1])
        assert.equal(new Set(tmps).size, 3, `pastas temporárias distintas: ${tmps.join(', ')}`)
        for (const t of tmps) assert.equal(fs.existsSync(t), false)
      }
    } finally {
      fs.rmSync(path.join(A, MARK_FILE), { force: true })
    }
  })

  test('EXEC-027/028 lockfiles e código-fonte intactos; working tree limpo nas duas cópias', () => {
    assert.deepEqual(hashes(A), before.A)
    assert.deepEqual(hashes(B), before.B)
    assert.equal(tree(A), before.treeA)
    assert.equal(tree(B), before.treeB)
    assert.equal(gitStatus(A), '')
    assert.equal(gitStatus(B), '')
    if (evid) fs.writeFileSync(path.join(evid, '99-integridade.txt'), `lockfiles A antes/depois:\n${before.A.join('\n')}\n${hashes(A).join('\n')}\nlockfiles B antes/depois:\n${before.B.join('\n')}\n${hashes(B).join('\n')}\ngit status A: "${gitStatus(A)}"\ngit status B: "${gitStatus(B)}"\n`)
  })
})
