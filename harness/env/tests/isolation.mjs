#!/usr/bin/env node
// npm run test:isolation — validação do isolamento entre cópias (docs/isolation/07).
// Cria cópias DESCARTÁVEIS da revisão candidata em os.tmpdir() e exercita nelas os comandos
// públicos (npm run up/down/status), nunca a cópia de trabalho nem recursos do usuário:
//   copia-a            clone da revisão candidata (como o "clone limpo" do avaliador)
//   copia-b            git worktree add ../copia-b (como o avaliador)
//   "outro dir"/copia-a  mesmo nome de pasta da A, caminho com espaço (3ª instância)
//   copia-a-copiada    cp -r da A com .env, node_modules e .balcao (estado de outra cópia)
// Não depende de portas fixas: pode rodar com outras cópias do Balcão no ar.
// Saída: uma linha por cenário ISO-xxx + resultados.json e logs de cada comando.
// Código: 0 todos aprovados (ou N/A justificado) · 1 algum reprovado · 2 pré-condição.
// Uso: npm run test:isolation [-- --keep] [-- --out <pasta>] [-- --only ISO-001,ISO-002]
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { makeCandidate } from './candidate.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const source = fs.realpathSync(path.resolve(here, '..', '..', '..'))
const argv = process.argv.slice(2)
const keep = argv.includes('--keep')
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

const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'balcao-isotest-')))
const evid = path.resolve(argOf('--out') || `${work}-evidencias`)
fs.mkdirSync(evid, { recursive: true })
const A = path.join(work, 'copia-a')
const B = path.join(work, 'copia-b')
const C = path.join(work, 'outro dir', 'copia-a')
const D = path.join(work, 'copia-a-copiada')
fs.mkdirSync(path.dirname(C), { recursive: true })
const candA = makeCandidate(source, A)
const wt = sh('git', ['worktree', 'add', '-q', '../copia-b'], { cwd: A })
if (wt.code !== 0) {
  console.error(`git worktree add falhou: ${wt.out}`)
  process.exit(2)
}
const candC = makeCandidate(source, C)
const NAME = { [A]: 'A', [B]: 'B', [C]: 'C', [D]: 'D' }
const header = `Origem ${source} (HEAD ${candA.baseHead}; ${candA.overlaid} alteração(ões) não commitada(s) incluída(s))\n` +
  `A=${A} (HEAD ${candA.head})\nB=${B} (worktree de A)\nC=${C} (HEAD ${candC.head})\nEvidências: ${evid}`
console.log(header)
fs.writeFileSync(path.join(evid, '000-ambiente.txt'), `${header}\nnode ${process.version}\n${sh('docker', ['version', '--format', 'docker {{.Server.Version}}']).out}\n${sh('docker', ['compose', 'version']).out}\n` +
  `containers antes: ${sh('docker', ['ps', '-a', '--format', '{{.Names}}']).out || '(nenhum)'}\n`)

// ---------- utilidades ----------
let seq = 0
const logName = (copy, cmd) => `${String(++seq).padStart(3, '0')}-${NAME[copy] || 'x'}-${cmd}.log`
function harness(copy, cmd, { env = {}, args = [], cwd = copy } = {}) {
  const r = spawnSync(process.execPath, [path.join(copy, 'harness', 'env', `${cmd}.mjs`), ...args], {
    cwd, encoding: 'utf8', env: { ...process.env, ...env }, timeout: 900_000,
  })
  const out = `${r.stdout || ''}${r.stderr || ''}`
  const file = logName(copy, cmd)
  fs.writeFileSync(path.join(evid, file), `$ (${cwd}) npm run ${cmd} ${args.join(' ')} ${JSON.stringify(env)}\n${out}\nexit=${r.status}\n`)
  return { code: r.status, out, log: file }
}
// Execução assíncrona (concorrência); onLine permite agir no meio da subida.
function harnessAsync(copy, cmd, { env = {}, args = [], onLine } = {}) {
  const child = spawn(process.execPath, [path.join(copy, 'harness', 'env', `${cmd}.mjs`), ...args], {
    cwd: copy, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'],
  })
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
    child.on('close', (code) => {
      fs.writeFileSync(path.join(evid, file), `$ (${copy}) npm run ${cmd} ${args.join(' ')} ${JSON.stringify(env)} [assíncrono]\n${out}\nexit=${code}\n`)
      resolve({ code, out, log: file })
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
const envOf = (copy) => Object.fromEntries(fs.readFileSync(path.join(copy, 'api', '.env'), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const record = (copy, svc) => { try { return JSON.parse(fs.readFileSync(path.join(copy, '.balcao', 'run', `${svc}.json`), 'utf8')) } catch { return null } }
const alive = (pid) => { try { process.kill(pid, 0); return true } catch { return false } }
const apiUrl = (copy) => `http://localhost:${inst(copy).ports.api}`
async function call(copy, p, { token, json, form, method, headers = {} } = {}) {
  const h = { ...headers }
  if (token) h.Authorization = `Bearer ${token}`
  let body
  if (json !== undefined) { h['Content-Type'] = 'application/json'; body = JSON.stringify(json) }
  else if (form) body = form
  // uma nova tentativa só para falha de transporte (conexão keep-alive fechada pelo servidor
  // no instante do reuso — corrida conhecida do undici); respostas HTTP nunca são repetidas
  const go = () => fetch(`${apiUrl(copy)}${p}`, { method: method || (body ? 'POST' : 'GET'), headers: h, body, signal: AbortSignal.timeout(10_000) })
  let res
  try {
    res = await go()
  } catch (err) {
    if (err.name !== 'TypeError') throw err
    transportRetries.push(`${NAME[copy]} ${p}: ${err.cause?.code || err.cause?.message || err.message}`)
    res = await go()
  }
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: res.status, body: data, headers: res.headers }
}
async function login(copy, email = 'cliente@balcao.dev', password = 'Cliente@123') {
  const r = await call(copy, '/api/auth/login', { json: { email, password } })
  return r.status === 200 ? r.body.token : null
}
async function healthy(copy) {
  try { return (await call(copy, '/api/health')).body?.db === 'ok' } catch { return false }
}
function psql(copy, sql, db) {
  const i = inst(copy)
  const container = `${i.composeProject}-db-1`
  return sh('docker', ['exec', container, 'psql', '-U', 'balcao', '-d', db || i.dbName, '-tAc', sql]).stdout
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
const ticketIn = async (copy, token, id) => (await call(copy, `/api/tickets/${id}`, { token })).status
const listTitles = async (copy, token) => ((await call(copy, '/api/tickets', { token })).body?.items || []).map((t) => t.title)
const listen = (port, host = '127.0.0.1') => new Promise((resolve, reject) => {
  const srv = net.createServer()
  srv.once('error', reject)
  srv.listen(port, host, () => resolve(srv))
})
const lockHashes = (copy) => sh('git', ['hash-object', 'api/package-lock.json', 'web/package-lock.json', 'blackbox/package-lock.json', 'package.json'], { cwd: copy }).stdout
const porcelain = (copy) => sh('git', ['status', '--porcelain'], { cwd: copy }).stdout
const tag = `${Date.now().toString(36)}`

const results = []
const transportRetries = []
async function scenario(id, req, name, fn) {
  if (only && !only.has(id)) return
  const t0 = Date.now()
  let st = 'APROVADO', observed = '', exit = null, log = '', note = ''
  try {
    const r = await fn()
    observed = r.observed
    exit = r.exit ?? null
    log = r.log ?? ''
    note = r.note ?? ''
    if (r.na) st = 'NÃO APLICÁVEL'
    else if (!r.ok) st = 'REPROVADO'
  } catch (err) {
    st = 'REPROVADO'
    observed = `exceção: ${err.stack || err.message}`
  }
  results.push({ id, req, name, status: st, exit, observed, log, note, seconds: +((Date.now() - t0) / 1000).toFixed(1) })
  const mark = st === 'APROVADO' ? 'OK  ' : st === 'NÃO APLICÁVEL' ? 'N/A ' : 'FAIL'
  console.log(`${mark} ${id} ${name} — exit=${exit} — ${observed}`)
}

const locks0 = { A: lockHashes(A), B: lockHashes(B), C: lockHashes(C) }
const shared = {}
const tmpUploads = '/tmp/balcao/uploads'
const tmpUploadsBefore = fs.existsSync(tmpUploads) ? fs.readdirSync(tmpUploads).length : null

try {
  // ======================= Identidade (sem Docker) =======================
  await scenario('ISO-001', 'RO-05 ADR-002', 'Identificação: A e B (worktree, mesmo commit) com identidades diferentes; cálculo puro', async () => {
    const { computeIdentity, slugify } = await import(path.join(A, 'harness', 'env', 'lib', 'instance.mjs'))
    const sa = status(A), sb = status(B)
    const sameCommit = sh('git', ['rev-parse', 'HEAD'], { cwd: A }).stdout === sh('git', ['rev-parse', 'HEAD'], { cwd: B }).stdout
    const i1 = computeIdentity('/x/copia-a'), i2 = computeIdentity('/y/copia-a')
    const long = computeIdentity('/x/' + 'a'.repeat(200))
    const weird = computeIdentity('/x/Cópia Ação #1 (teste)')
    const win1 = computeIdentity('C:\\Projetos\\Copia-A', { platform: 'win32' }), win2 = computeIdentity('c:/projetos/copia-a', { platform: 'win32' })
    const bad = computeIdentity('/x/a', { override: 'Inválido!' })
    const ovr = computeIdentity('/x/a', { override: 'minha-copia' })
    const checks = {
      idsDiferentes: sa.instance.id !== sb.instance.id,
      mesmoCommit: sameCommit,
      projetosDiferentes: sa.composeProject !== sb.composeProject,
      bancosDiferentes: sa.database !== sb.database,
      mesmoNomePaisDiferentes: i1.id !== i2.id && i1.slug === i2.slug,
      determinismo: computeIdentity('/x/copia-a').id === i1.id,
      limiteTamanho: long.id.length <= 29 && long.dbName.length <= 58 && long.composeProject.length <= 63,
      caracteresNormalizados: /^[a-z0-9-]+$/.test(weird.id) && /^[a-z0-9_]+$/.test(weird.dbName) && weird.slug === slugify('Cópia Ação #1 (teste)'),
      windowsSemCaixa: win1.hash === win2.hash,
      overrideInvalidoRejeitado: bad.errors.length === 1,
      overrideValido: ovr.id === 'minha-copia' && ovr.composeProject === 'balcao-minha-copia',
    }
    return { ok: Object.values(checks).every(Boolean), observed: `A=${sa.instance.id} B=${sb.instance.id} ${JSON.stringify(checks)}` }
  })

  await scenario('ISO-002', 'RO-05 ADR-002', 'Mesmo nome de pasta (copia-a em dois lugares, com espaço), subpastas e link simbólico', async () => {
    const sa = status(A), sc = status(C)
    const fromApi = status(A, path.join(A, 'api'))
    const fromWebSrc = status(A, path.join(A, 'web', 'src'))
    const link = path.join(work, 'atalho-para-a')
    fs.symlinkSync(A, link)
    const viaLink = spawnSync(process.execPath, [path.join(link, 'harness', 'env', 'status.mjs'), '--json'], { cwd: link, encoding: 'utf8' })
    const linkId = JSON.parse(viaLink.stdout).instance.id
    const checks = {
      mesmoNomeIdsDiferentes: path.basename(A) === path.basename(C) && sa.instance.id !== sc.instance.id,
      subpastaApi: fromApi.instance.id === sa.instance.id,
      subpastaWebSrc: fromWebSrc.instance.id === sa.instance.id,
      linkSimbolico: linkId === sa.instance.id,
      caminhoComEspaco: C.includes(' ') && sc.root === C,
    }
    return { ok: Object.values(checks).every(Boolean), observed: `A=${sa.instance.id} C=${sc.instance.id} link=${linkId} ${JSON.stringify(checks)}` }
  })

  // ======================= Subida concorrente (cópias limpas) =======================
  await scenario('ISO-004', 'RO-05 RO-01 R-34', 'Subida CONCORRENTE de A e B a partir de cópias limpas (sem node_modules/.env)', async () => {
    const t0 = Date.now()
    const ra = harnessAsync(A, 'up'), rb = harnessAsync(B, 'up')
    const [a, b] = await Promise.all([ra.done, rb.done])
    const secs = ((Date.now() - t0) / 1000).toFixed(1)
    const pa = inst(A).ports, pb = inst(B).ports
    const all = [...Object.values(pa), ...Object.values(pb)]
    const sa = status(A), sb = status(B)
    shared.firstPorts = { A: pa, B: pb }
    return {
      ok: a.code === 0 && b.code === 0 && new Set(all).size === 6 && sa.overall === 'READY' && sb.overall === 'READY',
      exit: `${a.code}/${b.code}`, log: `${a.log},${b.log}`,
      observed: `${secs} s; portas A=${JSON.stringify(pa)} B=${JSON.stringify(pb)}; status A=${sa.overall} B=${sb.overall}`,
    }
  })

  await scenario('ISO-003', 'RO-05 CA-AMB-03 CA-V2.1', 'Coexistência sequencial: sobe A, confere; sobe B com A no ar; confere B e A de novo', async () => {
    const da = harness(A, 'down'), db = harness(B, 'down')
    const ua = harness(A, 'up')
    const s1 = status(A)
    const ub = harness(B, 'up')
    const s2 = status(B)
    const s3 = status(A)
    const ok = da.code === 0 && db.code === 0 && ua.code === 0 && ub.code === 0 && s1.overall === 'READY' && s2.overall === 'READY' && s3.overall === 'READY' && (await healthy(A)) && (await healthy(B))
    const samePorts = JSON.stringify(inst(A).ports) === JSON.stringify(shared.firstPorts?.A) && JSON.stringify(inst(B).ports) === JSON.stringify(shared.firstPorts?.B)
    return { ok: ok && samePorts, exit: `${ua.code}/${ub.code}`, log: `${ua.log},${ub.log}`, observed: `A=${s1.overall}→${s3.overall} B=${s2.overall}; portas iguais às da 1ª subida=${samePorts}` }
  })

  await scenario('ISO-004b', 'R-34 (mesma cópia)', 'Duas subidas simultâneas da MESMA cópia (A): uma espera a trava e falha com código 2', async () => {
    const r1 = harnessAsync(A, 'up'), r2 = harnessAsync(A, 'up')
    const [x, y] = await Promise.all([r1.done, r2.done])
    const codes = [x.code, y.code].sort()
    const lockMsg = [x, y].find((r) => r.code === 2)?.out.includes('outra operação') || false
    const s = status(A)
    return { ok: codes[0] === 0 && codes[1] === 2 && lockMsg && s.overall === 'READY', exit: `${x.code}/${y.code}`, log: `${x.log},${y.log}`, observed: `códigos ${codes}; mensagem de trava=${lockMsg}; A=${s.overall}` }
  })

  // ======================= Recursos =======================
  await scenario('ISO-005', 'RO-01 CA-V2.2 ADR-003', 'Portas: seis portas distintas, cada uma com o serviço da própria cópia; .env coerente', async () => {
    const ia = inst(A), ib = inst(B)
    const ea = envOf(A), eb = envOf(B)
    const checks = {
      distintas: new Set([...Object.values(ia.ports), ...Object.values(ib.ports)]).size === 6,
      faixa: [...Object.values(ia.ports), ...Object.values(ib.ports)].every((p) => p >= 20000 && p <= 32767),
      healthA: await healthy(A), healthB: await healthy(B),
      envA: ea.PORT === String(ia.ports.api) && ea.DATABASE_URL.includes(`:${ia.ports.db}/${ia.dbName}`) && ea.CORS_ORIGIN === `http://localhost:${ia.ports.web}`,
      envB: eb.PORT === String(ib.ports.api) && eb.DATABASE_URL.includes(`:${ib.ports.db}/${ib.dbName}`) && eb.CORS_ORIGIN === `http://localhost:${ib.ports.web}`,
      donos: record(A, 'api').port === ia.ports.api && record(B, 'web').port === ib.ports.web,
      dbSo127: sh('docker', ['port', `${ia.composeProject}-db-1`, '5432']).stdout.startsWith('127.0.0.1:'),
    }
    return { ok: Object.values(checks).every(Boolean), observed: JSON.stringify(checks) }
  })

  await scenario('ISO-006', 'RO-02 RF-05 ADR-004', 'Infraestrutura: container, rede e volume próprios, com rótulos de propriedade', async () => {
    const ia = inst(A), ib = inst(B)
    const label = (c, l) => sh('docker', ['inspect', '--format', `{{index .Config.Labels "${l}"}}`, c]).stdout
    const nets = (c) => sh('docker', ['inspect', '--format', '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}', c]).stdout
    const ca = `${ia.composeProject}-db-1`, cb = `${ib.composeProject}-db-1`
    const vols = sh('docker', ['volume', 'ls', '--filter', 'label=dev.balcao.instance', '--format', '{{.Name}}={{.Label "dev.balcao.instance"}}']).stdout
    const compose = fs.readFileSync(path.join(A, 'docker-compose.yml'), 'utf8')
    const checks = {
      workingDirA: label(ca, 'com.docker.compose.project.working_dir') === A,
      workingDirB: label(cb, 'com.docker.compose.project.working_dir') === B,
      instanciaA: label(ca, 'dev.balcao.instance') === ia.id,
      instanciaB: label(cb, 'dev.balcao.instance') === ib.id,
      redeA: nets(ca) === `${ia.composeProject}_default`,
      redeB: nets(cb) === `${ib.composeProject}_default`,
      volumes: vols.includes(`${ia.composeProject}_pgdata=${ia.id}`) && vols.includes(`${ib.composeProject}_pgdata=${ib.id}`),
      semNomesFixos: !/container_name|external:|name:/.test(compose.replace(/^#.*$/gm, '')),
    }
    fs.writeFileSync(path.join(evid, `${String(++seq).padStart(3, '0')}-docker-recursos.txt`),
      `${sh('docker', ['ps', '-a', '--filter', 'label=dev.balcao.instance', '--format', 'table {{.Names}}\t{{.Ports}}\t{{.Label "dev.balcao.instance"}}\t{{.Label "com.docker.compose.project.working_dir"}}']).out}\n\n` +
      `${sh('docker', ['network', 'ls', '--filter', 'label=com.docker.compose.project', '--format', '{{.Name}}']).out}\n\n${vols}\n`)
    return { ok: Object.values(checks).every(Boolean), observed: JSON.stringify(checks) }
  })

  await scenario('ISO-008', 'RO-02 RO-06 RN-02', 'Migrations e seed no destino correto: cada Postgres só tem os bancos da própria cópia', async () => {
    const ia = inst(A), ib = inst(B)
    const dbsA = psql(A, "SELECT string_agg(datname, ',' ORDER BY datname) FROM pg_database WHERE NOT datistemplate AND datname <> 'postgres'", 'postgres')
    const dbsB = psql(B, "SELECT string_agg(datname, ',' ORDER BY datname) FROM pg_database WHERE NOT datistemplate AND datname <> 'postgres'", 'postgres')
    const mig = (c) => psql(c, 'SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL')
    const migT = (c) => psql(c, 'SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL', inst(c).dbName + '_test')
    const users = (c) => psql(c, 'SELECT count(*) FROM "User"')
    const checks = {
      bancosA: dbsA === `${ia.dbName},${ia.dbName}_test`,
      bancosB: dbsB === `${ib.dbName},${ib.dbName}_test`,
      migrations: mig(A) === '4' && mig(B) === '4' && migT(A) === '4' && migT(B) === '4',
      seed: users(A) === '3' && users(B) === '3',
      seedRepetida: harness(A, 'up').out.includes('(0 registro(s) criado(s))') && users(A) === '3',
    }
    return { ok: Object.values(checks).every(Boolean), observed: `A[${dbsA}] B[${dbsB}] ${JSON.stringify(checks)}` }
  })

  // ======================= Dados =======================
  await scenario('ISO-007', 'RO-02 CA-AMB-03 CA-V3.3', 'Dados: registro de A ausente em B e vice-versa; alteração em A não afeta B (API + banco)', async () => {
    const ta = await login(A), tb = await login(B)
    const titleA = `ISO-007 A ${tag}`, titleB = `ISO-007 B ${tag}`
    const ca = await call(A, '/api/tickets', { token: ta, json: { title: titleA, description: 'registro identificável da cópia A' } })
    const cb = await call(B, '/api/tickets', { token: tb, json: { title: titleB, description: 'registro identificável da cópia B' } })
    shared.ticketA = ca.body.id
    shared.ticketB = cb.body.id
    const la = await listTitles(A, ta), lb = await listTitles(B, tb)
    const agentA = await login(A, 'agente@balcao.dev', 'Agente@123')
    const reply = await call(A, `/api/tickets/${ca.body.id}/replies`, { token: agentA, json: { body: `resposta ${tag}` } })
    const dbA = psql(A, `SELECT count(*) FROM "Ticket" WHERE title IN ('${titleA}','${titleB}')`)
    const dbB = psql(B, `SELECT count(*) FROM "Ticket" WHERE title IN ('${titleA}','${titleB}')`)
    const repliesB = psql(B, `SELECT count(*) FROM "Reply" WHERE body = 'resposta ${tag}'`)
    const repliesA = psql(A, `SELECT count(*) FROM "Reply" WHERE body = 'resposta ${tag}'`)
    const checks = {
      criados: ca.status === 201 && cb.status === 201,
      aEmA: la.includes(titleA), aNaoEmB: !lb.includes(titleA),
      bEmB: lb.includes(titleB), bNaoEmA: !la.includes(titleB),
      idDeANaApiB: (await ticketIn(B, tb, ca.body.id)) === 404,
      idDeBNaApiA: (await ticketIn(A, ta, cb.body.id)) === 404,
      bancoA: dbA === '1', bancoB: dbB === '1',
      alteracao: reply.status === 201 && repliesA === '1' && repliesB === '0',
    }
    return { ok: Object.values(checks).every(Boolean), observed: `chamado A=${ca.body.id} B=${cb.body.id} ${JSON.stringify(checks)}` }
  })

  // ======================= Worker / mensageria =======================
  await scenario('ISO-009', 'RO-04', 'Mensageria: inexistente (sem broker); a "fila" é a tabela Ticket do banco de cada cópia', async () => {
    const deps = ['api', 'web'].map((d) => JSON.parse(fs.readFileSync(path.join(A, d, 'package.json'), 'utf8')))
    const names = deps.flatMap((p) => Object.keys({ ...p.dependencies, ...p.devDependencies }))
    const brokers = names.filter((n) => /amqp|kafka|bull|redis|rabbit|nats|sqs|pubsub|mqtt|zeromq/i.test(n))
    const read = (...p) => fs.readFileSync(path.join(A, 'api', 'src', ...p), 'utf8')
    // Passo 11 (B2): o worker consulta a tabela pelo repositório de triagem, que usa a conexão
    // compartilhada de repositories/prisma.ts, ligada à DATABASE_URL da cópia (config/env.ts).
    const worker = read('jobs', 'triage-worker.ts')
    const repo = read('repositories', 'triage-repository.ts')
    const conn = read('repositories', 'prisma.ts')
    const polls = worker.includes('triageRepository.pending(') && repo.includes("triageStatus: 'pending'") && conn.includes('env.DATABASE_URL') && read('config', 'env.ts').includes('DATABASE_URL')
    return { na: brokers.length === 0 && polls, ok: brokers.length === 0 && polls, observed: `bibliotecas de mensageria=${JSON.stringify(brokers)}; worker consulta Ticket(triageStatus=pending) via DATABASE_URL=${polls}`, note: 'isolamento da fila = isolamento do banco (ISO-007/ISO-010)' }
  })

  await scenario('ISO-010', 'RO-04 CA-AMB-03 CA-V3.1 CA-V3.4', 'Workers: cada um triа só os chamados da própria cópia; worker de B parado não é suprido pelo de A', async () => {
    const ta = await login(A), tb = await login(B)
    const mk = (c, t, s) => call(c, '/api/tickets', { token: t, json: { title: `Fatura em dobro, urgente ${s} ${tag}`, description: 'Paguei duas vezes a mesma fatura.' } })
    const a = (await mk(A, ta, 'A')).body
    const triadoA = await waitFor(async () => { const r = await call(A, `/api/tickets/${a.id}`, { token: ta }); return r.body.triageStatus === 'done' ? r.body : null }, 15_000)
    // worker de B: SIGKILL (processo registrado e validado desta cópia de teste)
    const wb = record(B, 'worker')
    process.kill(-wb.pid, 'SIGKILL')
    await sleep(500)
    const b = (await mk(B, tb, 'B')).body
    await sleep(8_000) // 4 intervalos de triagem: o worker de A NÃO pode triar o chamado de B
    const pendenteB = (await call(B, `/api/tickets/${b.id}`, { token: tb })).body.triageStatus
    const st = status(B)
    const up = harness(B, 'up') // reconcilia: reinicia só o worker de B
    const triadoB = await waitFor(async () => { const r = await call(B, `/api/tickets/${b.id}`, { token: tb }); return r.body.triageStatus === 'done' ? r.body : null }, 15_000)
    const logA = fs.readFileSync(path.join(A, '.balcao', 'logs', 'worker.log'), 'utf8')
    const logB = fs.readFileSync(path.join(B, '.balcao', 'logs', 'worker.log'), 'utf8')
    shared.triage = { a: a.id, b: b.id }
    const checks = {
      aTriadoEmA: !!triadoA && `${triadoA.category}/${triadoA.priority}` === 'billing/urgent',
      bPendenteComWorkerBParado: pendenteB === 'pending',
      statusBDegradado: st.overall === 'DEGRADED' && st.components.worker.state === 'FAILED',
      upReiniciaSoWorkerB: up.code === 0 && /worker: registro antigo descartado|worker: iniciado/.test(up.out) && up.out.includes('api: já em execução'),
      bTriadoAposVolta: !!triadoB && triadoB.triageStatus === 'done',
      logA: logA.includes(`chamado ${a.id} triado`) && !logA.includes(b.id),
      logB: logB.includes(`chamado ${b.id} triado`) && !logB.includes(a.id),
      workerAIntacto: alive(record(A, 'worker').pid),
    }
    return { ok: Object.values(checks).every(Boolean), exit: up.code, log: up.log, observed: `chamado A=${a.id} (${triadoA?.category}/${triadoA?.priority}) B=${b.id} ${JSON.stringify(checks)}` }
  })

  // ======================= Arquivos e logs =======================
  await scenario('ISO-013', 'RO-03 CA-V3.2', 'Anexos, logs e estado: arquivos só na pasta da própria cópia', async () => {
    const ta = await login(A)
    const form = new FormData()
    form.append('file', new Blob([`anexo ${tag}`], { type: 'text/plain' }), 'nota.txt')
    const up = await call(A, `/api/tickets/${shared.ticketA}/attachments`, { token: ta, form })
    const filesA = fs.readdirSync(path.join(A, '.balcao', 'uploads'))
    const filesB = fs.existsSync(path.join(B, '.balcao', 'uploads')) ? fs.readdirSync(path.join(B, '.balcao', 'uploads')) : []
    const stored = up.body?.storedName || up.body?.filename || null
    const containsTag = filesA.some((f) => fs.readFileSync(path.join(A, '.balcao', 'uploads', f), 'utf8').includes(tag))
    const tmpNow = fs.existsSync(tmpUploads) ? fs.readdirSync(tmpUploads).length : null
    const checks = {
      upload: up.status === 201,
      naPastaDeA: containsTag,
      foraDaPastaDeB: !filesB.some((f) => fs.readFileSync(path.join(B, '.balcao', 'uploads', f), 'utf8').includes(tag)),
      tmpCompartilhadaIntocada: tmpNow === tmpUploadsBefore,
      envUpload: envOf(A).UPLOAD_DIR === path.join(A, '.balcao', 'uploads') && envOf(B).UPLOAD_DIR === path.join(B, '.balcao', 'uploads'),
      logsSeparados: fs.existsSync(path.join(A, '.balcao', 'logs', 'api.log')) && fs.existsSync(path.join(B, '.balcao', 'logs', 'api.log')),
      estadoSeparado: inst(A).root === A && inst(B).root === B,
    }
    void stored
    return { ok: Object.values(checks).every(Boolean), observed: `anexos A=${filesA.length} B=${filesB.length} ${JSON.stringify(checks)}` }
  })

  // ======================= Front e sessões =======================
  await scenario('ISO-011', 'RF-17 CA-V2.3 ADR-006', 'Front→API: cada front embute a URL da própria API; CORS só aceita o próprio front', async () => {
    const ia = inst(A), ib = inst(B)
    // Passo 9 (G5): a URL da API do front fica em web/src/config/env.ts (importada pelo cliente).
    const client = async (c) => (await fetch(`http://localhost:${inst(c).ports.web}/src/config/env.ts`)).text()
    const sa = await client(A), sb = await client(B)
    const preflight = async (apiCopy, origin) => {
      const r = await fetch(`${apiUrl(apiCopy)}/api/tickets`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' } })
      return r.headers.get('access-control-allow-origin')
    }
    const checks = {
      frontAApontaApiA: sa.includes(`localhost:${ia.ports.api}`) && !sa.includes(`localhost:${ib.ports.api}`),
      frontBApontaApiB: sb.includes(`localhost:${ib.ports.api}`) && !sb.includes(`localhost:${ia.ports.api}`),
      corsAProprio: (await preflight(A, `http://localhost:${ia.ports.web}`)) === `http://localhost:${ia.ports.web}`,
      corsBProprio: (await preflight(B, `http://localhost:${ib.ports.web}`)) === `http://localhost:${ib.ports.web}`,
      corsCruzadoNegado: (await preflight(A, `http://localhost:${ib.ports.web}`)) !== `http://localhost:${ib.ports.web}`,
    }
    return { ok: Object.values(checks).every(Boolean), observed: JSON.stringify(checks) }
  })

  await scenario('ISO-012', 'RF-17 CA-V2.3 (login pelo front)', 'Sessões: mesmo navegador nos dois fronts; login/logout independentes; token de A recusado em B', async () => {
    const ta = await login(A)
    const cross = await call(B, '/api/tickets', { token: ta })
    let browser = null
    let pw
    try {
      pw = (await import('node:module')).createRequire(import.meta.url)('playwright')
    } catch {
      return { ok: cross.status === 401, observed: `playwright indisponível; token de A em B → HTTP ${cross.status}`, note: 'parte de navegador não executada' }
    }
    try {
      browser = await pw.chromium.launch()
      const ctx = await browser.newContext() // um único perfil: mesmo "navegador" para as duas cópias
      const pa = await ctx.newPage(), pb = await ctx.newPage()
      const webA = `http://localhost:${inst(A).ports.web}`, webB = `http://localhost:${inst(B).ports.web}`
      const doLogin = async (page, url, email, pass) => {
        await page.goto(url)
        await page.fill('input[type=email]', email)
        await page.fill('input[type=password]', pass)
        await page.click('button[type=submit]')
        await page.waitForFunction(() => !!localStorage.getItem('token'), null, { timeout: 15_000 })
      }
      await doLogin(pa, webA, 'cliente@balcao.dev', 'Cliente@123')
      await doLogin(pb, webB, 'admin@balcao.dev', 'Admin@123')
      await pa.waitForTimeout(1500)
      const userA = await pa.evaluate(() => JSON.parse(localStorage.getItem('user') || 'null')?.email)
      const userB = await pb.evaluate(() => JSON.parse(localStorage.getItem('user') || 'null')?.email)
      await pa.reload()
      await pa.waitForTimeout(1500)
      const textA = await pa.textContent('body')
      await pa.screenshot({ path: path.join(evid, `${String(++seq).padStart(3, '0')}-front-A-cliente.png`) })
      await pb.screenshot({ path: path.join(evid, `${String(++seq).padStart(3, '0')}-front-B-admin.png`) })
      // logout em B (limpa o armazenamento da origem B) não afeta A
      await pb.evaluate(() => { localStorage.removeItem('token'); localStorage.removeItem('user') })
      const tokenAStill = await pa.evaluate(() => !!localStorage.getItem('token'))
      const cookies = await ctx.cookies()
      const checks = {
        tokenAEmBRecusado: cross.status === 401,
        sessoesSimultaneas: userA === 'cliente@balcao.dev' && userB === 'admin@balcao.dev',
        frontAMostraDadosDeA: textA.includes(`ISO-007 A ${tag}`) && !textA.includes(`ISO-007 B ${tag}`),
        logoutBNaoAfetaA: tokenAStill,
        semCookies: cookies.length === 0,
      }
      return { ok: Object.values(checks).every(Boolean), observed: JSON.stringify(checks) }
    } finally {
      if (browser) await browser.close()
    }
  })

  // ======================= Verificações existentes =======================
  await scenario('ISO-014', 'preparação dos gates (Passo 7)', 'Verificações existentes (tsc da API) independentes: erro temporário só em A', async () => {
    const tsc = (c) => sh(process.execPath, [path.join(c, 'api', 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit', '-p', path.join(c, 'api', 'tsconfig.json')], { cwd: path.join(c, 'api') })
    const base = [tsc(A).code, tsc(B).code]
    const tmp = path.join(A, 'api', 'src', 'services', `iso-temporario-${tag}.ts`)
    fs.writeFileSync(tmp, 'export const quebrado: number = "texto"\n')
    const withErr = [tsc(A), tsc(B)]
    fs.rmSync(tmp)
    const after = [tsc(A).code, tsc(B).code]
    fs.writeFileSync(path.join(evid, `${String(++seq).padStart(3, '0')}-tsc-A-com-erro.log`), withErr[0].out)
    const checks = {
      baseLimpa: base[0] === 0 && base[1] === 0,
      aFalha: withErr[0].code !== 0 && withErr[0].out.includes(`iso-temporario-${tag}.ts`),
      bInalterada: withErr[1].code === 0,
      voltaAoNormal: after[0] === 0 && after[1] === 0,
      gitLimpo: porcelain(A) === '' && porcelain(B) === '',
    }
    return { ok: Object.values(checks).every(Boolean), observed: JSON.stringify(checks), note: 'gates G1–G10 ainda não existem (Passos 7/8); independência deles fica para os Passos 8, 11 e 15' }
  })

  // ======================= Terceira cópia =======================
  await scenario('ISO-022', 'generalização', 'Terceira cópia (mesmo nome da A, caminho com espaço) sobe com A e B no ar; derrubada localizada', async () => {
    const u = harness(C, 'up')
    const sc = status(C)
    const ports = [A, B, C].flatMap((c) => Object.values(inst(c).ports))
    const three = [A, B, C].map((c) => status(c).overall)
    const tc = await login(C)
    const listC = await listTitles(C, tc)
    const d = harness(C, 'down')
    const after = [status(A).overall, status(B).overall]
    return {
      ok: u.code === 0 && sc.overall === 'READY' && new Set(ports).size === 9 && three.every((s) => s === 'READY') && !listC.includes(`ISO-007 A ${tag}`) && d.code === 0 && after.every((s) => s === 'READY'),
      exit: `${u.code}/${d.code}`, log: `${u.log},${d.log}`, observed: `C=${sc.instance.id}; 9 portas distintas=${new Set(ports).size === 9}; simultâneas=${three}; após down C: A,B=${after}`,
    }
  })

  // ======================= Encerramento independente =======================
  async function shutdownScenario(X, Y) {
    const ix = inst(X), iy = inst(Y)
    const pidsX = ['api', 'worker', 'web'].map((s) => record(X, s).pid)
    const pidsY = ['api', 'worker', 'web'].map((s) => record(Y, s).pid)
    const d = harness(X, 'down')
    const xGone = pidsX.every((p) => !alive(p)) && sh('docker', ['ps', '-aq', '--filter', `label=com.docker.compose.project=${ix.composeProject}`]).stdout === ''
    const xVolume = sh('docker', ['volume', 'ls', '-q', '--filter', `label=com.docker.compose.project=${ix.composeProject}`]).stdout !== ''
    const yPids = pidsY.every(alive)
    const ty = await login(Y)
    const t = (await call(Y, '/api/tickets', { token: ty, json: { title: `Fatura em dobro, urgente pós-down ${NAME[X]} ${tag}`, description: 'Paguei duas vezes a mesma fatura.' } })).body
    const triado = await waitFor(async () => (await call(Y, `/api/tickets/${t.id}`, { token: ty })).body.triageStatus === 'done', 15_000)
    const yData = psql(Y, `SELECT count(*) FROM "Ticket" WHERE title = 'ISO-007 ${NAME[Y]} ${tag}'`) === '1'
    const sy = status(Y)
    const u = harness(X, 'up')
    const samePorts = JSON.stringify(inst(X).ports) === JSON.stringify(ix.ports)
    const xData = psql(X, `SELECT count(*) FROM "Ticket" WHERE title = 'ISO-007 ${NAME[X]} ${tag}'`) === '1'
    const both = [status(X).overall, status(Y).overall]
    void iy
    return { d, u, xGone, xVolume, yPids, triado: !!triado, yData, sy: sy.overall, samePorts, xData, both }
  }

  await scenario('ISO-015', 'RF-05 CA-AMB-04 CA-V9.1', 'Derrubar A: recursos de A encerrados (volume mantido); B segue funcional (login, chamado, triagem)', async () => {
    const r = await shutdownScenario(A, B)
    shared.restartA = r
    const ok = r.d.code === 0 && r.xGone && r.xVolume && r.yPids && r.triado && r.yData && r.sy === 'READY'
    return { ok, exit: r.d.code, log: r.d.log, observed: JSON.stringify({ aEncerrada: r.xGone, volumeAMantido: r.xVolume, processosB: r.yPids, triagemB: r.triado, dadosB: r.yData, statusB: r.sy }) }
  })

  await scenario('ISO-017', 'RF-06 CA-V9.2 ADR-003', 'Reinicializar A: mesmas portas, dados preservados, A e B no ar', async () => {
    const r = shared.restartA
    return { ok: r.u.code === 0 && r.samePorts && r.xData && r.both.every((s) => s === 'READY'), exit: r.u.code, log: r.u.log, observed: JSON.stringify({ mesmasPortas: r.samePorts, dadosA: r.xData, estados: r.both }) }
  })

  await scenario('ISO-016', 'RF-05 CA-AMB-04 CA-V9.1', 'Derrubar B (invertido): A segue funcional; B volta com os mesmos dados', async () => {
    const r = await shutdownScenario(B, A)
    const ok = r.d.code === 0 && r.xGone && r.xVolume && r.yPids && r.triado && r.yData && r.sy === 'READY' && r.u.code === 0 && r.samePorts && r.xData && r.both.every((s) => s === 'READY')
    return { ok, exit: `${r.d.code}/${r.u.code}`, log: `${r.d.log},${r.u.log}`, observed: JSON.stringify({ bEncerrada: r.xGone, volumeBMantido: r.xVolume, processosA: r.yPids, triagemA: r.triado, dadosA: r.yData, statusA: r.sy, bVoltou: r.both }) }
  })

  await scenario('ISO-021', 'RF-04 RF-05', 'Derrubada repetida (C já parada, duas vezes): código 0, A e B intactas', async () => {
    const d1 = harness(C, 'down'), d2 = harness(C, 'down')
    const s = [status(A).overall, status(B).overall]
    return { ok: d1.code === 0 && d2.code === 0 && d2.out.includes('não estava em execução') && s.every((x) => x === 'READY'), exit: `${d1.code}/${d2.code}`, log: `${d1.log},${d2.log}`, observed: `A,B=${s}` }
  })

  // ======================= Colisões =======================
  await scenario('ISO-018', 'R-34 ADR-003', 'Porta ocupada: (a) gravada ocupada → realoca; (b) explícita ocupada → falha segura; (c) corrida → realoca', async () => {
    const ia = inst(A)
    harness(A, 'down')
    // (a) processo externo na porta gravada da API de A
    const ext = await listen(ia.ports.api)
    const ua = harness(A, 'up')
    const newApi = inst(A).ports.api
    const extAlive = ext.listening
    // (b) BALCAO_WEB_PORT apontando para a porta ocupada: falha, nada encerrado
    harness(A, 'down')
    const ub = harness(A, 'up', { env: { BALCAO_WEB_PORT: String(ia.ports.api) } })
    const extAlive2 = ext.listening
    ext.close()
    // (c) corrida: a porta do front é ocupada DEPOIS da verificação e ANTES do uso
    harness(A, 'down')
    // a porta é lida do instance.json no início da janela (a subida já gravou a alocação);
    // lê-la antes da subida daria a porta de (b), que veio de variável e não é reutilizada
    let webPort = null
    let grabbed = null
    const race = harnessAsync(A, 'up', {
      env: { BALCAO_TEST_RACE: 'web:4000' },
      onLine: (l) => {
        if (l.includes('janela de corrida') && !grabbed) {
          webPort = inst(A).ports.web
          grabbed = listen(webPort, '::').catch(() => listen(webPort))
        }
      },
    })
    const uc = await race.done
    const raceSrv = grabbed ? await grabbed : null
    const raceAlive = raceSrv?.listening
    if (raceSrv) raceSrv.close()
    const newWeb = inst(A).ports.web
    const sb = status(B)
    const checks = {
      a_realocou: ua.code === 0 && newApi !== ia.ports.api && ua.out.includes('porta gravada ocupada'),
      a_externoIntacto: extAlive,
      b_falhaSegura: ub.code === 1 && ub.out.includes('BALCAO_WEB_PORT') && extAlive2,
      c_realocou: uc.code === 0 && webPort !== null && newWeb !== webPort && uc.out.includes('tomada entre a alocação e o uso'),
      c_externoIntacto: !!raceAlive,
      c_corsAtualizado: envOf(A).CORS_ORIGIN === `http://localhost:${newWeb}`,
      bIntacta: sb.overall === 'READY',
    }
    return { ok: Object.values(checks).every(Boolean), exit: `${ua.code}/${ub.code}/${uc.code}`, log: `${ua.log},${ub.log},${uc.log}`, observed: `API ${ia.ports.api}->${newApi}; front ${webPort}->${newWeb}; ${JSON.stringify(checks)}` }
  })

  await scenario('ISO-019', 'R-33 R-37 RO-05', 'Estado desatualizado: instance.json corrompido, trava e PID mortos, diretório copiado com .env/.balcao, estado do Passo 5', async () => {
    // (a) instance.json corrompido + trava e registro de PID de processos mortos
    harness(A, 'down')
    const portsBefore = inst(A).ports
    fs.writeFileSync(path.join(A, '.balcao', 'instance.json'), '{ corrompido')
    const dead = spawnSync('true').pid
    fs.writeFileSync(path.join(A, '.balcao', 'lock'), JSON.stringify({ pid: dead, command: 'up', startedAt: 'x' }))
    fs.writeFileSync(path.join(A, '.balcao', 'run', 'worker.json'), JSON.stringify({ service: 'worker', pid: dead, args: ['x'] }))
    const ua = harness(A, 'up')
    // sem o registro, as portas voltam a ser as da sequência da cópia (não necessariamente as de antes)
    const pa = Object.values(inst(A).ports)
    const recovered = ua.code === 0 && ua.out.includes('ilegível') && fs.readdirSync(path.join(A, '.balcao')).some((f) => f.startsWith('instance.json.corrompido-')) &&
      new Set(pa).size === 3 && !ua.out.includes('outra operação') && status(A).overall === 'READY'
    void portsBefore
    // (b) cópia do diretório inteiro (cp -r) com A NO AR: .env, node_modules e .balcao de A vão junto
    const pidsA = ['api', 'worker', 'web'].map((s) => record(A, s).pid)
    sh('cp', ['-a', A, D])
    const sd = status(D)
    const ud = harness(D, 'up')
    const id = inst(D), ea = envOf(A), ed = envOf(D)
    const copied = {
      statusDetecta: sd.warnings.some((w) => w.includes('outra cópia')) && sd.overall !== 'READY',
      upOk: ud.code === 0 && ud.out.includes('veio de outra cópia'),
      novaIdentidade: id.id !== inst(A).id && id.root === D,
      portasProprias: Object.values(id.ports).every((p) => !Object.values(inst(A).ports).includes(p)),
      envRegenerado: ed.DATABASE_URL !== ea.DATABASE_URL && ed.UPLOAD_DIR === path.join(D, '.balcao', 'uploads') && ed.JWT_SECRET !== ea.JWT_SECRET && ed.CORS_ORIGIN !== ea.CORS_ORIGIN,
      processosDeAIntactos: pidsA.every(alive),
    }
    const dd = harness(D, 'down', { args: ['--purge'] })
    const aAfter = status(A).overall
    // (c) estado no formato do Passo 5 (sem id) + container "legado" do projeto <pasta> desta raiz
    const legacyProject = path.basename(D).toLowerCase()
    const legacyPort = 29999
    sh('docker', ['compose', '-p', legacyProject, '-f', path.join(D, 'docker-compose.yml'), 'up', '-d', 'db'], { cwd: D, env: { ...process.env, BALCAO_DB_PORT: String(legacyPort) } })
    fs.writeFileSync(path.join(D, '.balcao', 'instance.json'), JSON.stringify({ root: D, composeProject: legacyProject, dbName: 'balcao', ports: { api: 4000, web: 5173, db: legacyPort } }))
    const sl = status(D)
    const ul = harness(D, 'up')
    const legacyContainers = sh('docker', ['ps', '-aq', '--filter', `label=com.docker.compose.project=${legacyProject}`]).stdout
    const legacyVolume = sh('docker', ['volume', 'ls', '-q', '--filter', `label=com.docker.compose.project=${legacyProject}`]).stdout
    const dl = harness(D, 'down', { args: ['--purge'] })
    sh('docker', ['compose', '-p', legacyProject, '-f', path.join(D, 'docker-compose.yml'), 'down', '-v'], { cwd: D }) // recurso criado pelo teste
    const legacy = {
      statusAvisa: sl.warnings.some((w) => w.includes('anterior')),
      upMigra: ul.code === 0 && ul.out.includes(`projeto anterior desta cópia "${legacyProject}"`),
      containerLegadoEncerrado: legacyContainers === '',
      volumeLegadoMantido: legacyVolume !== '',
    }
    const ok = recovered && Object.values(copied).every(Boolean) && dd.code === 0 && aAfter === 'READY' && Object.values(legacy).every(Boolean) && dl.code === 0
    return { ok, exit: `${ua.code}/${ud.code}/${dd.code}/${ul.code}/${dl.code}`, log: `${ua.log},${ud.log},${dd.log},${ul.log},${dl.log}`, observed: JSON.stringify({ corrompidoRecuperado: recovered, copiado: copied, aAposDownD: aAfter, passo5: legacy }) }
  })

  await scenario('ISO-020', 'RF-03 R-21', 'Subida parcial de B (Ctrl+C e timeout) não afeta A; nova subida de B recupera', async () => {
    harness(B, 'down')
    let sent = false
    const r = harnessAsync(B, 'up', { onLine: (l, child) => { if (l.includes('api: iniciado') && !sent) { sent = true; child.kill('SIGINT') } } })
    const i = await r.done
    const sb1 = status(B)
    const t = harness(B, 'up', { env: { BALCAO_TIMEOUT_API_MS: '1' } })
    const sb2 = status(B)
    const sa = status(A)
    const healthA = await healthy(A)
    const u = harness(B, 'up')
    const sb3 = status(B)
    const checks = {
      interrompida: i.code === 130 && i.out.includes('ROLLBACK'),
      estadoB: sb1.recorded?.status === 'failed' && sb2.recorded?.status === 'failed' && t.code === 1,
      aIntacta: sa.overall === 'READY' && healthA,
      recuperada: u.code === 0 && sb3.overall === 'READY',
    }
    return { ok: Object.values(checks).every(Boolean), exit: `${i.code}/${t.code}/${u.code}`, log: `${i.log},${t.log},${u.log}`, observed: JSON.stringify(checks) }
  })

  await scenario('ISO-004c', 'R-34 (mesma cópia)', 'Derrubada durante a subida da mesma cópia: recusada pela trava (código 2); subida conclui', async () => {
    harness(A, 'down')
    let d = null
    const r = harnessAsync(A, 'up', { onLine: (l) => { if (l.startsWith('[DEPS]') && !d) d = harness(A, 'down') } })
    const u = await r.done
    const s = status(A)
    return { ok: d && d.code === 2 && d.out.includes('outra operação') && u.code === 0 && s.overall === 'READY', exit: `${d?.code}/${u.code}`, log: `${d?.log},${u.log}`, observed: `down durante up=${d?.code}; up=${u.code}; A=${s.overall}` }
  })

  // ======================= Regressão =======================
  await scenario('ISO-024', 'CA-AMB-05 CA-V4.1 CA-V4.2', 'Suíte caixa-preta do repositório contra A e contra B', async () => {
    const bb = path.join(A, 'blackbox')
    const ci = sh('npm', ['ci', '--no-audit', '--no-fund'], { cwd: bb })
    const run = (c) => sh('npm', ['test'], { cwd: bb, env: { ...process.env, API_URL: apiUrl(c) } })
    const ra = run(A), rb = run(B)
    const count = (o) => (o.match(/Tests\s+(\d+) passed \((\d+)\)/) || []).slice(1).join('/')
    fs.writeFileSync(path.join(evid, `${String(++seq).padStart(3, '0')}-blackbox-A.log`), ra.out)
    fs.writeFileSync(path.join(evid, `${String(++seq).padStart(3, '0')}-blackbox-B.log`), rb.out)
    return { ok: ci.code === 0 && ra.code === 0 && rb.code === 0, exit: `${ra.code}/${rb.code}`, observed: `A ${count(ra.out)} · B ${count(rb.out)}` }
  })

  await scenario('ISO-023', 'RO-08 RO-11', 'Lockfiles e git status intactos nas três cópias', async () => {
    const now = { A: lockHashes(A), B: lockHashes(B), C: lockHashes(C) }
    const p = { A: porcelain(A), B: porcelain(B), C: porcelain(C) }
    return { ok: JSON.stringify(now) === JSON.stringify(locks0) && Object.values(p).every((x) => x === ''), observed: `lockfiles ${JSON.stringify(now) === JSON.stringify(locks0) ? 'iguais' : 'ALTERADOS'}; porcelain=${JSON.stringify(p)}` }
  })
} finally {
  const final = {}
  for (const c of [D, C, B, A]) {
    if (!fs.existsSync(path.join(c, 'harness'))) continue
    const d = harness(c, 'down', { args: ['--purge'] })
    final[NAME[c]] = d.code
  }
  const left = sh('docker', ['ps', '-a', '--filter', `label=com.docker.compose.project.working_dir`, '--format', '{{.Label "com.docker.compose.project.working_dir"}}']).stdout.split('\n').filter((d) => d.startsWith(work))
  console.log(`Limpeza: down --purge ${JSON.stringify(final)}; containers remanescentes da validação: ${left.length}`)
  if (transportRetries.length) console.log(`Novas tentativas por falha de transporte (keep-alive): ${transportRetries.length} — ${transportRetries.join('; ')}`)
  const report = { source, candidate: candA, transportRetries, copies: { A, B, C, D }, startedLocks: locks0, cleanup: final, leftovers: left, results }
  fs.writeFileSync(path.join(evid, 'resultados.json'), JSON.stringify(report, null, 2))
  if (!keep) {
    sh('git', ['worktree', 'remove', '--force', B], { cwd: A })
    fs.rmSync(work, { recursive: true, force: true })
  }
  const failed = results.filter((r) => r.status === 'REPROVADO').length
  console.log(`\n${results.length - failed}/${results.length} cenários sem reprovação (${results.filter((r) => r.status === 'NÃO APLICÁVEL').length} não aplicável). Evidências: ${evid}`)
  process.exitCode = failed ? 1 : 0
}
