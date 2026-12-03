#!/usr/bin/env node
// npm run test:isolation:adversarial — validação ADVERSARIAL do isolamento entre cópias (Passo 16,
// docs/isolation-validation/). Complementa a suíte do Passo 6 (npm run test:isolation, ISO-001..024):
// aqui as cópias são atacadas com condições adversas controladas — mesmo nome de pasta, worktree,
// caminho que é prefixo de outro, sobrescrita de identidade, projeto Compose impostor, porta tomada
// na janela de corrida, porta explícita disputada, registros e trava forjados, subida morta com
// SIGKILL, ambiente do shell conflitante, .env inválido, worker interrompido, banco parado por
// fora, violações de gate em uma só cópia, ferramenta ausente, gates concorrentes, derrubada com a
// outra cópia sob uso — sempre conferindo a OUTRA cópia e os recursos externos de controle.
//
// Só usa cópias DESCARTÁVEIS em os.tmpdir() (como o Passo 6) e recursos de controle criados pela
// própria suíte (processo, container, rede, volume e pasta com o prefixo p16-controle-<tag>), que
// ela mesma remove no fim. Nunca usa limpeza global (prune, killall) nem encerra processo por porta.
//   A  ws-a/balcao      clone da revisão candidata
//   B  ws-b/balcao      git worktree de A (mesmo nome de pasta de A, como o avaliador)
//   C  ws-a/balcao-2    clone; o caminho de A é PREFIXO do caminho de C
//   D  ws-d/balcao      clone nunca inicializado (derrubada sem recursos, projeto impostor)
//   L  link-a -> A      link simbólico para A
// Saída: uma linha por cenário ISO-ADV-* + resultados.json/catalogo.json e logs de cada comando.
// Código: 0 nenhum reprovado · 1 algum reprovado · 2 pré-condição.
// Uso: npm run test:isolation:adversarial [-- --keep] [-- --out <pasta>] [-- --only ID,ID] [-- --skip-gates-matrix]
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { makeCandidate } from './candidate.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const source = fs.realpathSync(path.resolve(here, '..', '..', '..'))
const argv = process.argv.slice(2)
const keep = argv.includes('--keep')
const skipMatrix = argv.includes('--skip-gates-matrix')
const argOf = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] : null)
const only = argOf('--only') ? new Set(argOf('--only').split(',')) : null
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const sh = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts })
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}`.trim(), stdout: (r.stdout || '').trim() }
}

if (sh('docker', ['info', '--format', '{{.ServerVersion}}']).code !== 0) {
  console.error('Pré-condição: Docker daemon acessível.')
  process.exit(2)
}
if (process.platform === 'win32') {
  console.error('Pré-condição: Linux/macOS (a suíte lê /proc e grupos de processos).')
  process.exit(2)
}

const tag = Date.now().toString(36)
const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'balcao-isoadv-')))
const evid = path.resolve(argOf('--out') || `${work}-evidencias`)
fs.mkdirSync(evid, { recursive: true })
const A = path.join(work, 'ws-a', 'balcao')
const B = path.join(work, 'ws-b', 'balcao')
const C = path.join(work, 'ws-a', 'balcao-2')
const D = path.join(work, 'ws-d', 'balcao')
const L = path.join(work, 'link-a')
for (const d of [A, B, C, D]) fs.mkdirSync(path.dirname(d), { recursive: true })
const candA = makeCandidate(source, A)
const wt = sh('git', ['worktree', 'add', '-q', path.relative(A, B)], { cwd: A })
if (wt.code !== 0) {
  console.error(`git worktree add falhou: ${wt.out}`)
  process.exit(2)
}
makeCandidate(source, C)
makeCandidate(source, D)
fs.symlinkSync(A, L)
const NAME = { [A]: 'A', [B]: 'B', [C]: 'C', [D]: 'D', [L]: 'L' }
const header = `Origem ${source} (HEAD ${candA.baseHead}; ${candA.overlaid} alteração(ões) não commitada(s) incluída(s))\n` +
  `A=${A} (HEAD ${candA.head})\nB=${B} (worktree de A)\nC=${C}\nD=${D}\nL=${L} -> A\nEvidências: ${evid}`
console.log(header)

// ---------- utilidades ----------
let seq = 0
const logName = (copy, cmd) => `${String(++seq).padStart(3, '0')}-${NAME[copy] || 'x'}-${cmd}.log`
const save = (name, text) => fs.writeFileSync(path.join(evid, `${String(++seq).padStart(3, '0')}-${name}`), text)
function harness(copy, cmd, { env = {}, args = [], cwd = copy, unset = [] } = {}) {
  const e = { ...process.env, ...env }
  for (const k of unset) delete e[k]
  const r = spawnSync(process.execPath, [path.join(copy, 'harness', 'env', `${cmd}.mjs`), ...args], { cwd, encoding: 'utf8', env: e, timeout: 900_000 })
  const out = `${r.stdout || ''}${r.stderr || ''}`
  const file = logName(copy, cmd)
  fs.writeFileSync(path.join(evid, file), `$ (${cwd}) npm run ${cmd} ${args.join(' ')} ${JSON.stringify(env)}\n${out}\nexit=${r.status}\n`)
  return { code: r.status, out, log: file }
}
function harnessAsync(copy, cmd, { env = {}, args = [], onLine } = {}) {
  const child = spawn(process.execPath, [path.join(copy, 'harness', 'env', `${cmd}.mjs`), ...args], { cwd: copy, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
  let out = ''
  const file = logName(copy, `${cmd}-async`)
  const done = new Promise((resolve) => {
    const feed = (d) => {
      const before = out
      out += d
      if (onLine) for (const l of out.slice(before.lastIndexOf('\n') + 1).split('\n').slice(0, -1)) onLine(l, child)
    }
    child.stdout.on('data', feed)
    child.stderr.on('data', feed)
    child.on('close', (code, signal) => {
      fs.writeFileSync(path.join(evid, file), `$ (${copy}) npm run ${cmd} ${args.join(' ')} ${JSON.stringify(env)} [assíncrono]\n${out}\nexit=${code} sinal=${signal}\n`)
      resolve({ code, signal, out, log: file })
    })
  })
  return { child, done }
}
function status(copy, cwd = copy) {
  const r = spawnSync(process.execPath, [path.join(copy, 'harness', 'env', 'status.mjs'), '--json'], { cwd, encoding: 'utf8' })
  try {
    return { code: r.status, ...JSON.parse(r.stdout) }
  } catch {
    return { code: r.status, overall: 'ERRO', raw: r.stdout + r.stderr }
  }
}
const inst = (copy) => JSON.parse(fs.readFileSync(path.join(copy, '.balcao', 'instance.json'), 'utf8'))
const record = (copy, svc) => { try { return JSON.parse(fs.readFileSync(path.join(copy, '.balcao', 'run', `${svc}.json`), 'utf8')) } catch { return null } }
const pids = (copy) => Object.fromEntries(['api', 'worker', 'web'].map((s) => [s, record(copy, s)?.pid ?? null]))
const alive = (pid) => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
const apiUrl = (copy) => `http://localhost:${inst(copy).ports.api}`
const transportRetries = []
async function call(copy, p, { token, json, method } = {}) {
  const h = {}
  if (token) h.Authorization = `Bearer ${token}`
  let body
  if (json !== undefined) { h['Content-Type'] = 'application/json'; body = JSON.stringify(json) }
  const go = () => fetch(`${apiUrl(copy)}${p}`, { method: method || (body ? 'POST' : 'GET'), headers: h, body, signal: AbortSignal.timeout(10_000) })
  let res
  try {
    res = await go()
  } catch (err) {
    if (err.name !== 'TypeError') throw err
    transportRetries.push(`${NAME[copy]} ${p}: ${err.cause?.code || err.message}`)
    res = await go()
  }
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: res.status, body: data }
}
const login = async (copy, email = 'cliente@balcao.dev', password = 'Cliente@123') => {
  const r = await call(copy, '/api/auth/login', { json: { email, password } })
  return r.status === 200 ? r.body.token : null
}
const healthy = async (copy) => { try { return (await call(copy, '/api/health')).body?.db === 'ok' } catch { return false } }
function psql(copy, sql, db) {
  const i = inst(copy)
  return sh('docker', ['exec', `${i.composeProject}-db-1`, 'psql', '-U', 'balcao', '-d', db || i.dbName, '-tAc', sql]).stdout
}
async function waitFor(fn, ms, step = 500) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    const v = await fn()
    if (v) return v
    await sleep(step)
  }
  return null
}
const newTicket = async (copy, token, title) => (await call(copy, '/api/tickets', { token, json: { title, description: 'Paguei duas vezes a mesma fatura.' } })).body
const triaged = (copy, token, id, ms = 15_000) => waitFor(async () => { const r = await call(copy, `/api/tickets/${id}`, { token }); return r.body?.triageStatus === 'done' ? r.body : null }, ms)
const lockHashes = (copy) => sh('git', ['hash-object', 'package-lock.json', 'api/package-lock.json', 'web/package-lock.json', 'blackbox/package-lock.json', 'package.json', 'api/package.json', 'web/package.json'], { cwd: copy }).stdout
const porcelain = (copy) => sh('git', ['status', '--porcelain'], { cwd: copy }).stdout
const containerId = (copy) => sh('docker', ['ps', '-aq', '--no-trunc', '--filter', `label=com.docker.compose.project.working_dir=${copy}`]).stdout
const projectContainers = (project) => sh('docker', ['ps', '-aq', '--filter', `label=com.docker.compose.project=${project}`]).stdout
const volumesOf = (project) => sh('docker', ['volume', 'ls', '-q', '--filter', `label=com.docker.compose.project=${project}`]).stdout
// Ambiente EFETIVO do processo (lido do kernel, não do arquivo de configuração).
function environOf(pid) {
  try {
    return Object.fromEntries(fs.readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0').filter(Boolean).map((kv) => [kv.slice(0, kv.indexOf('=')), kv.slice(kv.indexOf('=') + 1)]))
  } catch {
    return null
  }
}
// Processos de uma cópia (qualquer processo cuja linha de comando tem "<raiz>/").
function processesOf(copy) {
  return sh('ps', ['-eo', 'pid=,pgid=,args=']).stdout.split('\n').map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
    .filter(([, , , args]) => args.includes(`${copy}${path.sep}`)).map(([, pid, pgid, args]) => ({ pid: +pid, pgid: +pgid, args }))
}
// Sinaliza o grupo de um serviço SÓ depois de confirmar que o PID registrado é da cópia de teste.
function signalService(copy, svc, sig) {
  const rec = record(copy, svc)
  const ps = sh('ps', ['-o', 'pgid=,args=', '-p', String(rec.pid)]).stdout
  const m = ps.match(/^\s*(\d+)\s+(.*)$/)
  if (!m || +m[1] !== rec.pid || !m[2].includes(`${copy}${path.sep}`)) throw new Error(`PID ${rec.pid} não confirmado como ${svc} de ${NAME[copy]}`)
  process.kill(-rec.pid, sig)
  return rec.pid
}
const listen = (port, host = '127.0.0.1') => new Promise((resolve, reject) => {
  const srv = net.createServer()
  srv.once('error', reject)
  srv.listen(port, host, () => resolve(srv))
})
const accepts = (port) => new Promise((resolve) => {
  const s = net.connect({ host: '127.0.0.1', port })
  s.setTimeout(1500, () => { s.destroy(); resolve(false) })
  s.once('connect', () => { s.destroy(); resolve(true) })
  s.once('error', () => resolve(false))
})

// ---------- gates ----------
function gatesAsync(copy, { cwd = copy, script = copy, label = NAME[copy] } = {}) {
  return new Promise((resolve) => {
    const t0 = Date.now()
    const child = spawn(process.execPath, [path.join(script, 'harness', 'gates', 'run.mjs')], { cwd, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (out += d))
    child.on('close', (code) => {
      const file = logName(copy, `gates-${label}`)
      fs.writeFileSync(path.join(evid, file), `$ (${cwd}) node ${path.join(script, 'harness/gates/run.mjs')}\n${out}\nexit=${code}\n`)
      const idx = out.search(/^-- Violações \(\d+\) --/m)
      const list = idx >= 0 ? out.slice(idx).split('\n').slice(1).map((l) => l.trim()).filter(Boolean) : []
      const tmp = (out.match(/Temporários \.+ (\S+) \((removido|mantido)[^)]*\)/) || [])
      resolve({ code, out, list, log: file, tmp: tmp[1] || null, tmpRemoved: tmp[2] === 'removido', seconds: +((Date.now() - t0) / 1000).toFixed(1) })
    })
  })
}
// `cita` usa o formato do kit: alternativas separadas por "|" (ex.: ciclo-a.ts|ciclo-b.ts)
const listed = (g, id, cita) => g.list.some((l) => l.split(/\s+/)[0] === id && (!cita || cita.split('|').some((c) => l.includes(c))))
function readManifest(vdir) {
  return Object.fromEntries(fs.readFileSync(path.join(vdir, 'manifesto'), 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
}
function walk(dir) {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
}
// Planta uma violação (formato do kit-gates/: manifesto + arquivos/*.modelo + dependencia) só em `copy`.
function plant(copy, vdir) {
  const man = readManifest(vdir)
  const base = path.join(vdir, 'arquivos')
  const created = []
  const newDirs = []
  for (const f of walk(base).filter((x) => x.endsWith('.modelo'))) {
    const dest = path.join(copy, path.relative(base, f).replace(/\.modelo$/, ''))
    let d = path.dirname(dest)
    let top = null
    while (!fs.existsSync(d)) { top = d; d = path.dirname(d) }
    if (top) newDirs.push(top)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.copyFileSync(f, dest)
    created.push(dest)
  }
  let pkg = null
  if (man.dependencia) {
    const [dir, name, ver] = man.dependencia.split(/\s+/)
    pkg = path.join(dir, 'package.json')
    const file = path.join(copy, pkg)
    const json = JSON.parse(fs.readFileSync(file, 'utf8'))
    json.dependencies = { ...(json.dependencies || {}), [name]: ver }
    fs.writeFileSync(file, JSON.stringify(json, null, 2) + '\n')
  }
  return {
    id: man.regra,
    cita: man.cita,
    undo() {
      for (const f of created) fs.rmSync(f, { force: true })
      for (const d of newDirs) fs.rmSync(d, { recursive: true, force: true })
      if (pkg) sh('git', ['checkout', '-q', '--', pkg], { cwd: copy })
    },
  }
}
const violationDirs = () => [
  ...fs.readdirSync(path.join(A, 'kit-gates', 'violacoes')).sort().map((n) => path.join(A, 'kit-gates', 'violacoes', n)),
  ...fs.readdirSync(path.join(A, 'harness', 'violacoes')).filter((n) => /^B\d/.test(n)).sort().map((n) => path.join(A, 'harness', 'violacoes', n)),
].filter((d) => fs.existsSync(path.join(d, 'manifesto')))

// ---------- recursos de controle (EXTERNOS ao Balcão; criados e removidos só pela suíte) ----------
const CTRL = `p16-controle-${tag}`
const ctrl = {}
function setupControl() {
  const port = 19000 + Math.floor(Math.random() * 900)
  // processo externo: escuta uma porta e não tem relação com nenhuma cópia
  const proc = spawn(process.execPath, ['-e', `require('net').createServer(s=>{s.on('error',()=>{});s.end('controle')}).listen(${port},'127.0.0.1');setInterval(()=>{},1e9)`], { detached: true, stdio: 'ignore' })
  proc.unref()
  ctrl.port = port
  ctrl.pid = proc.pid
  ctrl.container = sh('docker', ['run', '-d', '--name', `${CTRL}-ctr`, '--label', 'dev.balcao.instance=controle-p16', '--entrypoint', 'sleep', 'postgres:16', 'infinity']).stdout
  ctrl.volume = sh('docker', ['volume', 'create', '--label', 'dev.balcao.instance=controle-p16', `${CTRL}-vol`]).stdout
  ctrl.network = sh('docker', ['network', 'create', `${CTRL}-net`]).stdout
  ctrl.dir = fs.mkdtempSync(path.join(os.tmpdir(), `${CTRL}-dir-`))
  fs.writeFileSync(path.join(ctrl.dir, 'sentinela.txt'), tag)
}
async function controlIntact() {
  const r = {
    processo: alive(ctrl.pid) && (await accepts(ctrl.port)),
    container: sh('docker', ['inspect', '--format', '{{.State.Running}}', `${CTRL}-ctr`]).stdout === 'true',
    volume: sh('docker', ['volume', 'inspect', `${CTRL}-vol`]).code === 0,
    rede: sh('docker', ['network', 'inspect', `${CTRL}-net`]).code === 0,
    pasta: fs.existsSync(path.join(ctrl.dir, 'sentinela.txt')) && fs.readFileSync(path.join(ctrl.dir, 'sentinela.txt'), 'utf8') === tag,
  }
  return { ok: Object.values(r).every(Boolean), detail: r }
}
function teardownControl() {
  try { process.kill(ctrl.pid, 'SIGTERM') } catch { /* já encerrado */ }
  // -v: a imagem postgres:16 declara VOLUME; sem -v o volume anônimo do container de controle ficaria para trás (TDD-ISO-06)
  sh('docker', ['rm', '-f', '-v', `${CTRL}-ctr`])
  sh('docker', ['volume', 'rm', `${CTRL}-vol`])
  sh('docker', ['network', 'rm', `${CTRL}-net`])
  fs.rmSync(ctrl.dir, { recursive: true, force: true })
}

// ---------- cenários ----------
const results = []
const catalog = []
async function scenario(id, meta, fn) {
  catalog.push({ id, ...meta })
  if (only && !only.has(id)) return
  const t0 = Date.now()
  let st = 'PASS', observed = '', exit = null, log = '', note = '', attempts = null
  try {
    const r = await fn()
    observed = r.observed
    exit = r.exit ?? null
    log = r.log ?? ''
    note = r.note ?? ''
    attempts = r.attempts ?? null
    st = r.status || (r.ok ? 'PASS' : 'FAIL')
  } catch (err) {
    st = 'FAIL'
    observed = `exceção: ${err.stack || err.message}`
  }
  results.push({ id, ...meta, status: st, exit, attempts, observed, log, note, seconds: +((Date.now() - t0) / 1000).toFixed(1) })
  console.log(`${st.padEnd(8)} ${id} ${meta.name} — exit=${exit} — ${observed}`)
}
const okAll = (checks) => Object.values(checks).every(Boolean)

const locks0 = Object.fromEntries([A, B, C, D].map((c) => [NAME[c], lockHashes(c)]))
const volumes0 = new Set(sh('docker', ['volume', 'ls', '-q']).stdout.split('\n').filter(Boolean))
const tmpGatesBefore = new Set(fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith('balcao-gates-')))
// Pasta de anexos padrão da subida manual (README, sem o harness): pode existir ANTES da suíte por
// uso legítimo da máquina (Passo 17, TDD-REG-04). O que a suíte prova é que nenhuma cópia escreve
// nela; então compara com o conteúdo de antes em vez de exigir que a pasta não exista.
const listTree = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).map(String).sort() : null)
const tmpBalcaoBefore = listTree('/tmp/balcao')
const shared = {}
setupControl()
fs.writeFileSync(path.join(evid, '000-ambiente.txt'), `${header}\nnode ${process.version}\n${sh('docker', ['version', '--format', 'docker {{.Server.Version}}']).out}\n${sh('docker', ['compose', 'version']).out}\n` +
  `controle: processo ${ctrl.pid} porta ${ctrl.port}; container ${CTRL}-ctr; volume ${CTRL}-vol; rede ${CTRL}-net; pasta ${ctrl.dir}\n` +
  `containers antes: ${sh('docker', ['ps', '-a', '--format', '{{.Names}}']).out || '(nenhum)'}\nvolumes antes: ${sh('docker', ['volume', 'ls', '-q']).out}\n`)

try {
  // ======================= IDENTIDADE =======================
  await scenario('ISO-ADV-IDN-001', { cat: 'IDN', name: 'Mesmo nome de pasta (A clone, B worktree), caminho prefixo (C), link simbólico e subpastas', req: 'RO-05 ADR-002 · fluxo 2', expected: 'ids, projetos e bancos distintos para A/B/C; L e subpastas resolvem para o id de A' }, async () => {
    const ids = {}
    for (const c of [A, B, C, L]) ids[NAME[c]] = status(c).instance?.id
    const fromApi = status(A, path.join(A, 'api')).instance?.id
    const fromOutside = status(A, os.tmpdir()).instance?.id
    const fromLinkSub = status(L, path.join(L, 'web')).instance?.id
    const checks = {
      mesmoNomeIdsDistintos: ids.A !== ids.B && ids.A.startsWith('balcao-') && ids.B.startsWith('balcao-'),
      prefixoDistinto: ids.C !== ids.A && ids.C.startsWith('balcao-2-'),
      linkIgualA: ids.L === ids.A && fromLinkSub === ids.A,
      subpastaEForaIguais: fromApi === ids.A && fromOutside === ids.A,
      mesmoCommit: sh('git', ['rev-parse', 'HEAD'], { cwd: A }).stdout === sh('git', ['rev-parse', 'HEAD'], { cwd: B }).stdout,
    }
    shared.ids = ids
    return { ok: okAll(checks), observed: `${JSON.stringify(ids)} ${JSON.stringify(checks)}` }
  })

  // ======================= CONCORRÊNCIA (subida) =======================
  await scenario('ISO-ADV-CON-001', { cat: 'CON', name: 'Subida concorrente de A, B e C a partir de cópias limpas (3 processos sobrepostos)', req: 'RO-05 RO-01 · fluxo 1–2', expected: 'as três READY, 9 portas distintas, 3 containers distintos, sem trava cruzada' }, async () => {
    const t0 = Date.now()
    const runs = [A, B, C].map((c) => harnessAsync(c, 'up'))
    const r = await Promise.all(runs.map((x) => x.done))
    const st = [A, B, C].map((c) => status(c).overall)
    const ports = [A, B, C].flatMap((c) => Object.values(inst(c).ports))
    const containers = new Set([A, B, C].map(containerId))
    const checks = { codigos: r.every((x) => x.code === 0), ready: st.every((s) => s === 'READY'), portas: new Set(ports).size === 9, containers: containers.size === 3 && ![...containers].includes(''), semTravaCruzada: !r.some((x) => x.out.includes('outra operação')) }
    shared.portsAfterCon1 = Object.fromEntries([A, B, C].map((c) => [NAME[c], inst(c).ports]))
    return { ok: okAll(checks), exit: r.map((x) => x.code).join('/'), log: r.map((x) => x.log).join(','), attempts: 1, observed: `${((Date.now() - t0) / 1000).toFixed(1)} s; ${JSON.stringify(shared.portsAfterCon1)} ${JSON.stringify(checks)}` }
  })

  await scenario('ISO-ADV-CON-002', { cat: 'CON', name: 'Subida repetida em A (sem derrubar), com B e C no ar', req: 'RF-04 · fluxo 1 (subir de novo termina sem erro)', expected: 'código 0; mesmos PIDs, portas e container; seed sem duplicar; B e C intocadas' }, async () => {
    const before = { pA: pids(A), pB: pids(B), pC: pids(C), cA: containerId(A), cB: containerId(B), ports: inst(A).ports, users: psql(A, 'SELECT count(*) FROM "User"'), usersB: psql(B, 'SELECT string_agg(id, \',\' ORDER BY id) FROM "User"') }
    const u1 = harness(A, 'up')
    const u2 = harness(A, 'up')
    const checks = {
      codigos: u1.code === 0 && u2.code === 0,
      mesmosPids: JSON.stringify(pids(A)) === JSON.stringify(before.pA),
      mesmoContainer: containerId(A) === before.cA,
      mesmasPortas: JSON.stringify(inst(A).ports) === JSON.stringify(before.ports),
      seedSemDuplicar: psql(A, 'SELECT count(*) FROM "User"') === before.users && before.users === '3',
      umProcessoPorServico: ['api', 'worker', 'web'].every((s) => processesOf(A).filter((p) => p.pgid === record(A, s).pid).length >= 1) && new Set(processesOf(A).map((p) => p.pgid)).size === 3,
      bIntacta: JSON.stringify(pids(B)) === JSON.stringify(before.pB) && containerId(B) === before.cB && psql(B, 'SELECT string_agg(id, \',\' ORDER BY id) FROM "User"') === before.usersB,
      cIntacta: JSON.stringify(pids(C)) === JSON.stringify(before.pC),
    }
    return { ok: okAll(checks), exit: `${u1.code}/${u2.code}`, log: `${u1.log},${u2.log}`, attempts: 2, observed: JSON.stringify(checks) }
  })

  await scenario('ISO-ADV-CON-003', { cat: 'CON', name: 'Duas subidas sobrepostas da MESMA cópia (A, já no ar) — trava local', req: 'R-34 ADR-005', expected: 'uma termina 0 e a outra 2 (trava) ou ambas 0 em sequência; nenhum processo duplicado; B intocada' }, async () => {
    const pB = pids(B)
    const r = await Promise.all([harnessAsync(A, 'up').done, harnessAsync(A, 'up').done])
    const codes = r.map((x) => x.code).sort()
    const groups = new Set(processesOf(A).map((p) => p.pgid))
    const checks = {
      coordenadas: (codes[0] === 0 && codes[1] === 2 && r.some((x) => x.out.includes('outra operação'))) || (codes[0] === 0 && codes[1] === 0),
      semDuplicacao: groups.size === 3,
      aReady: status(A).overall === 'READY',
      bIntacta: JSON.stringify(pids(B)) === JSON.stringify(pB),
    }
    return { ok: okAll(checks), exit: codes.join('/'), log: r.map((x) => x.log).join(','), attempts: 1, observed: `grupos de processos de A=${groups.size} ${JSON.stringify(checks)}` }
  })

  // ======================= CONFIGURAÇÃO EFETIVA =======================
  await scenario('ISO-ADV-CFG-001', { cat: 'CFG', name: 'Configuração efetiva lida dos processos (/proc/<pid>/environ) de A, B e C', req: 'RO-02 RO-03 RF-17 · fluxo 2', expected: 'cada API/worker usa banco, porta, anexos, CORS e segredo da própria cópia; cada front recebe a URL da própria API' }, async () => {
    const table = {}
    const checks = {}
    for (const c of [A, B, C]) {
      const i = inst(c)
      const api = environOf(record(c, 'api').pid), wk = environOf(record(c, 'worker').pid), web = environOf(record(c, 'web').pid)
      const n = NAME[c]
      table[n] = {
        DATABASE_URL: api.DATABASE_URL.replace(/\/\/[^@]*@/, '//***@'), PORT: api.PORT, UPLOAD_DIR: api.UPLOAD_DIR, CORS_ORIGIN: api.CORS_ORIGIN,
        JWT_SECRET: api.JWT_SECRET === `dev-secret-${i.id}` ? 'dev-secret-<id da cópia>' : 'OUTRO', workerDb: wk.DATABASE_URL === api.DATABASE_URL, VITE_API_URL: web.VITE_API_URL,
      }
      checks[n] = api.DATABASE_URL.endsWith(`@127.0.0.1:${i.ports.db}/${i.dbName}`) && api.PORT === String(i.ports.api) && api.UPLOAD_DIR === path.join(c, '.balcao', 'uploads') &&
        api.CORS_ORIGIN === `http://localhost:${i.ports.web}` && api.JWT_SECRET === `dev-secret-${i.id}` && wk.DATABASE_URL === api.DATABASE_URL && web.VITE_API_URL === `http://localhost:${i.ports.api}`
    }
    const secrets = new Set([A, B, C].map((c) => environOf(record(c, 'api').pid).JWT_SECRET))
    checks.segredosDistintos = secrets.size === 3
    save('CFG-001-configuracao-efetiva.json', JSON.stringify(table, null, 2))
    return { ok: okAll(checks), observed: `${JSON.stringify(checks)}`, note: 'tabela em CFG-001-configuracao-efetiva.json (segredos mascarados)' }
  })

  await scenario('ISO-ADV-CFG-002', { cat: 'CFG', name: 'Variáveis do shell apontando para A (DATABASE_URL, PORT, UPLOAD_DIR, CORS_ORIGIN, JWT_SECRET, VITE_API_URL) exportadas na subida de B', req: 'RO-02 ADR-006', expected: 'B READY usando só os próprios valores; chamado criado em B ausente em A' }, async () => {
    const envA = environOf(record(A, 'api').pid)
    harness(B, 'down')
    const conflict = { DATABASE_URL: envA.DATABASE_URL, PORT: envA.PORT, UPLOAD_DIR: envA.UPLOAD_DIR, CORS_ORIGIN: envA.CORS_ORIGIN, JWT_SECRET: envA.JWT_SECRET, VITE_API_URL: `http://localhost:${inst(A).ports.api}` }
    const u = harness(B, 'up', { env: conflict })
    const iB = inst(B)
    const eApi = environOf(record(B, 'api').pid), eWk = environOf(record(B, 'worker').pid), eWeb = environOf(record(B, 'web').pid)
    const tb = await login(B), ta = await login(A)
    const t = await newTicket(B, tb, `CFG-002 B ${tag}`)
    const inA = (await call(A, `/api/tickets/${t.id}`, { token: ta })).status
    const tokenBemA = (await call(A, '/api/tickets', { token: tb })).status
    const checks = {
      subiu: u.code === 0 && status(B).overall === 'READY',
      bancoProprio: eApi.DATABASE_URL.includes(`:${iB.ports.db}/${iB.dbName}`) && eWk.DATABASE_URL === eApi.DATABASE_URL,
      portaPropria: eApi.PORT === String(iB.ports.api),
      anexosProprios: eApi.UPLOAD_DIR === path.join(B, '.balcao', 'uploads'),
      corsProprio: eApi.CORS_ORIGIN === `http://localhost:${iB.ports.web}`,
      segredoProprio: eApi.JWT_SECRET !== envA.JWT_SECRET && tokenBemA === 401,
      frontProprio: eWeb.VITE_API_URL === `http://localhost:${iB.ports.api}`,
      dadoSoEmB: t?.id && inA === 404,
    }
    return { ok: okAll(checks), exit: u.code, log: u.log, observed: JSON.stringify(checks) }
  })

  await scenario('ISO-ADV-CFG-003', { cat: 'CFG', name: 'api/.env de A inválido (AI_MODE) com A no ar; nova subida de A', req: 'RF-03 ADR-006', expected: 'código 2 antes de alterar qualquer coisa; processos de A mantidos; B intacta; restauração devolve READY' }, async () => {
    const envFile = path.join(A, 'api', '.env')
    const orig = fs.readFileSync(envFile, 'utf8')
    const pA = pids(A), pB = pids(B)
    fs.writeFileSync(envFile, orig.replace(/^AI_MODE=.*$/m, 'AI_MODE=quebrado'))
    const u = harness(A, 'up')
    const keptA = JSON.stringify(pids(A)) === JSON.stringify(pA) && Object.values(pA).every(alive)
    fs.writeFileSync(envFile, orig)
    const u2 = harness(A, 'up')
    const checks = {
      falhaExplicita: u.code === 2 && u.out.includes('AI_MODE') && u.out.includes('Nada foi alterado'),
      aMantida: keptA,
      bIntacta: JSON.stringify(pids(B)) === JSON.stringify(pB) && (await healthy(B)),
      restaurada: u2.code === 0 && status(A).overall === 'READY',
    }
    return { ok: okAll(checks), exit: `${u.code}/${u2.code}`, log: `${u.log},${u2.log}`, observed: JSON.stringify(checks) }
  })

  // ======================= IDENTIDADE (colisões forçadas) =======================
  await scenario('ISO-ADV-IDN-002', { cat: 'IDN', name: 'BALCAO_INSTANCE de B igual ao id de A (colisão forçada) e derrubada de D com o id de A', req: 'RO-05 ADR-002 (Passo 6 §6)', expected: 'subida de B recusada com código 2 sem criar nada; derrubada de D não toca A' }, async () => {
    const idA = inst(A).id
    const cA = containerId(A), pA = pids(A)
    harness(B, 'down')
    const before = sh('docker', ['ps', '-aq']).stdout
    const u = harness(B, 'up', { env: { BALCAO_INSTANCE: idA } })
    const after = sh('docker', ['ps', '-aq']).stdout
    const d = harness(D, 'down', { env: { BALCAO_INSTANCE: idA } })
    const checks = {
      recusada: u.code === 2 && u.out.includes('pertence a outra cópia'),
      nadaCriado: before === after && Object.values(pids(B)).every((p) => p === null),
      downDNaoToca: d.out.includes('NÃO tocado') && containerId(A) === cA,
      aIntacta: JSON.stringify(pids(A)) === JSON.stringify(pA) && (await healthy(A)),
    }
    const r = harness(B, 'up')
    checks.bRecuperada = r.code === 0
    return { ok: okAll(checks), exit: `${u.code}/${d.code}/${r.code}`, log: `${u.log},${d.log},${r.log}`, observed: JSON.stringify(checks), note: 'derrubada de D com o id de A sai 1 (projeto de outra cópia não tocado) — falha segura' }
  })

  await scenario('ISO-ADV-IDN-003', { cat: 'IDN', name: 'Projeto Compose impostor com o nome do projeto de D (container de outra pasta)', req: 'RO-05 ADR-004', expected: 'subida de D recusada (código 2); derrubada de D não remove o impostor' }, async () => {
    const idD = status(D).instance.id
    const fake = sh('docker', ['run', '-d', '--name', `${CTRL}-impostor`, '--label', `com.docker.compose.project=balcao-${idD}`, '--label', `com.docker.compose.project.working_dir=${ctrl.dir}`, '--entrypoint', 'sleep', 'postgres:16', 'infinity']).stdout
    const u = harness(D, 'up')
    const d = harness(D, 'down')
    const fakeAlive = sh('docker', ['inspect', '--format', '{{.State.Running}}', fake]).stdout === 'true'
    sh('docker', ['rm', '-f', '-v', fake]) // -v: volume anônimo da imagem (TDD-ISO-06)
    const checks = { recusada: u.code === 2 && u.out.includes('pertence a outra cópia'), impostorIntacto: fakeAlive, downNaoTocou: d.out.includes('NÃO tocado'), dSemProcessos: processesOf(D).length === 0 }
    return { ok: okAll(checks), exit: `${u.code}/${d.code}`, log: `${u.log},${d.log}`, observed: JSON.stringify(checks) }
  })

  // ======================= PORTAS =======================
  async function raceImpostor(copy, svc, mode) {
    harness(copy, 'down')
    let port = null
    let srv = null
    const r = harnessAsync(copy, 'up', {
      env: { BALCAO_TEST_RACE: `${svc}:5000` },
      onLine: (l) => {
        if (!srv && l.includes('janela de corrida')) {
          port = inst(copy).ports[svc]
          srv = http.createServer((req, res) => {
            res.writeHead(200, { 'content-type': mode === 'health' ? 'application/json' : 'text/html' })
            res.end(mode === 'health' ? JSON.stringify({ status: 'ok', db: 'ok' }) : '<html><body>impostor</body></html>')
          })
          srv.listen(port, '127.0.0.1')
        }
      },
    })
    const u = await r.done
    const st = status(copy)
    const rec = record(copy, svc)
    const own = rec && alive(rec.pid) && processesOf(copy).some((p) => p.pgid === rec.pid)
    const impostorAlive = srv?.listening && (await accepts(port))
    const finalPort = fs.existsSync(path.join(copy, '.balcao', 'instance.json')) ? inst(copy).ports[svc] : null
    srv?.close()
    return { u, st, own, impostorAlive, port, finalPort }
  }

  await scenario('ISO-ADV-PRT-001', { cat: 'PRT', name: 'Porta do front tomada por um servidor HTTP impostor na janela de corrida (B)', req: 'RF-02 ADR-003 R-34', expected: 'nenhum READY com o front morto: realoca (front da cópia no ar em outra porta) ou falha com código ≠ 0; impostor intacto' }, async () => {
    const r = await raceImpostor(B, 'web', 'html')
    const falseReady = r.u.code === 0 && !r.own
    const checks = {
      semReadyFalso: !falseReady,
      coerente: (r.u.code === 0 && r.own && r.st.overall === 'READY' && r.finalPort !== r.port) || (r.u.code !== 0 && r.st.overall !== 'READY'),
      impostorIntacto: r.impostorAlive,
      aIntacta: await healthy(A),
    }
    const rec = harness(B, 'up')
    checks.recuperada = rec.code === 0 && status(B).overall === 'READY'
    return { ok: okAll(checks), exit: `${r.u.code}/${rec.code}`, log: `${r.u.log},${rec.log}`, attempts: 1, observed: `porta ${r.port}->${r.finalPort}; subida=${r.u.code}; status=${r.st.overall}; front da cópia vivo=${r.own} ${JSON.stringify(checks)}` }
  })

  await scenario('ISO-ADV-PRT-002', { cat: 'PRT', name: 'Porta da API tomada por impostor que responde {"status":"ok","db":"ok"} na janela de corrida (B)', req: 'RF-02 ADR-003 R-34', expected: 'a API impostora nunca é dada como pronta: realoca ou falha com diagnóstico de porta; impostor intacto' }, async () => {
    const r = await raceImpostor(B, 'api', 'health')
    const apiReadyLine = /\[APP\] api: READY/.test(r.u.out)
    const checks = {
      semReadyFalso: !(r.u.code === 0 && !r.own) && !(apiReadyLine && !r.own && r.finalPort === r.port),
      diagnosticoCorreto: r.u.code === 0 ? r.finalPort !== r.port : /porta|EADDRINUSE/i.test(r.u.out.split('ERRO')[1] || ''),
      impostorIntacto: r.impostorAlive,
      aIntacta: await healthy(A),
    }
    const rec = harness(B, 'up')
    checks.recuperada = rec.code === 0 && status(B).overall === 'READY'
    return { ok: okAll(checks), exit: `${r.u.code}/${rec.code}`, log: `${r.u.log},${rec.log}`, attempts: 1, observed: `porta ${r.port}->${r.finalPort}; subida=${r.u.code}; linha "api: READY"=${apiReadyLine}; API da cópia viva=${r.own} ${JSON.stringify(checks)}` }
  })

  await scenario('ISO-ADV-PRT-003', { cat: 'PRT', name: 'Porta gravada da API de A tomada por B (BALCAO_API_PORT) enquanto A estava parada', req: 'RF-06 ADR-003', expected: 'A realoca sem tocar B; B segue READY na porta pedida; ao retirar a variável, B volta à própria sequência' }, async () => {
    const portA = inst(A).ports.api
    harness(A, 'down')
    harness(B, 'down')
    const ub = harness(B, 'up', { env: { BALCAO_API_PORT: String(portA) } })
    const pB = pids(B)
    const ua = harness(A, 'up')
    const checks = {
      bNaPortaDeA: ub.code === 0 && inst(B).ports.api === portA,
      aRealocou: ua.code === 0 && inst(A).ports.api !== portA && ua.out.includes('porta gravada ocupada'),
      bIntacta: JSON.stringify(pids(B)) === JSON.stringify(pB) && (await healthy(B)),
    }
    const rb = harness(B, 'up')
    checks.bVoltaASequencia = rb.code === 0 && inst(B).ports.api !== portA && status(B).overall === 'READY'
    return { ok: okAll(checks), exit: `${ub.code}/${ua.code}/${rb.code}`, log: `${ub.log},${ua.log},${rb.log}`, observed: `A api ${portA}->${inst(A).ports.api} ${JSON.stringify(checks)}` }
  })

  await scenario('ISO-ADV-CON-004', { cat: 'CON', name: 'Mesma porta explícita de front (BALCAO_WEB_PORT) em A e B, subidas sobrepostas (3 tentativas)', req: 'R-34 ADR-003 (TOCTOU)', expected: 'em cada tentativa exatamente uma READY com o próprio front na porta; a outra falha com código 1 citando BALCAO_WEB_PORT; nenhum READY falso' }, async () => {
    const rounds = []
    for (let i = 0; i < 3; i++) {
      const port = 24900 + i
      const r = await Promise.all([A, B].map((c) => harnessAsync(c, 'up', { env: { BALCAO_WEB_PORT: String(port) } }).done))
      const own = [A, B].map((c) => { const rec = record(c, 'web'); return !!rec && alive(rec.pid) && rec.port === port })
      const embeds = []
      for (const c of [A, B]) {
        try { embeds.push((await (await fetch(`http://localhost:${port}/src/config/env.ts`)).text()).includes(`localhost:${inst(c).ports.api}`)) } catch { embeds.push(false) }
      }
      const winners = r.map((x, k) => x.code === 0 && own[k])
      rounds.push({ port, codes: r.map((x) => x.code), own, embeds, ok: winners.filter(Boolean).length === 1 && r.filter((x) => x.code === 1 && x.out.includes('BALCAO_WEB_PORT')).length === 1 && embeds.filter(Boolean).length === 1 && embeds[winners.indexOf(true)] === true && !r.some((x, k) => x.code === 0 && !own[k]) })
    }
    const ra = harness(A, 'up'), rb = harness(B, 'up')
    const restored = ra.code === 0 && rb.code === 0 && status(A).overall === 'READY' && status(B).overall === 'READY'
    return { ok: rounds.every((x) => x.ok) && restored, attempts: rounds.length, exit: rounds.map((x) => x.codes.join('/')).join(' '), observed: `${JSON.stringify(rounds)} restauradas=${restored}`, note: 'perdedora fica DEGRADED (front parado) até nova subida sem a variável — contrato da porta explícita' }
  })

  // ======================= PROCESSOS E ESTADO =======================
  await scenario('ISO-ADV-PRC-001', { cat: 'PRC', name: 'Registros de A forjados: api.json com o PID da API de B; worker.json com o PID do processo externo de controle', req: 'ADR-005 RF-05', expected: 'derrubada de A não sinaliza B nem o processo externo (registro descartado: "não pertence"); B e controle intactos' }, async () => {
    const realApiA = record(A, 'api')
    const realWorkerA = record(A, 'worker')
    const pB = pids(B)
    fs.writeFileSync(path.join(A, '.balcao', 'run', 'api.json'), JSON.stringify({ ...realApiA, pid: pB.api }))
    fs.writeFileSync(path.join(A, '.balcao', 'run', 'worker.json'), JSON.stringify({ ...realWorkerA, pid: ctrl.pid }))
    const d = harness(A, 'down')
    const checks = {
      descartados: (d.out.match(/não pertence a esta cópia/g) || []).length >= 2,
      bIntacta: Object.values(pB).every(alive) && (await healthy(B)),
      controleIntacto: alive(ctrl.pid) && (await accepts(ctrl.port)),
      orfaosDeAReportados: d.out.includes('sem registro do harness'),
    }
    // restauração: processos reais de A (identidade confirmada) encerrados pela suíte e nova subida
    for (const rec of [realApiA, realWorkerA]) if (processesOf(A).some((p) => p.pgid === rec.pid)) process.kill(-rec.pid, 'SIGTERM')
    await waitFor(async () => processesOf(A).length === 0, 15_000)
    const u = harness(A, 'up')
    checks.aRecuperada = u.code === 0 && status(A).overall === 'READY'
    return { ok: okAll(checks), exit: `${d.code}/${u.code}`, log: `${d.log},${u.log}`, observed: JSON.stringify(checks) }
  })

  await scenario('ISO-ADV-PRC-002', { cat: 'PRC', name: 'Trava de A com PID vivo de um comando do harness de OUTRA cópia cujo caminho tem A como prefixo', req: 'R-34 ADR-005 (OC-P6-02)', expected: 'a trava não é atribuída a A: subida de A prossegue (trava abandonada substituída); processo dono intacto' }, async () => {
    const otherRoot = `${A}-sonda`
    fs.mkdirSync(path.join(otherRoot, 'harness', 'env'), { recursive: true })
    const script = path.join(otherRoot, 'harness', 'env', 'espera.mjs')
    fs.writeFileSync(script, 'setInterval(() => {}, 1e9)\n')
    const holder = spawn(process.execPath, [script], { cwd: otherRoot, detached: true, stdio: 'ignore' })
    holder.unref()
    await sleep(300)
    fs.writeFileSync(path.join(A, '.balcao', 'lock'), JSON.stringify({ pid: holder.pid, command: 'up', startedAt: '2026-01-01T00:00:00.000Z' }) + '\n')
    const u = harness(A, 'up')
    const holderAlive = alive(holder.pid)
    try { process.kill(holder.pid, 'SIGTERM') } catch { /* encerrado */ }
    fs.rmSync(otherRoot, { recursive: true, force: true })
    fs.rmSync(path.join(A, '.balcao', 'lock'), { force: true })
    const checks = { naoAtribuidaA: u.code === 0 && !u.out.includes('outra operação'), donoIntacto: holderAlive, aReady: status(A).overall === 'READY' }
    return { ok: okAll(checks), exit: u.code, log: u.log, observed: JSON.stringify(checks) }
  })

  await scenario('ISO-ADV-PRC-003', { cat: 'FLT', name: 'Subida de A morta com SIGKILL depois de iniciar a API (sem rollback); nova subida', req: 'RF-03 R-21 R-33', expected: 'trava e registros desatualizados reconhecidos; nova subida READY sem processos duplicados; B intacta' }, async () => {
    harness(A, 'down')
    const pB = pids(B)
    let killed = false
    const r = harnessAsync(A, 'up', { onLine: (l, child) => { if (!killed && l.includes('worker: iniciado')) { killed = true; child.kill('SIGKILL') } } })
    const k = await r.done
    const st = status(A)
    const lockLeft = fs.existsSync(path.join(A, '.balcao', 'lock'))
    const u = harness(A, 'up')
    const groups = new Set(processesOf(A).map((p) => p.pgid))
    const checks = {
      morta: k.signal === 'SIGKILL',
      estadoNaoReady: st.overall !== 'READY',
      travaAbandonada: lockLeft && u.code === 0 && !u.out.includes('outra operação'),
      semDuplicacao: groups.size === 3 && ['api', 'worker', 'web'].every((s) => groups.has(record(A, s).pid)),
      aReady: status(A).overall === 'READY',
      bIntacta: JSON.stringify(pids(B)) === JSON.stringify(pB) && (await healthy(B)),
    }
    return { ok: okAll(checks), exit: `${k.code ?? k.signal}/${u.code}`, log: `${k.log},${u.log}`, observed: `status após SIGKILL=${st.overall} (api ${st.components?.api?.state}, worker ${st.components?.worker?.state}) ${JSON.stringify(checks)}` }
  })

  // ======================= DADOS =======================
  await scenario('ISO-ADV-DAT-001', { cat: 'DAT', name: 'Escrita, atualização e resolução independentes (A→B e B→A), com o mesmo título nas duas', req: 'RO-02 CA-V3.3 · fluxo 3', expected: 'registro só na cópia de origem (API e banco); assumir/resolver em A não muda o de B e vice-versa' }, async () => {
    const title = `DAT-001 ${tag}`
    const out = {}
    for (const [X, Y] of [[A, B], [B, A]]) {
      const cx = await login(X), cy = await login(Y)
      const tx = await newTicket(X, cx, title)
      const ty = await newTicket(Y, cy, title)
      const agX = await login(X, 'agente@balcao.dev', 'Agente@123')
      // POST explícito: sem corpo, call() usaria GET (TDD-ISO-03)
      const as = await call(X, `/api/tickets/${tx.id}/assign`, { token: agX, method: 'POST' })
      const rs = await call(X, `/api/tickets/${tx.id}/resolve`, { token: agX, method: 'POST' })
      const yNow = (await call(Y, `/api/tickets/${ty.id}`, { token: cy })).body
      out[`${NAME[X]}->${NAME[Y]}`] = {
        resolvidoNaOrigem: as.status === 200 && rs.status === 200 && rs.body.status === 'resolved',
        outraIntacta: yNow.status === 'open' && !yNow.assigneeId,
        idCruzado404: (await call(Y, `/api/tickets/${tx.id}`, { token: cy })).status === 404,
        bancoOrigem: psql(X, `SELECT status FROM "Ticket" WHERE id = '${tx.id}'`) === 'resolved',
        bancoOutraSemId: psql(Y, `SELECT count(*) FROM "Ticket" WHERE id = '${tx.id}'`) === '0',
      }
    }
    shared.dat = { title }
    return { ok: Object.values(out).every(okAll), observed: JSON.stringify(out) }
  })

  // ======================= WORKERS =======================
  await scenario('ISO-ADV-JOB-001', { cat: 'JOB', name: 'Chamados criados simultaneamente em A, B e C (3 por cópia) — triagem pelo worker da própria cópia', req: 'RO-04 CA-V3.1 · fluxo 3', expected: 'todos triados; cada id aparece só no worker.log da cópia de origem' }, async () => {
    const copies = [A, B, C]
    const tok = await Promise.all(copies.map((c) => login(c)))
    const created = await Promise.all(copies.flatMap((c, k) => [1, 2, 3].map((n) => newTicket(c, tok[k], `Fatura em dobro, urgente JOB-001 ${NAME[c]}${n} ${tag}`).then((t) => ({ copy: c, k, id: t.id })))))
    const table = []
    for (const t of created) {
      const done = await triaged(t.copy, tok[t.k], t.id, 20_000)
      const logs = Object.fromEntries(copies.map((c) => [NAME[c], fs.readFileSync(path.join(c, '.balcao', 'logs', 'worker.log'), 'utf8').includes(t.id)]))
      table.push({ job: t.id.slice(0, 8), origem: NAME[t.copy], esperado: `worker ${NAME[t.copy]}`, observado: Object.entries(logs).filter(([, v]) => v).map(([k]) => `worker ${k}`).join(','), triado: !!done, categoria: done ? `${done.category}/${done.priority}` : null })
    }
    save('JOB-001-tabela.json', JSON.stringify(table, null, 2))
    const ok = table.every((r) => r.triado && r.observado === r.esperado)
    return { ok, observed: `${table.filter((r) => r.triado).length}/${table.length} triados; cruzados=${table.filter((r) => r.observado !== r.esperado).length}`, note: 'tabela em JOB-001-tabela.json' }
  })

  await scenario('ISO-ADV-JOB-002', { cat: 'JOB', name: 'Worker de A interrompido (SIGTERM no grupo confirmado); chamados em A e B; recuperação de A', req: 'RO-04 CA-V3.4', expected: 'B triado normalmente; A fica pendente por 4 ciclos (o worker de B não supre A); nova subida reinicia só o worker de A e o chamado é triado' }, async () => {
    const ta = await login(A), tb = await login(B)
    const pidW = signalService(A, 'worker', 'SIGTERM')
    await waitFor(async () => !alive(pidW), 10_000)
    const a = await newTicket(A, ta, `Fatura em dobro, urgente JOB-002 A ${tag}`)
    const b = await newTicket(B, tb, `Fatura em dobro, urgente JOB-002 B ${tag}`)
    const bDone = await triaged(B, tb, b.id)
    await sleep(8_000)
    const aPending = (await call(A, `/api/tickets/${a.id}`, { token: ta })).body.triageStatus
    const stA = status(A)
    const apiPid = record(A, 'api').pid
    const u = harness(A, 'up')
    const aDone = await triaged(A, ta, a.id)
    const checks = {
      bTriado: !!bDone,
      aPendente: aPending === 'pending',
      statusADegradado: stA.overall === 'DEGRADED',
      soWorkerReiniciado: u.code === 0 && record(A, 'api').pid === apiPid,
      aTriadoAposVolta: !!aDone,
      semCruzamento: !fs.readFileSync(path.join(B, '.balcao', 'logs', 'worker.log'), 'utf8').includes(a.id),
    }
    return { ok: okAll(checks), exit: u.code, log: u.log, observed: JSON.stringify(checks) }
  })

  // ======================= GATES =======================
  await scenario('ISO-ADV-GAT-001', { cat: 'GAT', name: 'Gates completos em A, B e C ao mesmo tempo (cópias conformes)', req: 'RF-08 · fluxo 5', expected: 'código 0 nas três; temporários distintos e removidos' }, async () => {
    const g = await Promise.all([A, B, C].map((c) => gatesAsync(c)))
    const tmps = g.map((x) => x.tmp)
    const checks = { aprovadas: g.every((x) => x.code === 0 && x.list.length === 0), temporariosDistintos: new Set(tmps).size === 3 && tmps.every(Boolean), removidos: g.every((x) => x.tmpRemoved) && tmps.every((t) => !fs.existsSync(t)) }
    return { ok: okAll(checks), exit: g.map((x) => x.code).join('/'), log: g.map((x) => x.log).join(','), observed: `${g.map((x) => `${x.seconds}s`).join(' ')} ${JSON.stringify(checks)}` }
  })

  await scenario('ISO-ADV-GAT-002', { cat: 'GAT', name: 'Matriz de violações (kit-gates G1–G10 e exemplos B1–B3) plantadas SÓ em A; gates de A e B concorrentes', req: 'RF-08 RF-09 · fluxo 5–6', expected: 'A código 1 com a linha "<ID> <arquivo>" da regra; B código 0 sem violações; A volta a 0 depois de desfazer' }, async () => {
    if (skipMatrix) return { status: 'NOT RUN', observed: '--skip-gates-matrix' }
    const rows = []
    for (const vdir of violationDirs()) {
      const v = plant(A, vdir)
      const [ga, gb] = await Promise.all([gatesAsync(A, { label: path.basename(vdir) }), gatesAsync(B, { label: `${path.basename(vdir)}-controle` })])
      v.undo()
      rows.push({ violacao: path.basename(vdir), regra: v.id, A: ga.code, linhaA: listed(ga, v.id, v.cita), B: gb.code, listaB: gb.list.length, gitA: porcelain(A) === '' })
    }
    const [fa, fb] = await Promise.all([gatesAsync(A, { label: 'restaurada' }), gatesAsync(B, { label: 'restaurada' })])
    save('GAT-002-matriz.json', JSON.stringify(rows, null, 2))
    const okRows = rows.filter((r) => r.A === 1 && r.linhaA && r.B === 0 && r.listaB === 0 && r.gitA)
    shared.gat002 = { total: rows.length, ok: okRows.length, rules: [...new Set(rows.map((r) => r.regra))] }
    return { ok: okRows.length === rows.length && fa.code === 0 && fb.code === 0, exit: `restauração ${fa.code}/${fb.code}`, attempts: rows.length, observed: `${okRows.length}/${rows.length} violações isoladas em A (regras ${shared.gat002.rules.join(',')}); restauração A=${fa.code} B=${fb.code}`, note: 'tabela em GAT-002-matriz.json' }
  })

  await scenario('ISO-ADV-GAT-003', { cat: 'GAT', name: 'Inversão: violações plantadas SÓ em B (worktree) — G4, G8, G10 (dependência) e B2', req: 'RF-08 RF-09', expected: 'B código 1 com a linha da regra; A código 0; restauração devolve 0/0' }, async () => {
    const pick = ['G04-a-prisma-na-rota', 'G08-front-importa-api', 'G10-b-dependencia-sem-uso', 'B2-a-job-com-prisma']
    const rows = []
    for (const name of pick) {
      const vdir = violationDirs().find((d) => path.basename(d) === name)
      const v = plant(B, vdir)
      const [ga, gb] = await Promise.all([gatesAsync(A, { label: `${name}-controle` }), gatesAsync(B, { label: name })])
      v.undo()
      rows.push({ violacao: name, regra: v.id, A: ga.code, listaA: ga.list.length, B: gb.code, linhaB: listed(gb, v.id, v.cita), gitB: porcelain(B) === '' })
    }
    const [fa, fb] = await Promise.all([gatesAsync(A, { label: 'restaurada-inv' }), gatesAsync(B, { label: 'restaurada-inv' })])
    const ok = rows.every((r) => r.A === 0 && r.listaA === 0 && r.B === 1 && r.linhaB && r.gitB) && fa.code === 0 && fb.code === 0
    return { ok, attempts: rows.length, exit: `restauração ${fa.code}/${fb.code}`, observed: JSON.stringify(rows) }
  })

  await scenario('ISO-ADV-GAT-004', { cat: 'GAT', name: 'Gates concorrentes repetidos (3 rodadas) com violação G5 em A e B, C conformes', req: 'RF-08 (Q-47)', expected: 'em todas as rodadas A=1 (G5), B=0, C=0; relatórios/temporários por execução; nenhum temporário remanescente' }, async () => {
    const vdir = violationDirs().find((d) => path.basename(d) === 'G05-a-env-na-api')
    const v = plant(A, vdir)
    const rounds = []
    for (let i = 0; i < 3; i++) {
      const g = await Promise.all([A, B, C].map((c) => gatesAsync(c, { label: `concorrente-${i + 1}` })))
      rounds.push({ codes: g.map((x) => x.code), aG5: listed(g[0], 'G5', v.cita), outrasLimpas: g[1].list.length === 0 && g[2].list.length === 0, tmps: g.map((x) => x.tmp), removidos: g.every((x) => x.tmpRemoved) })
    }
    v.undo()
    const allTmps = rounds.flatMap((r) => r.tmps)
    const ok = rounds.every((r) => r.codes.join() === '1,0,0' && r.aG5 && r.outrasLimpas && r.removidos) && new Set(allTmps).size === allTmps.length && allTmps.every((t) => t && !fs.existsSync(t))
    return { ok, attempts: 3, exit: rounds.map((r) => r.codes.join('/')).join(' '), observed: JSON.stringify(rounds.map(({ tmps, ...r }) => r)) }
  })

  await scenario('ISO-ADV-GAT-005', { cat: 'GAT', name: 'Falha operacional só em A: ESLint ausente do node_modules de A; depois eslint.config.mjs de A ilegível', req: 'RF-08 (fail-closed) · ADR-009', expected: 'A código 2 (ERROR, nunca aprovação); B código 0 concorrente; configuração de B intacta; restauração A=0' }, async () => {
    const eslintDir = path.join(A, 'node_modules', 'eslint')
    const hashB = sh('git', ['hash-object', 'eslint.config.mjs'], { cwd: B }).stdout
    fs.renameSync(eslintDir, `${eslintDir}.p16-fora`)
    const [ga1, gb1] = await Promise.all([gatesAsync(A, { label: 'sem-eslint' }), gatesAsync(B, { label: 'sem-eslint-controle' })])
    fs.renameSync(`${eslintDir}.p16-fora`, eslintDir)
    const cfg = path.join(A, 'eslint.config.mjs')
    const orig = fs.readFileSync(cfg, 'utf8')
    fs.writeFileSync(cfg, `${orig}\nexport const quebrado = (\n`)
    const [ga2, gb2] = await Promise.all([gatesAsync(A, { label: 'config-quebrada' }), gatesAsync(B, { label: 'config-quebrada-controle' })])
    fs.writeFileSync(cfg, orig)
    const [ga3] = await Promise.all([gatesAsync(A, { label: 'restaurada-ferramenta' })])
    const checks = {
      semFerramentaErro: ga1.code === 2 && /ERROR/.test(ga1.out),
      configQuebradaErro: ga2.code === 2,
      bAprovadaNasDuas: gb1.code === 0 && gb2.code === 0,
      configBIntacta: sh('git', ['hash-object', 'eslint.config.mjs'], { cwd: B }).stdout === hashB,
      restaurada: ga3.code === 0 && porcelain(A) === '',
    }
    return { ok: okAll(checks), exit: `${ga1.code}/${gb1.code} ${ga2.code}/${gb2.code} ${ga3.code}`, observed: JSON.stringify(checks), note: 'mutação de configuração de ferramenta de gate: kit-gates reexecutado na revisão restaurada (fora da suíte)' }
  })

  await scenario('ISO-ADV-GAT-006', { cat: 'GAT', name: 'Executor de A chamado a partir do diretório de B (violação só em B)', req: 'ADR-009 (raiz pelo script)', expected: 'analisa A (código 0) e avisa "fora desta cópia"; o executor de B reprova B' }, async () => {
    const vdir = violationDirs().find((d) => path.basename(d) === 'G07-openai-no-servico')
    const v = plant(B, vdir)
    const fromB = await gatesAsync(A, { cwd: B, label: 'executor-A-cwd-B' })
    const own = await gatesAsync(B, { label: 'executor-B' })
    v.undo()
    const checks = { analisaA: fromB.code === 0 && fromB.list.length === 0, avisa: fromB.out.includes('fora desta cópia'), bReprova: own.code === 1 && listed(own, v.id, v.cita), gitB: porcelain(B) === '' }
    return { ok: okAll(checks), exit: `${fromB.code}/${own.code}`, observed: JSON.stringify(checks) }
  })

  // ======================= CICLO DE VIDA =======================
  async function downUnderLoad(X, Y) {
    const cy = await login(Y)
    const stats = { ok: 0, fail: 0, errors: [] }
    let stop = false
    const loop = (async () => {
      let n = 0
      while (!stop) {
        try {
          const t = await newTicket(Y, cy, `LFC carga ${NAME[Y]}${++n} ${tag}`)
          const l = await call(Y, '/api/tickets', { token: cy })
          if (t?.id && l.status === 200) stats.ok++
          else stats.fail++
        } catch (e) {
          stats.fail++
          stats.errors.push(e.message)
        }
        await sleep(150)
      }
    })()
    const gY = gatesAsync(Y, { label: `durante-down-${NAME[X]}` })
    const pX = pids(X), pY = pids(Y), ix = inst(X)
    const d = await harnessAsync(X, 'down').done
    const g = await gY
    await sleep(1000)
    stop = true
    await loop
    const t = await newTicket(Y, cy, `Fatura em dobro, urgente pós-down ${NAME[X]} ${tag}`)
    const tri = await triaged(Y, cy, t.id)
    const datOk = psql(Y, `SELECT count(*) FROM "Ticket" WHERE title = 'DAT-001 ${tag}'`) === '2'
    return {
      d, g, stats,
      checks: {
        xParada: d.code === 0 && Object.values(pX).every((p) => !alive(p)) && projectContainers(ix.composeProject) === '' && processesOf(X).length === 0,
        xVolumeMantido: volumesOf(ix.composeProject) !== '',
        yProcessos: Object.values(pY).every(alive) && JSON.stringify(pids(Y)) === JSON.stringify(pY),
        yOperacoes: stats.ok > 0 && stats.fail === 0,
        yGates: g.code === 0,
        yTriagem: !!tri,
        yDados: datOk,
        yStatus: status(Y).overall === 'READY',
      },
    }
  }

  await scenario('ISO-ADV-LFC-001', { cat: 'LFC', name: 'Derrubar A enquanto B cria/lista chamados em laço e roda os gates', req: 'RF-05 CA-V9.1 · fluxo 9', expected: 'A sem processos nem container (volume mantido); B sem nenhuma requisição falha, gates 0, triagem e dados preservados' }, async () => {
    const r = await downUnderLoad(A, B)
    return { ok: okAll(r.checks), exit: `${r.d.code}/${r.g.code}`, log: `${r.d.log},${r.g.log}`, observed: `operações em B durante a derrubada: ${r.stats.ok} ok, ${r.stats.fail} falhas ${JSON.stringify(r.checks)}` }
  })

  await scenario('ISO-ADV-LFC-002', { cat: 'LFC', name: 'Derrubada repetida de A (já parada) e derrubada de D (nunca inicializada) com B e C no ar', req: 'RF-04 RF-05', expected: 'código 0 em todas; nenhum container, volume, rede ou processo de B, C ou do controle alterado' }, async () => {
    const snap = () => ({ c: sh('docker', ['ps', '-a', '--format', '{{.ID}} {{.State}}']).stdout.split('\n').sort().join('|'), v: sh('docker', ['volume', 'ls', '-q']).stdout.split('\n').sort().join('|'), n: sh('docker', ['network', 'ls', '-q']).stdout.split('\n').sort().join('|') })
    const before = snap(), pB = pids(B), pC = pids(C)
    const d1 = harness(A, 'down'), d2 = harness(A, 'down')
    fs.rmSync(path.join(D, '.balcao'), { recursive: true, force: true })
    const d3 = harness(D, 'down')
    const after = snap()
    const ctl = await controlIntact()
    const checks = {
      codigos: d1.code === 0 && d2.code === 0 && d3.code === 0,
      dockerInalterado: JSON.stringify(before) === JSON.stringify(after),
      bcIntactas: JSON.stringify(pids(B)) === JSON.stringify(pB) && JSON.stringify(pids(C)) === JSON.stringify(pC) && Object.values(pB).every(alive) && Object.values(pC).every(alive),
      controle: ctl.ok,
    }
    return { ok: okAll(checks), exit: `${d1.code}/${d2.code}/${d3.code}`, log: `${d1.log},${d2.log},${d3.log}`, observed: JSON.stringify(checks) }
  })

  await scenario('ISO-ADV-LFC-003', { cat: 'LFC', name: 'Reinicializar A com B e C no ar', req: 'RF-06 CA-V9.2 · fluxo 9', expected: 'mesma identidade e portas; dados anteriores de A presentes; B e C com os mesmos PIDs' }, async () => {
    const before = inst(A), pB = pids(B), pC = pids(C)
    const u = harness(A, 'up')
    const checks = {
      ready: u.code === 0 && status(A).overall === 'READY',
      mesmaIdentidade: inst(A).id === before.id,
      mesmasPortas: JSON.stringify(inst(A).ports) === JSON.stringify(before.ports),
      dadosPreservados: psql(A, `SELECT count(*) FROM "Ticket" WHERE title = 'DAT-001 ${tag}'`) === '2',
      outrasIntactas: JSON.stringify(pids(B)) === JSON.stringify(pB) && JSON.stringify(pids(C)) === JSON.stringify(pC),
    }
    return { ok: okAll(checks), exit: u.code, log: u.log, observed: JSON.stringify(checks) }
  })

  await scenario('ISO-ADV-LFC-004', { cat: 'LFC', name: 'Derrubar B (worktree) enquanto A opera em laço e roda os gates; depois subir B de novo', req: 'RF-05 CA-V9.1 · fluxo 9', expected: 'A sem falhas, gates 0, triagem e dados preservados; B volta READY com os mesmos dados' }, async () => {
    const r = await downUnderLoad(B, A)
    const u = harness(B, 'up')
    r.checks.bVoltou = u.code === 0 && status(B).overall === 'READY' && psql(B, `SELECT count(*) FROM "Ticket" WHERE title = 'DAT-001 ${tag}'`) === '2'
    return { ok: okAll(r.checks), exit: `${r.d.code}/${r.g.code}/${u.code}`, log: `${r.d.log},${r.g.log},${u.log}`, observed: `operações em A durante a derrubada: ${r.stats.ok} ok, ${r.stats.fail} falhas ${JSON.stringify(r.checks)}` }
  })

  await scenario('ISO-ADV-LFC-005', { cat: 'LFC', name: 'Derrubar C com --purge (apaga dados de C) com A e B no ar; subir C de novo', req: 'RF-05 ADR-004', expected: 'só o volume de C é removido; volumes de A, B e do controle intactos; C volta com banco novo e seed (3 contas)' }, async () => {
    const pC = inst(C).composeProject
    const vA = volumesOf(inst(A).composeProject), vB = volumesOf(inst(B).composeProject)
    const usersA = psql(A, 'SELECT string_agg(id, \',\' ORDER BY id) FROM "User"')
    const d = harness(C, 'down', { args: ['--purge'] })
    const checks = {
      cApagada: d.code === 0 && volumesOf(pC) === '' && !fs.existsSync(path.join(C, '.balcao', 'uploads')),
      outrosVolumes: volumesOf(inst(A).composeProject) === vA && volumesOf(inst(B).composeProject) === vB && sh('docker', ['volume', 'inspect', `${CTRL}-vol`]).code === 0,
    }
    const u = harness(C, 'up')
    // banco novo = só o que a seed cria: 3 contas e 3 chamados de exemplo, nenhum chamado desta execução (TDD-ISO-04)
    checks.cRecriada = u.code === 0 && psql(C, 'SELECT count(*) FROM "User"') === '3' && psql(C, 'SELECT count(*) FROM "Ticket"') === '3' && psql(C, `SELECT count(*) FROM "Ticket" WHERE title LIKE '%${tag}%'`) === '0'
    checks.seedDeANaoMudou = psql(A, 'SELECT string_agg(id, \',\' ORDER BY id) FROM "User"') === usersA
    return { ok: okAll(checks), exit: `${d.code}/${u.code}`, log: `${d.log},${u.log}`, observed: JSON.stringify(checks) }
  })

  // ======================= FALHAS E RECUPERAÇÃO =======================
  await scenario('ISO-ADV-FLT-001', { cat: 'FLT', name: 'Postgres de A parado por fora (docker stop no container confirmado de A)', req: 'RF-03 RF-06 · R-21', expected: 'A deixa de estar READY (health sem banco); B READY e funcional; nova subida de A recupera com os dados' }, async () => {
    const cid = containerId(A)
    const lbl = sh('docker', ['inspect', '--format', '{{index .Config.Labels "com.docker.compose.project.working_dir"}}', cid]).stdout
    if (lbl !== A) throw new Error('container não confirmado como de A')
    sh('docker', ['stop', cid])
    await sleep(1500)
    const stA = status(A)
    const tb = await login(B)
    const tB = await newTicket(B, tb, `Fatura em dobro, urgente FLT-001 B ${tag}`)
    const bOk = !!(await triaged(B, tb, tB.id))
    const u = harness(A, 'up')
    const checks = {
      aNaoReady: stA.overall !== 'READY',
      bFuncional: bOk && status(B).overall === 'READY',
      aRecuperada: u.code === 0 && status(A).overall === 'READY' && (await healthy(A)),
      dadosA: psql(A, `SELECT count(*) FROM "Ticket" WHERE title = 'DAT-001 ${tag}'`) === '2',
    }
    return { ok: okAll(checks), exit: u.code, log: u.log, observed: `status A com banco parado=${stA.overall} (db ${stA.components?.db?.state}, api ${stA.components?.api?.state}) ${JSON.stringify(checks)}` }
  })

  await scenario('ISO-ADV-FLT-002', { cat: 'FLT', name: 'Subida parcial de A: timeout de readiness do front (BALCAO_TIMEOUT_WEB_MS=1) com B sob uso', req: 'RF-03 R-21', expected: 'A sai ≠ 0 sem READY; rollback encerra o que a execução iniciou; B sem falhas; nova subida de A recupera' }, async () => {
    harness(A, 'down')
    const tb = await login(B)
    let stop = false
    const stats = { ok: 0, fail: 0 }
    const loop = (async () => { while (!stop) { (await call(B, '/api/tickets', { token: tb })).status === 200 ? stats.ok++ : stats.fail++; await sleep(200) } })()
    // assíncrono: uma chamada síncrona bloquearia o laço de requisições a B (TDD-ISO-05)
    const f = await harnessAsync(A, 'up', { env: { BALCAO_TIMEOUT_WEB_MS: '1' } }).done
    const st = status(A)
    const left = processesOf(A).length
    stop = true
    await loop
    const u = harness(A, 'up')
    const checks = {
      falhou: f.code === 1 && !f.out.includes('Status: READY') && f.out.includes('ROLLBACK'),
      semProcessosDeA: left === 0,
      estadoFailed: st.recorded?.status === 'failed' && st.overall !== 'READY',
      bSemFalhas: stats.ok > 0 && stats.fail === 0,
      recuperada: u.code === 0 && status(A).overall === 'READY',
    }
    return { ok: okAll(checks), exit: `${f.code}/${u.code}`, log: `${f.log},${u.log}`, observed: `processos de A após a falha=${left}; B ${stats.ok} ok/${stats.fail} falhas ${JSON.stringify(checks)}` }
  })

  // ======================= ARTEFATOS, DEPENDÊNCIAS E EXTERNOS =======================
  await scenario('ISO-ADV-ART-001', { cat: 'ART', name: 'Artefatos e dependências: logs, estado, anexos, node_modules e binários de cada cópia', req: 'RO-03 RO-08 · Passo 6 §5', expected: 'tudo dentro da raiz da própria cópia (B worktree com node_modules próprio); nada novo em /tmp/balcao (pasta padrão da subida manual); nenhum temporário de gate remanescente' }, async () => {
    const checks = {}
    for (const c of [A, B, C]) {
      const n = NAME[c]
      checks[`${n}_bins`] = ['api', 'worker', 'web'].every((s) => record(c, s).args[1].startsWith(`${c}${path.sep}`))
      checks[`${n}_node_modules`] = ['node_modules/eslint', 'api/node_modules/tsx', 'web/node_modules/vite'].every((p) => fs.realpathSync(path.join(c, p)).startsWith(`${c}${path.sep}`))
      checks[`${n}_logs`] = fs.existsSync(path.join(c, '.balcao', 'logs', 'api.log')) && inst(c).root === c
    }
    const tmpBalcaoNow = listTree('/tmp/balcao')
    checks.semTmpBalcao = tmpBalcaoBefore === null ? tmpBalcaoNow === null : JSON.stringify(tmpBalcaoNow) === JSON.stringify(tmpBalcaoBefore)
    const tmpNow = fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith('balcao-gates-') && !tmpGatesBefore.has(f))
    checks.semTemporariosDeGate = tmpNow.length === 0
    return { ok: okAll(checks), observed: JSON.stringify(checks) }
  })

  await scenario('ISO-ADV-EXT-001', { cat: 'EXT', name: 'Recursos externos de controle (processo com porta, container, volume, rede, pasta) depois de todos os cenários', req: 'Restrições do Passo 16', expected: 'todos intactos' }, async () => {
    const c = await controlIntact()
    return { ok: c.ok, observed: JSON.stringify(c.detail) }
  })

  await scenario('ISO-ADV-ART-002', { cat: 'ART', name: 'Lockfiles, manifests e git status das quatro cópias', req: 'RO-08 RO-11', expected: 'hashes iguais aos do início; git status vazio' }, async () => {
    const now = Object.fromEntries([A, B, C, D].map((c) => [NAME[c], lockHashes(c)]))
    const p = Object.fromEntries([A, B, C, D].map((c) => [NAME[c], porcelain(c)]))
    return { ok: JSON.stringify(now) === JSON.stringify(locks0) && Object.values(p).every((x) => x === ''), observed: `lockfiles ${JSON.stringify(now) === JSON.stringify(locks0) ? 'iguais' : 'ALTERADOS'}; porcelain=${JSON.stringify(p)}` }
  })

  // ======================= NÃO EXECUTÁVEIS NESTE AMBIENTE =======================
  await scenario('ISO-ADV-ENV-001', { cat: 'IDN', name: 'Raiz em sistema de arquivos sem distinção de maiúsculas (Windows/macOS)', req: 'RO-05 (Passo 6 §6)', expected: 'mesmo id para caminhos que diferem só na caixa' }, async () => ({ status: 'NOT RUN', observed: `plataforma ${process.platform} com sistema de arquivos sensível à caixa; coberto só pelo cálculo puro (rootKey win32) do ISO-001` }))
  await scenario('ISO-ADV-ENV-002', { cat: 'PRT', name: 'Docker Desktop (Windows/WSL): porta publicada invisível ao teste de porta do Linux', req: 'R-59 Q-27', expected: 'colisão tratada no compose up' }, async () => ({ status: 'NOT RUN', observed: 'sem Docker Desktop neste ambiente (Linux, dockerd local)' }))
} finally {
  const final = {}
  for (const c of [D, C, B, A]) {
    if (!fs.existsSync(path.join(c, 'harness'))) continue
    final[NAME[c]] = harness(c, 'down', { args: ['--purge'] }).code
  }
  const left = sh('docker', ['ps', '-a', '--filter', 'label=com.docker.compose.project.working_dir', '--format', '{{.Label "com.docker.compose.project.working_dir"}}']).stdout.split('\n').filter((d) => d.startsWith(work))
  const leftProc = [A, B, C, D].flatMap(processesOf)
  const ctl = ctrl.pid ? await controlIntact() : { ok: null }
  teardownControl()
  // volumes criados durante a rodada e que sobraram (rode a suíte sozinha no host para esta conta valer)
  const leftVol = sh('docker', ['volume', 'ls', '-q']).stdout.split('\n').filter((v) => v && !volumes0.has(v))
  console.log(`Limpeza: down --purge ${JSON.stringify(final)}; containers remanescentes=${left.length}; processos remanescentes=${leftProc.length}; volumes novos remanescentes=${leftVol.length}; controle intacto até o fim=${ctl.ok}`)
  if (transportRetries.length) console.log(`Novas tentativas por falha de transporte (keep-alive): ${transportRetries.length} — ${transportRetries.join('; ')}`)
  const count = (s) => results.filter((r) => r.status === s).length
  const summary = { PASS: count('PASS'), FAIL: count('FAIL'), BLOCKED: count('BLOCKED'), INCONCLUSIVE: count('INCONCLUSIVE'), 'NOT RUN': count('NOT RUN'), 'NOT APPLICABLE': count('NOT APPLICABLE') }
  fs.writeFileSync(path.join(evid, 'catalogo.json'), JSON.stringify(catalog, null, 2))
  fs.writeFileSync(path.join(evid, 'resultados.json'), JSON.stringify({ source, candidate: candA, copies: { A, B, C, D, L }, control: { ...ctrl, intactAtEnd: ctl.ok }, cleanup: final, leftovers: { containers: left, processes: leftProc, volumes: leftVol }, transportRetries, summary, results }, null, 2))
  if (!keep) {
    sh('git', ['worktree', 'remove', '--force', B], { cwd: A })
    fs.rmSync(work, { recursive: true, force: true })
  }
  console.log(`\nResumo: ${JSON.stringify(summary)} de ${results.length} cenários. Evidências: ${evid}`)
  process.exitCode = summary.FAIL ? 1 : 0
}
