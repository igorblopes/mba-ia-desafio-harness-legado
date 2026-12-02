// Postgres via Docker Compose. Toda chamada passa `-p <projeto>` e o arquivo da cópia:
// nunca há `docker compose` sem projeto explícito nem comandos globais (prune etc.).
// Propriedade (Passo 6): um projeto só é tocado se os seus containers tiverem o rótulo
// com.docker.compose.project.working_dir igual à raiz desta cópia (gravado pelo próprio
// Compose) — o nome do projeto sozinho não prova que ele é desta cópia.
import fs from 'node:fs'
import path from 'node:path'
import { paths } from './context.mjs'
import { capture, runToLog } from './exec.mjs'
import { OpError, tail } from './output.mjs'

export function composeEnv(config) {
  return {
    ...process.env,
    // sem porta conhecida (down/status sem instance.json) a interpolação usa o padrão do arquivo;
    // down/ps/exec não publicam portas, então o valor não importa nesses comandos
    BALCAO_DB_PORT: config.ports ? String(config.ports.db) : '5432',
    BALCAO_DB_NAME: config.db.name,
    BALCAO_INSTANCE_ID: config.instanceId,
  }
}

function base(config, project = config.composeProject) {
  return ['compose', '-p', project, '-f', paths.composeFile]
}

const lines = (t) => t.split('\n').map((l) => l.trim()).filter(Boolean)

// Donos dos containers de um projeto: { state: 'none'|'self'|'other', roots: [...] }
export function projectOwner(project) {
  const ids = lines(capture('docker', ['ps', '-aq', '--filter', `label=com.docker.compose.project=${project}`]).stdout)
  if (!ids.length) return { state: 'none', roots: [] }
  const r = capture('docker', ['inspect', '--format', '{{index .Config.Labels "com.docker.compose.project.working_dir"}}', ...ids])
  const roots = [...new Set(lines(r.stdout))]
  return { state: roots.length === 1 && roots[0] === paths.root ? 'self' : 'other', roots }
}

// Projetos Compose criados a partir desta raiz (inclui o do Passo 5 e ids anteriores).
export function ownedProjects() {
  const r = capture('docker', ['ps', '-a', '--filter', `label=com.docker.compose.project.working_dir=${paths.root}`,
    '--format', '{{.Label "com.docker.compose.project"}}'])
  return [...new Set(lines(r.stdout))]
}

// Containers do Balcão cuja pasta de origem não existe mais (cópia movida/apagada). Só leitura.
export function orphanInstances() {
  const r = capture('docker', ['ps', '-a', '--filter', 'label=dev.balcao.instance',
    '--format', '{{.Label "com.docker.compose.project"}}\t{{.Label "com.docker.compose.project.working_dir"}}\t{{.State}}'])
  return lines(r.stdout)
    .map((l) => l.split('\t'))
    .filter(([, dir]) => dir && !fs.existsSync(dir))
    .map(([project, dir, state]) => ({ project, dir, state }))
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
    const last = tail(logFile, 8)
    if (/port is already allocated|address already in use|ports are not available/i.test(last)) {
      const err = new OpError('banco de dados', `porta 127.0.0.1:${config.ports.db} ocupada no momento de publicar o Postgres`, { details: last, log: logFile })
      err.portConflict = 'db'
      throw err
    }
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

export async function dbDown(config, { purge = false, project = config.composeProject } = {}) {
  const logFile = path.join(paths.logs, 'compose.log')
  fs.mkdirSync(paths.logs, { recursive: true })
  const args = [...base(config, project), 'down']
  if (purge) args.push('--volumes')
  return runToLog('docker', args, { cwd: paths.root, env: composeEnv(config), logFile })
}

export function projectResources(config, project = config.composeProject) {
  const label = `label=com.docker.compose.project=${project}`
  const containers = capture('docker', ['ps', '-a', '-q', '--filter', label]).stdout.split('\n').filter(Boolean)
  const networks = capture('docker', ['network', 'ls', '-q', '--filter', label]).stdout.split('\n').filter(Boolean)
  const volumes = capture('docker', ['volume', 'ls', '-q', '--filter', label]).stdout.split('\n').filter(Boolean)
  return { containers, networks, volumes }
}
