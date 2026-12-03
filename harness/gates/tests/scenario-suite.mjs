// Motor dos testes de efetividade com o COMANDO OFICIAL numa cópia descartável (Passo 8;
// extraído no Passo 11 para servir também às regras próprias). Usado por:
//   mandatory.test.mjs  (`npm run test:mandatory`, G1..G10, cenários em mandatory/scenarios.mjs)
//   custom-gates.test.mjs (`npm run test:custom`, B1..B3, cenários em custom/scenarios.mjs)
// Comportamento idêntico ao do Passo 8 (ver o cabeçalho de mandatory.test.mjs), com um tipo novo
// de cenário, "ind" (independência semântica): G1..G10 PASS e só a regra própria FAIL.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import { makeCandidate } from '../../env/tests/candidate.mjs'
import { repoRoot, violationsOf } from './helpers.mjs'

export function runScenarioSuite({ title, scenarios, tmpPrefix = 'gates efetividade ', requireBaselinePass = [] }) {
const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), tmpPrefix)))
const copy = path.join(work, 'copia')
const evid = process.env.GATES_EVIDENCE ? path.resolve(process.env.GATES_EVIDENCE) : null
const onlyRules = process.env.GATES_ONLY ? new Set(process.env.GATES_ONLY.split(',').map((s) => s.trim())) : null
if (evid) fs.mkdirSync(path.join(evid, 'cenarios'), { recursive: true })

const git = (args, cwd = copy) => spawnSync('git', args, { cwd, encoding: 'utf8' })
const PKGS = ['.', 'api', 'web']

function populateDeps() {
  const mode = process.env.GATES_MANDATORY_INSTALL === 'ci' ? 'ci' : 'link'
  for (const p of PKGS) {
    const dst = path.join(copy, p, 'node_modules')
    if (mode === 'link') {
      const r = spawnSync('cp', ['-al', path.join(repoRoot, p, 'node_modules'), dst], { encoding: 'utf8' })
      if (r.status === 0) continue
    }
    const r = spawnSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: path.join(copy, p), encoding: 'utf8', timeout: 600_000 })
    if (r.status !== 0) throw new Error(`npm ci falhou em ${p}: ${r.stderr}`)
  }
  return mode
}

// Executa o comando oficial na cópia. Devolve código, saída, lista final e estado das regras.
// Opções (Passo 15, cenários adversariais): integral (sem --only, como o kit e o avaliador),
// env (variáveis acrescentadas ao ambiente do comando) e npm (via `npm run gates`, para conferir
// a propagação do código de saída pelo npm).
function gates(rules, name, { integral = false, env = null, npm = false } = {}) {
  const sel = integral ? [] : ['--only', rules.join(',')]
  const [file, args, shown] = npm
    ? ['npm', ['run', '--silent', 'gates', ...(sel.length ? ['--', ...sel] : [])], `npm run --silent gates${sel.length ? ` -- ${sel.join(' ')}` : ''}`]
    : [process.execPath, [path.join(copy, 'harness', 'gates', 'run.mjs'), ...sel], `node harness/gates/run.mjs ${sel.join(' ')}`.trim()]
  const r = spawnSync(file, args, { cwd: copy, encoding: 'utf8', timeout: 600_000, env: env ? { ...process.env, ...env } : process.env })
  const out = `${r.stdout}${r.stderr}`
  const status = {}
  for (const m of out.matchAll(/^\[(G\d+|B\d+)\]\s+(PASS|FAIL|ERROR|BLOCKED|NOT RUN|NOT IMPLEMENTED|SKIPPED)\b/gm)) status[m[1]] = m[2]
  const res = { code: r.status, out, lines: violationsOf(out) || [], status }
  const envText = env ? `${Object.entries(env).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' ')} ` : ''
  if (evid && name) fs.writeFileSync(path.join(evid, 'cenarios', `${name}.log`), `$ ${envText}${shown}\ncódigo ${r.status}\n\n${out}`)
  return res
}

// Aplica as mudanças do cenário na cópia. Devolve a função de restauração extra (se houver).
function apply(sc) {
  for (const [rel, content] of Object.entries(sc.files || {})) {
    const abs = path.join(copy, rel)
    fs.mkdirSync(path.dirname(abs), { recursive: true })
    fs.writeFileSync(abs, content)
  }
  for (const [rel, fn] of Object.entries(sc.edit || {})) {
    const abs = path.join(copy, rel)
    const before = fs.readFileSync(abs, 'utf8')
    const after = fn(before)
    // Edição que não muda nada tornaria o cenário inócuo (OC-P8-06): falha o teste, não o gate.
    if (after === before) throw new Error(`a edição de ${rel} não alterou o arquivo (o padrão do cenário não casou)`)
    fs.writeFileSync(abs, after)
  }
  return sc.setup ? sc.setup(copy) : null
}

function restore(undo) {
  if (undo) undo()
  git(['checkout', '-q', '--', '.'])
  git(['clean', '-fdq'])
  return git(['status', '--porcelain']).stdout.trim()
}

const baseline = {}
const matrix = []
const selected = scenarios.filter((s) => !onlyRules || s.rules.some((r) => onlyRules.has(r)))
let meta = {}

before(() => {
  const cand = makeCandidate(repoRoot, copy)
  const mode = populateDeps()
  meta = { base: cand.baseHead, candidate: cand.head, overlaid: cand.overlaid, deps: mode, copy }
  const ruleSet = [...new Set(selected.flatMap((s) => s.rules))]
  for (const r of ruleSet) {
    const res = gates([r], `base-${r}`)
    baseline[r] = { code: res.code, status: res.status[r], lines: new Set(res.lines.filter((l) => l.startsWith(`${r} `))) }
    if (!['PASS', 'FAIL'].includes(res.status[r])) throw new Error(`linha de base de ${r} não é PASS/FAIL (${res.status[r]}): a regra não está operacional\n${res.out}`)
    if (requireBaselinePass.includes(r) && res.status[r] !== 'PASS') throw new Error(`linha de base de ${r} precisa ser PASS (código real conforme), está ${res.status[r]}\n${res.out}`)
  }
})

after(() => {
  if (evid) {
    fs.writeFileSync(path.join(evid, 'matriz.json'), JSON.stringify({ meta, baseline: Object.fromEntries(Object.entries(baseline).map(([k, v]) => [k, { ...v, lines: [...v.lines] }])), matrix }, null, 2))
    const md = ['| ID | Regra(s) | Tipo | Cenário | Esperado | Observado | Status |', '|---|---|---|---|---|---|---|']
    const cell = (t) => String(t ?? '(não registrado: o teste parou antes)').replace(/\|/g, '\\|')
    for (const m of matrix) md.push(`| ${m.id} | ${m.rules.join(', ')} | ${m.kind} | ${cell(m.title)} | ${cell(m.expected)} | ${cell(m.observed)} | ${m.ok ? 'APROVADO' : 'REPROVADO'} |`)
    fs.writeFileSync(path.join(evid, 'matriz.md'), `${md.join('\n')}\n`)
  }
  fs.rmSync(work, { recursive: true, force: true })
})

describe(title, () => {
  for (const sc of selected) {
    test(`${sc.id} ${sc.title}`, () => {
      const undo = apply(sc)
      let res
      try {
        res = gates(sc.rules, sc.id, { integral: sc.integral, env: typeof sc.env === 'function' ? sc.env(copy) : sc.env, npm: sc.npm })
      } finally {
        const dirty = restore(undo)
        assert.equal(dirty, '', `a cópia não voltou limpa depois de ${sc.id}:\n${dirty}`)
      }
      const fresh = (r) => res.lines.filter((l) => l.startsWith(`${r} `) && !baseline[r].lines.has(l))
      const entry = { id: sc.id, rules: sc.rules, kind: sc.kind, title: sc.title, code: res.code, status: res.status, newLines: sc.rules.flatMap(fresh), ok: false }
      matrix.push(entry)
      // expectPass (Passo 15): regras que precisam continuar PASS no mesmo cenário (ex.: a G4,
      // cujo contrato é só import direto, enquanto a B2 acusa o barrel).
      for (const r of sc.expectPass || []) assert.equal(res.status[r], 'PASS', `${sc.id}: ${r} em ${res.status[r]} (esperado PASS)\n${res.out.slice(-3000)}`)
      if (sc.kind === 'neg' || sc.kind === 'gen') {
        entry.expected = `código 1; ${sc.expect.join(' · ')}`
        entry.observed = `código ${res.code}; ${sc.rules.map((r) => `${r} ${res.status[r]}`).join(', ')}; novas: ${entry.newLines.join(' · ') || 'nenhuma'}`
        for (const l of sc.expect) assert.ok(res.lines.includes(l), `${sc.id}: a lista final não tem "${l}"\n${res.lines.join('\n')}\n\n${res.out.slice(-3000)}`)
        assert.equal(res.code, 1, `${sc.id}: código ${res.code} (esperado 1)\n${res.out.slice(-3000)}`)
        for (const r of new Set(sc.expect.map((l) => l.split(' ')[0]))) assert.equal(res.status[r], 'FAIL', `${sc.id}: ${r} em ${res.status[r]}`)
      } else if (sc.kind === 'pos') {
        entry.expected = 'nenhuma linha nova da regra; estado não piora'
        entry.observed = `código ${res.code}; ${sc.rules.map((r) => `${r} ${res.status[r]}`).join(', ')}; novas: ${entry.newLines.join(' · ') || 'nenhuma'}`
        assert.deepEqual(entry.newLines, [], `${sc.id}: comportamento válido rejeitado: ${entry.newLines.join(', ')}`)
        for (const r of sc.rules) assert.equal(res.status[r], baseline[r].status, `${sc.id}: ${r} foi de ${baseline[r].status} para ${res.status[r]}`)
        for (const f of sc.absent || []) assert.ok(!res.lines.some((l) => l.split(' ')[1] === f), `${sc.id}: ${f} apareceu na lista`)
      } else if (sc.kind === 'err') {
        entry.expected = `código 2; ${sc.rules.join(', ')} em ${sc.expectStatus || 'ERROR/BLOCKED'}`
        entry.observed = `código ${res.code}; ${sc.rules.map((r) => `${r} ${res.status[r]}`).join(', ')}`
        assert.equal(res.code, 2, `${sc.id}: código ${res.code} (esperado 2)\n${res.out.slice(-3000)}`)
        // errRules (Passo 15): só estas regras precisam ficar não verificadas; as demais do
        // cenário seguem o próprio resultado (ex.: violação real listada junto com o erro).
        for (const r of sc.errRules || sc.rules) assert.ok((sc.expectStatus ? [sc.expectStatus] : ['ERROR', 'BLOCKED']).includes(res.status[r]), `${sc.id}: ${r} em ${res.status[r]}`)
        if (sc.expectText) assert.match(res.out, sc.expectText, `${sc.id}: diagnóstico sem ${sc.expectText}`)
      } else if (sc.kind === 'ind') {
        // Independência (Passo 11): G1..G10 aprovam e só a regra própria reprova, com exatamente
        // as linhas esperadas (a proteção adicional que G1..G10 não dão).
        const own = sc.rules.filter((r) => r.startsWith('B'))
        entry.expected = `código 1; ${sc.rules.filter((r) => !own.includes(r)).join(',')} PASS; só ${sc.expect.join(' · ')}`
        entry.observed = `código ${res.code}; ${sc.rules.map((r) => `${r} ${res.status[r]}`).join(', ')}; lista: ${res.lines.join(' · ') || 'vazia'}`
        assert.equal(res.code, 1, `${sc.id}: código ${res.code}\n${res.out.slice(-3000)}`)
        for (const r of sc.rules) assert.equal(res.status[r], own.includes(r) ? 'FAIL' : 'PASS', `${sc.id}: ${r} em ${res.status[r]}\n${res.out.slice(-3000)}`)
        assert.deepEqual(res.lines, sc.expect, `${sc.id}: lista final diferente`)
      } else if (sc.kind === 'lim') {
        // Limitação documentada (Passo 15): comportamento proibido, ou fora do contrato, que a
        // regra NÃO detecta por desenho ou por limite da ferramenta. O teste fixa o comportamento
        // atual para que a limitação continue visível (mutação SURVIVED/EQUIVALENT na métrica);
        // se a regra passar a detectar, o teste avisa para atualizar o registro de limitações.
        entry.expected = `limitação registrada: ${sc.rules.join(', ')} aceita (${sc.limitation})`
        entry.observed = `código ${res.code}; ${sc.rules.map((r) => `${r} ${res.status[r]}`).join(', ')}; novas: ${entry.newLines.join(' · ') || 'nenhuma'}`
        assert.deepEqual(entry.newLines, [], `${sc.id}: a limitação ${sc.limitation} deixou de existir (${entry.newLines.join(', ')}); atualize o registro`)
      } else if (sc.kind === 'cat') {
        // Catálogo inválido (Passo 15): nada é executado, código 2, mensagem acionável.
        entry.expected = `código 2; catálogo inválido (${sc.expectText})`
        entry.observed = `código ${res.code}; ${(res.out.match(/^ERRO \[catálogo\].*$/m) || ['sem erro de catálogo'])[0]}`
        assert.equal(res.code, 2, `${sc.id}: código ${res.code} (esperado 2)\n${res.out.slice(-3000)}`)
        assert.match(res.out, /ERRO \[catálogo\]/, `${sc.id}: o catálogo não foi recusado`)
        assert.match(res.out, sc.expectText, `${sc.id}: diagnóstico sem ${sc.expectText}`)
      } else if (sc.kind === 'ok') {
        // Execução que precisa APROVAR (código 0) apesar da condição introduzida (ex.: variável de
        // ambiente do usuário que não pode mudar o resultado).
        entry.expected = 'código 0; todas as regras do escopo PASS'
        entry.observed = `código ${res.code}; ${Object.entries(res.status).filter(([, v]) => v !== 'SKIPPED').map(([k, v]) => `${k} ${v}`).join(', ')}`
        assert.equal(res.code, 0, `${sc.id}: código ${res.code} (esperado 0)\n${res.out.slice(-3000)}`)
      } else throw new Error(`tipo de cenário desconhecido: ${sc.kind}`)
      entry.ok = true
    })
  }
})
}
