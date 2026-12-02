// Postgres via Docker Compose. Toda chamada passa `-p <projeto>` e o arquivo da cópia:
// nunca há `docker compose` sem projeto explícito nem comandos globais (prune etc.).
import path from 'node:path'
import { paths } from './context.mjs'
import { capture, runToLog } from './exec.mjs'
import { OpError, tail } from './output.mjs'

export function composeEnv(config) {
  return {
    ...process.env,
    BALCAO_DB_PORT: String(config.ports.db),
    BALCAO_DB_NAME: config.db.name,
  }
}

function base(config) {
  return ['compose', '-p', config.composeProject, '-f', paths.composeFile]
}

export function composeCapture(config, args) {
  return capture('docker', [...base(config), ...args], { cwd: paths.root, env: composeEnv(config) })
}

// Estado observado do serviço db: { exists, running, health, publishedPort }
export function dbStatus(config) {
  const r = composeCapture(config, ['ps', '--all', '--format', 'json', 'db'])
  if (r.code !== 0 || !r.stdout) return { exists: false, running: false, health: null, error: r.code !== 0 ? r.stderr : null }
  // Compose v2 emite um JSON por linha
  const first = JSON.parse(r.stdout.split('\n')[0])
  const pub = (first.Publishers || []).find((p) => p.TargetPort === 5432 && p.PublishedPort)
  return {
    exists: true,
    running: first.State === 'running',
    health: first.Health || null,
    container: first.Name,
    publishedPort: pub ? pub.PublishedPort : null,
  }
}

export async function dbUp(config) {
  const logFile = path.join(paths.logs, 'compose.log')
  const seconds = Math.ceil(config.timeouts.db / 1000)
  const r = await runToLog('docker', [...base(config), 'up', '-d', '--wait', '--wait-timeout', String(seconds), 'db'], {
    cwd: paths.root,
    env: composeEnv(config),
    logFile,
  })
  if (r.code !== 0) {
    const logs = composeCapture(config, ['logs', '--tail', '15', 'db'])
    throw new OpError('banco de dados', `Postgres não ficou saudável (docker compose up --wait, código ${r.code})`, {
      expected: `container saudável (pg_isready) em até ${seconds} s na porta 127.0.0.1:${config.ports.db}`,
      details: `${tail(logFile, 8)}\n--- docker compose logs db ---\n${logs.stdout || logs.stderr}`,
      log: logFile,
      fix: 'Confira o Docker (espaço em disco, porta publicada) e rode a subida de novo; os dados do volume são preservados.',
    })
  }
}

// psql dentro do container do projeto (sem cliente local).
export function psql(config, sql) {
  return composeCapture(config, ['exec', '-T', 'db', 'psql', '-U', config.db.user, '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-tAc', sql])
}

export async function dbDown(config, { purge = false } = {}) {
  const logFile = path.join(paths.logs, 'compose.log')
  const args = [...base(config), 'down']
  if (purge) args.push('--volumes')
  return runToLog('docker', args, { cwd: paths.root, env: composeEnv(config), logFile })
}

export function projectResources(config) {
  const label = `label=com.docker.compose.project=${config.composeProject}`
  const containers = capture('docker', ['ps', '-a', '-q', '--filter', label]).stdout.split('\n').filter(Boolean)
  const networks = capture('docker', ['network', 'ls', '-q', '--filter', label]).stdout.split('\n').filter(Boolean)
  const volumes = capture('docker', ['volume', 'ls', '-q', '--filter', label]).stdout.split('\n').filter(Boolean)
  return { containers, networks, volumes }
}
