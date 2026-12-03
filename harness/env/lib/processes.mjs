// Gestão dos processos da cópia (ADR-005): API, worker e front.
// - Cada serviço é iniciado com spawn(detached) — grupo de processos próprio — e a
//   saída vai para .balcao/logs/<svc>.log. O terminal da subida é devolvido.
// - .balcao/run/<svc>.json registra PID e linha de comando esperada. O registro NÃO é
//   prova de propriedade: antes de sinalizar, o PID precisa estar vivo, ser líder do
//   próprio grupo e ter a linha de comando registrada (que contém o caminho desta cópia).
// - Nunca se encerra processo por porta.
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { paths } from './context.mjs'
import { capture } from './exec.mjs'
import { parseEnv } from './envfile.mjs'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function binOf(pkgDir, pkgName, binName) {
  const manifest = JSON.parse(fs.readFileSync(path.join(pkgDir, 'node_modules', pkgName, 'package.json'), 'utf8'))
  const rel = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin[binName]
  return path.join(pkgDir, 'node_modules', pkgName, rel)
}

// Variáveis de api/.env aplicadas explicitamente ao processo filho: o .env da cópia
// prevalece sobre variáveis homônimas do shell (ex.: DATABASE_URL exportada), para que
// API, worker, migrations e seed nunca apontem para outro banco por acidente.
export function envHash() {
  try {
    return crypto.createHash('sha256').update(fs.readFileSync(paths.envFile)).digest('hex').slice(0, 16)
  } catch {
    return null
  }
}

export function apiEnv() {
  return { ...process.env, ...parseEnv(fs.readFileSync(paths.envFile, 'utf8')) }
}

// Ordem de inicialização: api -> worker -> web. Encerramento na ordem inversa.
export const SERVICES = ['api', 'worker', 'web']

export function serviceSpec(name, config) {
  switch (name) {
    case 'api':
      return {
        name,
        cwd: paths.api,
        args: [binOf(paths.api, 'tsx', 'tsx'), '--env-file=.env', 'src/main.ts'],
        env: () => apiEnv(),
        usesEnv: true,
        port: config.ports.api,
      }
    case 'worker':
      return {
        name,
        cwd: paths.api,
        args: [binOf(paths.api, 'tsx', 'tsx'), '--env-file=.env', 'src/jobs/triage-worker.ts'],
        env: () => apiEnv(),
        usesEnv: true,
        port: null,
      }
    case 'web':
      return {
        name,
        cwd: paths.web,
        args: [binOf(paths.web, 'vite', 'vite'), '--port', String(config.ports.web), '--strictPort'],
        env: () => ({ ...process.env, VITE_API_URL: `http://localhost:${config.ports.api}` }),
        port: config.ports.web,
      }
    default:
      throw new Error(`serviço desconhecido: ${name}`)
  }
}

export const pidFile = (name) => path.join(paths.run, `${name}.json`)
export const logFile = (name) => path.join(paths.logs, `${name}.log`)

export function readRecord(name) {
  try {
    return JSON.parse(fs.readFileSync(pidFile(name), 'utf8'))
  } catch {
    return null
  }
}

export function removeRecord(name) {
  fs.rmSync(pidFile(name), { force: true })
}

function isAlive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return err.code === 'EPERM'
  }
}

// Estado observado de um registro: 'owned' | 'dead' | 'foreign' | 'none'
export function ownership(record) {
  if (!record || !Number.isInteger(record.pid)) return 'none'
  if (!isAlive(record.pid)) return 'dead'
  const r = capture('ps', ['-o', 'pgid=,args=', '-p', String(record.pid)])
  if (r.code !== 0 || !r.stdout) return 'dead'
  const m = r.stdout.match(/^\s*(\d+)\s+(.*)$/)
  if (!m) return 'foreign'
  const [, pgid, args] = m
  const expected = record.args.join(' ')
  // o binário registrado (tsx/vite) precisa estar DENTRO desta raiz: "<raiz>/" e não só
  // "<raiz>" — senão /x/copia aceitaria processos de /x/copia-2 (prefixo comum)
  const insideRoot = Array.isArray(record.args) && typeof record.args[1] === 'string' && record.args[1].startsWith(paths.root + path.sep)
  if (Number(pgid) === record.pid && insideRoot && args.includes(expected)) return 'owned'
  return 'foreign'
}

// Processos desta cópia sem registro (ex.: .balcao/ apagado com serviços no ar).
// Só são reportados; nunca sinalizados automaticamente.
export function unmanagedProcesses() {
  const r = capture('ps', ['-eo', 'pid=,pgid=,args='])
  if (r.code !== 0) return []
  // processos dos grupos registrados (inclui filhos do tsx/vite) não são "sem registro"
  const known = new Set(SERVICES.map((s) => readRecord(s)).filter((rec) => ownership(rec) === 'owned').map((rec) => rec.pid))
  const markers = [
    `${paths.api}${path.sep}node_modules${path.sep}tsx`,
    `${paths.web}${path.sep}node_modules${path.sep}vite`,
  ]
  return r.stdout
    .split('\n')
    .map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/))
    .filter(Boolean)
    .map(([, pid, pgid, args]) => ({ pid: Number(pid), pgid: Number(pgid), args }))
    .filter((p) => p.pid !== process.pid && !known.has(p.pgid) && markers.some((mk) => p.args.includes(mk)))
    .map(({ pid, args }) => ({ pid, args }))
}

export function startService(spec) {
  fs.mkdirSync(paths.logs, { recursive: true })
  const log = logFile(spec.name)
  fs.appendFileSync(log, `\n=== ${new Date().toISOString()} início de ${spec.name} ===\n`)
  const offset = fs.statSync(log).size
  const fd = fs.openSync(log, 'a')
  const child = spawn(process.execPath, spec.args, {
    cwd: spec.cwd,
    env: spec.env(),
    detached: true,
    stdio: ['ignore', fd, fd],
  })
  fs.closeSync(fd)
  child.unref()
  const record = {
    service: spec.name,
    pid: child.pid,
    args: [process.execPath, ...spec.args],
    cwd: spec.cwd,
    port: spec.port,
    envHash: spec.usesEnv ? envHash() : null,
    log,
    startedAt: new Date().toISOString(),
  }
  fs.mkdirSync(paths.run, { recursive: true })
  fs.writeFileSync(pidFile(spec.name), JSON.stringify(record, null, 2) + '\n')
  return { record, offset }
}

// Encerra o grupo do processo registrado: SIGTERM, espera, SIGKILL.
// Retorna 'stopped' | 'killed' | 'not-running' | 'not-owned' | 'failed'.
export async function stopService(name, timeoutMs) {
  const record = readRecord(name)
  const own = ownership(record)
  if (own === 'none' || own === 'dead') {
    removeRecord(name)
    return { result: 'not-running', record }
  }
  if (own === 'foreign') {
    removeRecord(name)
    return { result: 'not-owned', record }
  }
  const group = -record.pid
  try {
    process.kill(group, 'SIGTERM')
  } catch {
    // grupo já encerrado
  }
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (!groupAlive(record.pid)) {
      removeRecord(name)
      return { result: 'stopped', record }
    }
    await sleep(200)
  }
  try {
    process.kill(group, 'SIGKILL')
  } catch {
    // grupo já encerrado
  }
  await sleep(300)
  if (groupAlive(record.pid)) return { result: 'failed', record }
  removeRecord(name)
  return { result: 'killed', record }
}

function groupAlive(pgid) {
  try {
    process.kill(-pgid, 0)
    return true
  } catch (err) {
    return err.code === 'EPERM'
  }
}

// Teste de porta: lib/ports.mjs (reexportado para os consumidores do Passo 5).
export { portInUse } from './ports.mjs'

// Quem está ESCUTANDO a porta? (Passo 16, DEF-ISO-01). Uma sondagem HTTP bem-sucedida não prova
// que respondeu o processo desta cópia: outro programa pode ter tomado a porta entre a verificação
// e o uso (o nosso morre com EADDRINUSE logo depois) e responder no lugar dele.
//   'own'     — todo socket em LISTEN na porta pertence ao grupo de processos `pgid`
//   'other'   — algum socket em LISTEN na porta é de outro processo (ou de outro usuário)
//   'none'    — ninguém escuta a porta
//   'unknown' — o sistema não permite verificar (sem /proc e sem lsof)
// Linux: /proc/net/tcp{,6} (inode do socket) + /proc/<pid>/fd dos processos do grupo.
// macOS: lsof. Só leitura; nenhum processo é sinalizado.
function listenInodes(port) {
  const hex = port.toString(16).toUpperCase().padStart(4, '0')
  const inodes = new Set()
  let readable = false
  for (const f of ['/proc/net/tcp', '/proc/net/tcp6']) {
    let text
    try {
      text = fs.readFileSync(f, 'utf8')
      readable = true
    } catch {
      continue
    }
    for (const line of text.split('\n').slice(1)) {
      const c = line.trim().split(/\s+/)
      if (c.length < 10 || c[3] !== '0A' || c[1].split(':').pop() !== hex) continue
      inodes.add(c[9])
    }
  }
  return readable ? inodes : null
}

function groupPids(pgid) {
  const pids = []
  for (const d of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(d)) continue
    try {
      const stat = fs.readFileSync(`/proc/${d}/stat`, 'utf8')
      const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
      if (Number(fields[2]) === pgid) pids.push(Number(d))
    } catch {
      // processo encerrou durante a leitura
    }
  }
  return pids
}

export function portListener(port, pgid) {
  const inodes = listenInodes(port)
  if (inodes) {
    if (!inodes.size) return 'none'
    const ours = new Set()
    for (const pid of groupPids(pgid)) {
      let fds = []
      try {
        fds = fs.readdirSync(`/proc/${pid}/fd`)
      } catch {
        continue
      }
      for (const fd of fds) {
        try {
          const m = fs.readlinkSync(`/proc/${pid}/fd/${fd}`).match(/^socket:\[(\d+)\]$/)
          if (m && inodes.has(m[1])) ours.add(m[1])
        } catch {
          // descritor fechado durante a leitura
        }
      }
    }
    return ours.size === inodes.size ? 'own' : 'other'
  }
  const r = capture('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t'])
  if (r.code !== 0 && r.code !== 1) return 'unknown'
  const pids = r.stdout.split('\n').map(Number).filter(Boolean)
  if (!pids.length) return 'none'
  const groups = pids.map((p) => Number(capture('ps', ['-o', 'pgid=', '-p', String(p)]).stdout.trim()))
  return groups.every((g) => g === pgid) ? 'own' : 'other'
}

export async function httpOk(url, check) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2000) })
    if (res.status !== 200) return { ok: false, detail: `HTTP ${res.status}` }
    if (check) {
      const body = await res.json().catch(() => null)
      if (!check(body)) return { ok: false, detail: `resposta inesperada: ${JSON.stringify(body)}` }
    }
    return { ok: true }
  } catch (err) {
    return { ok: false, detail: err.cause?.code || err.name || String(err) }
  }
}

export const probes = {
  api: (config) => httpOk(`http://127.0.0.1:${config.ports.api}/api/health`, (b) => b && b.status === 'ok' && b.db === 'ok'),
  web: (config) => httpOk(`http://localhost:${config.ports.web}/`),
}

function readFrom(file, offset) {
  try {
    const buf = fs.readFileSync(file)
    return buf.subarray(offset).toString('utf8')
  } catch {
    return ''
  }
}

// Readiness com limite de tempo, abortando cedo se o processo morrer.
// Nenhum "sleep" fixo é usado como garantia: o critério é a sondagem.
export async function waitReady(name, config, { record, offset }, timeoutMs, triageIntervalMs) {
  const deadline = Date.now() + timeoutMs
  let last = 'sem resposta'
  if (name === 'worker') {
    // Critério do worker (sem endpoint): linha de início no log + processo vivo por
    // dois intervalos de triagem (≥ 1 ciclo de consulta ao banco) sem "erro no worker".
    let bannerAt = null
    while (Date.now() < deadline) {
      if (ownership(record) !== 'owned') return { ok: false, detail: 'processo encerrou durante a inicialização' }
      const text = readFrom(record.log, offset)
      if (text.includes('erro no worker')) return { ok: false, detail: 'worker registrou "erro no worker" (banco inacessível?)' }
      if (!bannerAt && text.includes('worker de triagem rodando')) bannerAt = Date.now()
      if (bannerAt && Date.now() - bannerAt >= 2 * triageIntervalMs + 500) return { ok: true }
      last = bannerAt ? 'aguardando primeiro ciclo' : 'aguardando linha "worker de triagem rodando"'
      await sleep(250)
    }
    return { ok: false, detail: `timeout de ${timeoutMs} ms (${last})` }
  }
  while (Date.now() < deadline) {
    if (ownership(record) !== 'owned') {
      // corrida de portas: outra aplicação ocupou a porta entre a alocação e o uso
      const text = readFrom(record.log, offset)
      if (/EADDRINUSE|already in use/i.test(text)) return { ok: false, portConflict: true, detail: `porta ${record.port} ocupada no momento do uso (EADDRINUSE)` }
      return { ok: false, detail: 'processo encerrou durante a inicialização' }
    }
    const r = await probes[name](config)
    if (r.ok) {
      // a resposta só vale se a porta for escutada pelo processo desta cópia (DEF-ISO-01)
      const who = portListener(record.port, record.pid)
      if (who === 'own' || who === 'unknown') return { ok: true, listener: who }
      if (who === 'other') return { ok: false, portConflict: true, detail: `porta ${record.port} respondida por outro processo (tomada entre a alocação e o uso)` }
      last = 'resposta sem socket do serviço em escuta'
    } else last = r.detail
    await sleep(500)
  }
  return { ok: false, detail: `timeout de ${timeoutMs} ms (última sondagem: ${last})` }
}
