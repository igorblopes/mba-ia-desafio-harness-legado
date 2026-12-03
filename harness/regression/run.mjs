#!/usr/bin/env node
// npm run test:regression — regressão integrada da cópia (Passo 17, docs/regression/).
// Reúne, numa execução rastreável à revisão, as camadas que provam que o Balcão continua
// funcionando com o harness: tipos, build, unitários, integração, regressão funcional por HTTP,
// caixa-preta, front no navegador e gates. Não substitui nem muda `npm run gates` (é só uma
// das camadas) e não é gate obrigatório.
//
// Uso: npm run test:regression [-- --up] [-- --full] [-- --skip camada,...] [-- --out <pasta>]
//   --up    sobe a cópia antes (npm run up); sem ele, exige a cópia no ar para as camadas HTTP.
//   --full  inclui as suítes longas em cópias descartáveis: test:env, test:isolation,
//           test:adversarial, test:isolation:adversarial e o kit oficial (este só com git limpo).
//   Camadas: tsc-api tsc-web build-web unit integration functional blackbox frontend gates
//            (com --full: test-env test-isolation test-adversarial test-isolation-adversarial kit)
// Evidências: <out>/NN-<camada>.log, resultados.json e RESUMO.txt (padrão .balcao/regression/<data>).
// Código: 0 tudo PASS · 1 alguma camada FAIL · 2 alguma camada NOT RUN ou BLOCKED (sem FAIL).
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..', '..')
const argv = process.argv.slice(2)
const argOf = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] : null)
const skip = new Set((argOf('--skip') || '').split(',').filter(Boolean))
const full = argv.includes('--full')
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const out = path.resolve(argOf('--out') || path.join(root, '.balcao', 'regression', stamp))
fs.mkdirSync(out, { recursive: true })
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'

const git = (args) => {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' })
  return (r.stdout || '').trim()
}
const revision = git(['rev-parse', 'HEAD']) || '(sem git)'
const dirty = git(['status', '--porcelain']).split('\n').filter(Boolean)
const header = [
  `Regressão integrada — ${root}`,
  `Revisão ${revision}${dirty.length ? ` + ${dirty.length} alteração(ões) não commitada(s)` : ' (árvore limpa)'}`,
  `Node ${process.version} · ${new Date().toISOString()} · evidências em ${out}`,
].join('\n')
console.log(header)

const results = []
let n = 0
function run(id, cmd, args, opts = {}) {
  n++
  if (skip.has(id)) {
    results.push({ id, status: 'NOT RUN', detail: 'pulada com --skip' })
    console.log(`NOT RUN  ${id} (pulada com --skip)`)
    return null
  }
  const log = path.join(out, `${String(n).padStart(2, '0')}-${id}.log`)
  const t0 = Date.now()
  const r = spawnSync(cmd, args, { cwd: opts.cwd || root, encoding: 'utf8', env: { ...process.env, ...(opts.env || {}) }, maxBuffer: 256 * 1024 * 1024, shell: process.platform === 'win32' })
  const text = `$ ${cmd} ${args.join(' ')}  (cwd ${path.relative(root, opts.cwd || root) || '.'})\n${r.stdout || ''}${r.stderr || ''}`
  fs.writeFileSync(log, text)
  const secs = ((Date.now() - t0) / 1000).toFixed(1)
  let status = r.status === 0 ? 'PASS' : r.status === 2 && opts.code2 ? opts.code2 : 'FAIL'
  if (r.error) status = 'BLOCKED'
  const detail = opts.summary ? opts.summary(text) : ''
  results.push({ id, status, exit: r.status, secs: Number(secs), log: path.relative(root, log), detail })
  console.log(`${status.padEnd(8)} ${id} (${secs} s, código ${r.status})${detail ? ` — ${detail}` : ''}`)
  return { ...r, text }
}
const last = (re) => (t) => {
  const m = t.match(new RegExp(re, 'g'))
  return m ? m[m.length - 1].replace(/\s+/g, ' ').trim() : ''
}

// 0. Subida (opcional) e estado da cópia
if (argv.includes('--up')) run('up', npm, ['run', 'up'], { summary: last('Status: \\w+') })
const st = spawnSync(process.execPath, [path.join(root, 'harness/env/status.mjs'), '--json'], { cwd: root, encoding: 'utf8' })
let status = null
try {
  status = JSON.parse(st.stdout)
} catch {
  /* status ilegível */
}
const ready = status && status.overall === 'READY'
console.log(`Cópia: ${ready ? `READY (API ${status.urls.api} · front ${status.urls.web})` : `não está no ar (${status ? status.overall : 'status ilegível'}); camadas HTTP ficam BLOCKED`}`)

// 1. Estática e build
run('tsc-api', 'npx', ['tsc', '--noEmit'], { cwd: path.join(root, 'api') })
run('tsc-web', 'npx', ['tsc', '--noEmit'], { cwd: path.join(root, 'web') })
run('build-web', npm, ['run', 'build'], { cwd: path.join(root, 'web'), summary: last('built in [^\\n]+') })
// 2. Unitários e integração (esta usa o banco de testes da cópia)
run('unit', npm, ['test'], { cwd: path.join(root, 'api'), summary: last('Tests\\s+[^\\n]+') })
const blocked = (id, why) => {
  n++
  results.push({ id, status: 'BLOCKED', detail: why })
  console.log(`BLOCKED  ${id} — ${why}`)
}
if (ready) {
  run('integration', npm, ['run', 'test:integration'], { cwd: path.join(root, 'api'), summary: last('Tests\\s+[^\\n]+') })
  // 3. Funcional por HTTP, contrato (caixa-preta) e navegador
  run('functional', process.execPath, [path.join(here, 'functional.mjs'), '--out', path.join(out, 'functional.json')], { summary: last('Resultado: [^\\n]+') })
  if (!fs.existsSync(path.join(root, 'blackbox', 'node_modules'))) run('blackbox-install', npm, ['ci', '--no-audit', '--no-fund'], { cwd: path.join(root, 'blackbox') })
  run('blackbox', npm, ['test'], { cwd: path.join(root, 'blackbox'), env: { API_URL: status.urls.api }, summary: last('Tests\\s+[^\\n]+') })
  run('frontend', process.execPath, [path.join(here, 'frontend.mjs'), '--out', path.join(out, 'frontend.json'), '--shots', path.join(out, 'frontend')], { code2: 'NOT RUN', summary: (t) => last('Resultado: [^\\n]+')(t) || last('NOT RUN: [^\\n]+')(t) })
} else {
  for (const id of ['integration', 'functional', 'blackbox', 'frontend']) blocked(id, 'cópia fora do ar (rode com --up ou npm run up)')
}
// 4. Enforcement (comando oficial, sem alteração)
run('gates', npm, ['run', 'gates'], { summary: last('(APROVADO|REPROVADO|INCOMPLETO)[^\\n]*') })
// 5. Suítes longas em cópias descartáveis
if (full) {
  run('test-env', npm, ['run', 'test:env'], { summary: last('\\d+/\\d+[^\\n]*') })
  run('test-isolation', npm, ['run', 'test:isolation'], { summary: last('\\d+/\\d+[^\\n]*') })
  run('test-adversarial', npm, ['run', 'test:adversarial'], { summary: last('# pass \\d+') })
  run('test-isolation-adversarial', npm, ['run', 'test:isolation:adversarial'], { summary: last('\\d+/\\d+[^\\n]*') })
  if (dirty.length) {
    n++
    results.push({ id: 'kit', status: 'NOT RUN', detail: 'o kit oficial exige git status limpo; rode em clone limpo ou depois do commit' })
    console.log('NOT RUN  kit — git status não está limpo (o kit oficial exige árvore limpa)')
  } else run('kit', 'bash', ['kit-gates/verificar.sh', '.', 'npm run gates'], { summary: last('\\d+ de \\d+[^\\n]*') })
}

const count = (s) => results.filter((r) => r.status === s).length
const summary = `${header}\n\n${results.map((r) => `${r.status.padEnd(8)} ${r.id}${r.detail ? ` — ${r.detail}` : ''}`).join('\n')}\n\nPASS ${count('PASS')} · FAIL ${count('FAIL')} · BLOCKED ${count('BLOCKED')} · NOT RUN ${count('NOT RUN')}` +
  (full ? '' : '\nSuítes longas (test:env, test:isolation, test:adversarial, test:isolation:adversarial, kit) não incluídas: use --full.') + '\n'
fs.writeFileSync(path.join(out, 'RESUMO.txt'), summary)
fs.writeFileSync(path.join(out, 'resultados.json'), JSON.stringify({ root, revision, dirty: dirty.length, date: new Date().toISOString(), full, results }, null, 2))
console.log(`\nPASS ${count('PASS')} · FAIL ${count('FAIL')} · BLOCKED ${count('BLOCKED')} · NOT RUN ${count('NOT RUN')} — resumo em ${path.relative(root, path.join(out, 'RESUMO.txt'))}`)
process.exit(count('FAIL') ? 1 : count('BLOCKED') + count('NOT RUN') ? 2 : 0)
