#!/usr/bin/env node
// npm run test:env — testes operacionais do ciclo de vida (docs/infrastructure/04).
// Roda TODOS os cenários numa cópia descartável (clone da revisão candidata — HEAD + alterações
// não commitadas — em os.tmpdir()), nunca na cópia de trabalho: falhas são simuladas só ali.
// Passo 6: as portas são as alocadas para a cópia descartável (instance.json); outras cópias
// do Balcão podem continuar no ar durante o teste.
// Saída: uma linha por cenário + relatório JSON (caminho impresso no fim).
// Código: 0 todos aprovados · 1 algum reprovado · 2 pré-condição não atendida.
// Uso: npm run test:env [-- --keep] [-- --only OP-01,OP-02]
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
const onlyIdx = argv.indexOf('--only')
const only = onlyIdx >= 0 ? new Set(argv[onlyIdx + 1].split(',')) : null

const sh = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts })
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port })
    const done = (v) => { s.destroy(); resolve(v) }
    s.setTimeout(500, () => done(false))
    s.once('connect', () => done(true))
    s.once('error', () => done(false))
  })
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'balcao-envtest-'))
const copy = path.join(work, 'copia')
const reportDir = path.join(work, 'evidencias')
fs.mkdirSync(reportDir)
let cand
try {
  cand = makeCandidate(source, copy)
} catch (err) {
  console.error(`não foi possível preparar a cópia descartável a partir de ${source}: ${err.message}`)
  process.exit(2)
}
const head = cand.head
console.log(`Cópia descartável: ${copy} (HEAD ${cand.baseHead} + ${cand.overlaid} alteração(ões) não commitada(s) da origem)`)
const { computeIdentity } = await import(path.join(copy, 'harness', 'env', 'lib', 'instance.mjs'))
const ident = computeIdentity(fs.realpathSync(copy))
const inst = () => JSON.parse(fs.readFileSync(path.join(copy, '.balcao', 'instance.json'), 'utf8'))
const portsNow = () => Object.values(inst().ports)

const results = []
let seq = 0
function harness(cmd, { env = {}, cwd = copy, args = [] } = {}) {
  const r = spawnSync(process.execPath, [path.join(copy, 'harness', 'env', `${cmd}.mjs`), ...args], {
    cwd, encoding: 'utf8', env: { ...process.env, ...env }, timeout: 600_000,
  })
  const out = `${r.stdout || ''}${r.stderr || ''}`
  const file = path.join(reportDir, `${String(++seq).padStart(3, '0')}-${cmd}.log`)
  fs.writeFileSync(file, `$ ${cmd} ${args.join(' ')} ${JSON.stringify(env)}\n${out}\nexit=${r.status}\n`)
  return { code: r.status, out, log: path.basename(file) }
}
const record = (name) => { try { return JSON.parse(fs.readFileSync(path.join(copy, '.balcao', 'run', `${name}.json`), 'utf8')) } catch { return null } }
const alive = (pid) => { try { process.kill(pid, 0); return true } catch { return false } }
const lockHashes = () => sh('git', ['hash-object', 'api/package-lock.json', 'web/package-lock.json', 'blackbox/package-lock.json'], { cwd: copy }).out.trim()
const porcelain = () => sh('git', ['status', '--porcelain'], { cwd: copy }).out.trim()
const project = ident.composeProject
const psql = (sql) => sh('docker', ['exec', `${project}-db-1`, 'psql', '-U', 'balcao', '-d', ident.dbName, '-tAc', sql]).out.trim()
const volumes = () => sh('docker', ['volume', 'ls', '-q', '--filter', `label=com.docker.compose.project=${project}`]).out.trim()
const containers = () => sh('docker', ['ps', '-aq', '--filter', `label=com.docker.compose.project=${project}`]).out.trim()
async function api(p, opts = {}) {
  const r = await fetch(`http://localhost:${inst().ports.api}${p}`, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } })
  return { status: r.status, body: await r.json().catch(() => null) }
}
async function login(email, password) {
  const r = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  return r.status === 200 ? r.body.token : null
}

async function scenario(id, req, name, fn) {
  if (only && !only.has(id)) return
  const t0 = Date.now()
  let status = 'APROVADO', observed = '', exit = null, log = ''
  try {
    const r = await fn()
    observed = r.observed
    exit = r.exit ?? null
    log = r.log ?? ''
    if (!r.ok) status = 'REPROVADO'
  } catch (err) {
    status = 'REPROVADO'
    observed = `exceção: ${err.message}`
  }
  results.push({ id, req, name, status, exit, observed, log, seconds: +((Date.now() - t0) / 1000).toFixed(1) })
  console.log(`${status === 'APROVADO' ? 'OK  ' : 'FAIL'} ${id} ${name} — exit=${exit} — ${observed}`)
}

const locks0 = lockHashes()
let ticketId = null
let pids = {}

try {
  await scenario('OP-01', 'RF-01 RF-02 RO-07 RO-10', 'Clone limpo (sem node_modules/.env): up', async () => {
    const pre = ['api/node_modules', 'web/node_modules', 'api/.env', '.balcao'].filter((f) => fs.existsSync(path.join(copy, f)))
    const r = harness('up')
    const ok = r.code === 0 && pre.length === 0 && r.out.includes('Status: READY') && r.out.includes(`Anexos ..... ${path.join(fs.realpathSync(copy), '.balcao', 'uploads')}`) && r.out.includes(`Front ...... http://localhost:${inst().ports.web}`)
    return { ok, exit: r.code, log: r.log, observed: `pré-existentes=${pre.length}; READY=${r.out.includes('Status: READY')}` }
  })
  await scenario('OP-02', 'RO-08 RO-11', 'Lockfiles e git status após up', async () => {
    const p = porcelain()
    return { ok: lockHashes() === locks0 && p === '', observed: `lockfiles ${lockHashes() === locks0 ? 'iguais' : 'ALTERADOS'}; porcelain="${p}"` }
  })
  await scenario('OP-03', 'RN-02 RO-06', 'Contas da seed: 3 usuários e login das 3', async () => {
    const users = psql('SELECT count(*) FROM "User"')
    const toks = await Promise.all([login('admin@balcao.dev', 'Admin@123'), login('agente@balcao.dev', 'Agente@123'), login('cliente@balcao.dev', 'Cliente@123')])
    const t = await api('/api/tickets', { method: 'POST', headers: { Authorization: `Bearer ${toks[2]}` }, body: JSON.stringify({ title: 'Chamado de persistência P5', description: 'boleto em dobro' }) })
    ticketId = t.body?.id
    return { ok: users === '3' && toks.every(Boolean) && t.status === 201, observed: `usuários=${users}; logins=${toks.filter(Boolean).length}/3; chamado=${t.status}` }
  })
  await scenario('OP-04', 'RF-03 RO-06 RO-09', 'Re-subida sem derrubar: sem duplicar processos/seed', async () => {
    pids = Object.fromEntries(['api', 'worker', 'web'].map((s) => [s, record(s)?.pid]))
    const r = harness('up')
    const same = ['api', 'worker', 'web'].every((s) => record(s)?.pid === pids[s])
    const users = psql('SELECT count(*) FROM "User"')
    return { ok: r.code === 0 && same && users === '3' && r.out.includes('(0 registro(s) criado(s))'), exit: r.code, log: r.log, observed: `PIDs mantidos=${same}; usuários=${users}` }
  })
  await scenario('OP-05', 'RF-02', 'status com ambiente pronto', async () => {
    const r = harness('status', { args: ['--json'] })
    const j = JSON.parse(r.out)
    return { ok: r.code === 0 && j.overall === 'READY', exit: r.code, log: r.log, observed: `overall=${j.overall}` }
  })
  await scenario('OP-06', 'RF-01 (subpasta)', 'status executado a partir de api/', async () => {
    const r = harness('status', { cwd: path.join(copy, 'api') })
    return { ok: r.code === 0, exit: r.code, log: r.log, observed: r.out.trim().split('\n').pop() }
  })
  await scenario('OP-07', 'RF-03 R-21', 'Worker morto (SIGKILL): status DEGRADED; up reinicia só o worker', async () => {
    const w = record('worker').pid
    process.kill(-w, 'SIGKILL')
    await sleep(500)
    const s = harness('status')
    const r = harness('up')
    const apiSame = record('api')?.pid === pids.api && record('web')?.pid === pids.web
    const newWorker = record('worker')?.pid !== w && alive(record('worker')?.pid)
    return { ok: s.code === 1 && s.out.includes('DEGRADED') && r.code === 0 && apiSame && newWorker, exit: `${s.code}/${r.code}`, log: `${s.log},${r.log}`, observed: `status=${s.code}; api/web mantidos=${apiSame}; worker novo=${newWorker}` }
  })
  await scenario('OP-08', 'REP-08', 'api/.env: chave do usuário preservada, chave gerenciada corrigida, serviços reiniciados', async () => {
    const f = path.join(copy, 'api', '.env')
    const before = fs.readFileSync(f, 'utf8')
    fs.writeFileSync(f, before.replace(/^TRIAGE_INTERVAL_MS=.*$/m, 'TRIAGE_INTERVAL_MS=1500').replace(/^DATABASE_URL=.*$/m, 'DATABASE_URL=postgresql://outro:x@10.0.0.1:5432/prod'))
    const apiPid = record('api').pid
    const r = harness('up')
    const after = fs.readFileSync(f, 'utf8')
    const ok = r.code === 0 && after.includes('TRIAGE_INTERVAL_MS=1500') && after.includes(`DATABASE_URL=postgresql://balcao:balcao@127.0.0.1:${inst().ports.db}/${ident.dbName}\n`) && record('api').pid !== apiPid && !r.out.includes('outro:x')
    fs.writeFileSync(f, after.replace('TRIAGE_INTERVAL_MS=1500', 'TRIAGE_INTERVAL_MS=2000'))
    const r2 = harness('up')
    return { ok: ok && r2.code === 0, exit: `${r.code}/${r2.code}`, log: `${r.log},${r2.log}`, observed: `intervalo preservado; DATABASE_URL corrigida; senha mascarada=${!r.out.includes('outro:x')}; API reiniciada` }
  })
  await scenario('OP-09', 'Segurança (banco correto)', 'DATABASE_URL exportada no shell é ignorada', async () => {
    const r = harness('up', { env: { DATABASE_URL: 'postgresql://x:y@127.0.0.1:1/nao_existe' } })
    return { ok: r.code === 0, exit: r.code, log: r.log, observed: r.out.trim().split('\n').filter((l) => l.startsWith('Status')).join(' ') }
  })
  await scenario('OP-10', 'REP-05 R-35', 'Carimbo divergente: para processos, reinstala, sobe', async () => {
    const stamp = path.join(copy, '.balcao', 'install', 'api.json')
    const j = JSON.parse(fs.readFileSync(stamp, 'utf8'))
    fs.writeFileSync(stamp, JSON.stringify({ ...j, lockfile: 'simulado' }))
    const r = harness('up')
    const ok = r.code === 0 && r.out.includes('api: instalar — lockfile mudou') && r.out.includes('parado antes da reinstalação') && lockHashes() === locks0
    return { ok, exit: r.code, log: r.log, observed: `reinstalou=${r.out.includes('npm ci')}; lockfiles preservados=${lockHashes() === locks0}` }
  })
  await scenario('OP-11', 'RF-04 RF-06', 'Derrubada: processos e container encerrados, volume mantido', async () => {
    const before = ['api', 'worker', 'web'].map((s) => record(s)?.pid)
    const used = portsNow()
    const r = harness('down')
    await sleep(300)
    const anyAlive = before.some((p) => p && alive(p))
    const ports = await Promise.all(used.map(portOpen))
    const ok = r.code === 0 && !anyAlive && containers() === '' && volumes() !== '' && !ports.some(Boolean)
    return { ok, exit: r.code, log: r.log, observed: `vivos=${anyAlive}; containers="${containers()}"; volume=${volumes()}; portas abertas=${ports.filter(Boolean).length}` }
  })
  await scenario('OP-12', 'RF-04', 'Derrubada repetida', async () => {
    const r = harness('down')
    return { ok: r.code === 0 && r.out.includes('não estava em execução'), exit: r.code, log: r.log, observed: r.out.trim().split('\n').pop() }
  })
  await scenario('OP-13', 'RF-03 (status)', 'status com ambiente parado', async () => {
    const r = harness('status')
    return { ok: r.code === 3 && r.out.includes('STOPPED'), exit: r.code, log: r.log, observed: r.out.trim().split('\n').pop() }
  })
  await scenario('OP-14', 'REP-11', 'Node < 22.12 (simulado): falha antecipada', async () => {
    const r = harness('up', { env: { BALCAO_PRECHECK_FAKE_NODE_VERSION: 'v20.11.0' } })
    return { ok: r.code === 2 && r.out.includes('Node.js: FAIL') && containers() === '', exit: r.code, log: r.log, observed: `container criado=${containers() !== ''}` }
  })
  await scenario('OP-15', 'REP-12', 'Docker daemon inacessível: falha antecipada', async () => {
    const r = harness('up', { env: { DOCKER_HOST: 'unix:///nao-existe/docker.sock' } })
    return { ok: r.code === 2 && r.out.includes('Docker daemon: FAIL'), exit: r.code, log: r.log, observed: r.out.split('\n').find((l) => l.startsWith('ERRO')) }
  })
  await scenario('OP-16', 'REP-12', 'Docker ausente do PATH: falha antecipada', async () => {
    const bin = path.join(work, 'bin-sem-docker')
    fs.mkdirSync(bin, { recursive: true })
    for (const tool of ['node', 'npm', 'git', 'ps']) {
      const where = sh('sh', ['-c', `command -v ${tool}`]).out.trim()
      if (where && !fs.existsSync(path.join(bin, tool))) fs.symlinkSync(where, path.join(bin, tool))
    }
    const r = harness('up', { env: { PATH: bin } })
    return { ok: r.code === 2 && r.out.includes('Docker: FAIL'), exit: r.code, log: r.log, observed: r.out.split('\n').find((l) => l.startsWith('ERRO')) }
  })
  await scenario('OP-17', 'Config inválida', 'AI_MODE inválido em api/.env: código 2, arquivo intacto', async () => {
    const f = path.join(copy, 'api', '.env')
    const before = fs.readFileSync(f, 'utf8')
    fs.writeFileSync(f, before.replace(/^AI_MODE=.*$/m, 'AI_MODE=xyz'))
    const mid = fs.readFileSync(f, 'utf8')
    const r = harness('up')
    const intact = fs.readFileSync(f, 'utf8') === mid
    fs.writeFileSync(f, before)
    return { ok: r.code === 2 && intact && containers() === '', exit: r.code, log: r.log, observed: `arquivo intacto=${intact}; container criado=${containers() !== ''}` }
  })
  await scenario('OP-18', 'Config inválida', 'BALCAO_API_PORT inválida: código 2', async () => {
    const r = harness('up', { env: { BALCAO_API_PORT: 'abc' } })
    return { ok: r.code === 2, exit: r.code, log: r.log, observed: r.out.split('\n').find((l) => l.startsWith('ERRO')) }
  })
  await scenario('OP-19', 'Segurança (porta)', 'Porta explícita (BALCAO_API_PORT) ocupada por processo externo: falha, externo intacto', async () => {
    const srv = net.createServer().listen(0, '127.0.0.1')
    await new Promise((r) => srv.once('listening', r))
    const busy = srv.address().port
    const r = harness('up', { env: { BALCAO_API_PORT: String(busy) } })
    const stillListening = srv.listening
    srv.close()
    const apiRec = record('api')
    return { ok: r.code === 1 && r.out.includes(`porta ${busy} (definida em BALCAO_API_PORT) ocupada`) && stillListening && !apiRec, exit: r.code, log: r.log, observed: `porta ${busy}; externo intacto=${stillListening}; API registrada=${!!apiRec}` }
  })
  await scenario('OP-20', 'Readiness/timeout', 'Timeout de readiness da API: código 1, rollback, estado FAILED', async () => {
    const r = harness('up', { env: { BALCAO_TIMEOUT_API_MS: '1' } })
    const s = harness('status')
    const st = JSON.parse(fs.readFileSync(path.join(copy, '.balcao', 'state.json'), 'utf8'))
    return { ok: r.code === 1 && r.out.includes('ROLLBACK') && !record('api') && s.code === 1 && st.status === 'failed', exit: `${r.code}/${s.code}`, log: `${r.log},${s.log}`, observed: `estado=${st.status}; status=${s.code}` }
  })
  await scenario('OP-21', 'Recuperação', 'Subida após falha parcial (banco no ar, apps parados)', async () => {
    const r = harness('up')
    return { ok: r.code === 0 && r.out.includes('Status: READY'), exit: r.code, log: r.log, observed: r.out.trim().split('\n').filter((l) => l.startsWith('Status')).join(' ') }
  })
  await scenario('OP-22', 'RF-06 persistência', 'Dados preservados após down/up', async () => {
    const d = harness('down')
    const u = harness('up')
    const found = psql(`SELECT count(*) FROM "Ticket" WHERE id = '${ticketId}'`)
    return { ok: d.code === 0 && u.code === 0 && found === '1', exit: `${d.code}/${u.code}`, log: `${d.log},${u.log}`, observed: `chamado de OP-03 presente=${found === '1'}` }
  })
  await scenario('OP-23', 'R-37 (PID reciclado)', 'Registro aponta para processo alheio: down não o sinaliza', async () => {
    const foreign = spawn('sleep', ['300'], { detached: true, stdio: 'ignore' })
    foreign.unref()
    const rec = record('worker')
    const w = rec.pid
    fs.writeFileSync(path.join(copy, '.balcao', 'run', 'worker.json'), JSON.stringify({ ...rec, pid: foreign.pid }))
    const r = harness('down')
    const foreignAlive = alive(foreign.pid)
    process.kill(foreign.pid, 'SIGTERM')
    // o worker real ficou sem registro: o down o reporta, não o encerra; encerramos aqui.
    try { process.kill(-w, 'SIGTERM') } catch { /* já encerrado */ }
    return { ok: r.code === 0 && foreignAlive && r.out.includes('não pertence a esta cópia'), exit: r.code, log: r.log, observed: `alheio intacto=${foreignAlive}; aviso de processo sem registro=${r.out.includes('sem registro')}` }
  })
  await scenario('OP-24', 'Interrupção', 'Ctrl+C (SIGINT) durante a subida: código 130 e rollback', async () => {
    const child = spawn(process.execPath, [path.join(copy, 'harness', 'env', 'up.mjs')], { cwd: copy, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    const exit = await new Promise((resolve) => {
      child.stdout.on('data', (d) => {
        out += d
        if (out.includes('api: iniciado') && !child.sent) {
          child.sent = true
          child.kill('SIGINT')
        }
      })
      child.stderr.on('data', (d) => { out += d })
      child.on('close', (code) => resolve(code))
    })
    fs.writeFileSync(path.join(reportDir, `${String(++seq).padStart(3, '0')}-up-sigint.log`), `${out}\nexit=${exit}\n`)
    await sleep(300)
    return { ok: exit === 130 && out.includes('ROLLBACK') && !record('api'), exit, observed: `API registrada após interrupção=${!!record('api')}` }
  })
  await scenario('OP-25', 'Falha de seed', 'Seed com erro: código 1, apps não iniciados', async () => {
    const f = path.join(copy, 'api', 'prisma', 'seed.ts')
    const orig = fs.readFileSync(f, 'utf8')
    fs.writeFileSync(f, orig.replace('async function main() {', "async function main() {\n  throw new Error('falha simulada de seed')"))
    const r = harness('up')
    fs.writeFileSync(f, orig)
    return { ok: r.code === 1 && r.out.includes('ERRO [seed]') && !record('api'), exit: r.code, log: r.log, observed: r.out.split('\n').find((l) => l.startsWith('ERRO')) }
  })
  await scenario('OP-26', 'Falha de migration', 'Migration inválida: código 1, apps não iniciados', async () => {
    const dir = path.join(copy, 'api', 'prisma', 'migrations', '29991231000000_falha_simulada')
    fs.mkdirSync(dir)
    fs.writeFileSync(path.join(dir, 'migration.sql'), 'ALTER TABLE "TabelaInexistente" ADD COLUMN x INT;\n')
    const r = harness('up')
    fs.rmSync(dir, { recursive: true })
    return { ok: r.code === 1 && r.out.includes('ERRO [migrations]') && !record('api'), exit: r.code, log: r.log, observed: r.out.split('\n').find((l) => l.startsWith('ERRO')) }
  })
  await scenario('OP-27', 'REP-07', 'down --purge remove o volume; up recria do zero', async () => {
    const d = harness('down', { args: ['--purge'] })
    const volGone = volumes() === ''
    const u = harness('up')
    const users = psql('SELECT count(*) FROM "User"')
    return { ok: d.code === 0 && volGone && u.code === 0 && u.out.includes('(6 registro(s) criado(s))') && users === '3', exit: `${d.code}/${u.code}`, log: `${d.log},${u.log}`, observed: `volume removido=${volGone}; usuários=${users}` }
  })
  await scenario('OP-28', 'Uso incorreto', 'Argumento desconhecido: código 2', async () => {
    const r = harness('down', { args: ['--tudo'] })
    return { ok: r.code === 2, exit: r.code, log: r.log, observed: r.out.split('\n').find((l) => l.startsWith('ERRO')) }
  })
  await scenario('OP-29', 'RO-08 RO-11', 'Fim do ciclo: lockfiles e git status', async () => {
    const p = porcelain()
    return { ok: lockHashes() === locks0 && p === '', observed: `lockfiles ${lockHashes() === locks0 ? 'iguais' : 'ALTERADOS'}; porcelain="${p}"` }
  })
} finally {
  const d = harness('down', { args: ['--purge'] })
  console.log(`Limpeza: down --purge exit=${d.code}; containers="${containers()}" volumes="${volumes()}"`)
  const report = { source, head, copy, startedLocks: locks0, results }
  fs.writeFileSync(path.join(reportDir, 'resultados.json'), JSON.stringify(report, null, 2))
  if (!keep) fs.rmSync(copy, { recursive: true, force: true })
  const failed = results.filter((r) => r.status !== 'APROVADO').length
  console.log(`\n${results.length - failed}/${results.length} cenários aprovados. Evidências: ${reportDir}`)
  process.exitCode = failed ? 1 : 0
}
