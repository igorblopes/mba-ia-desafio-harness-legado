// Contexto da cópia: raiz do repositório, caminhos do estado local e configuração
// operacional resolvida (portas, banco, projeto Compose, timeouts).
// Ponto único de configuração: up, down e status leem daqui (sem duplicação entre scripts).
// Extensão prevista para o Passo 6: o ID da instância e a alocação dinâmica de portas
// substituem os valores padrão de resolveConfig() sem mudar os consumidores.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

// harness/env/lib -> raiz do repositório (independe do diretório corrente)
export const root = fs.realpathSync(path.resolve(here, '..', '..', '..'))

export const paths = {
  root,
  api: path.join(root, 'api'),
  web: path.join(root, 'web'),
  composeFile: path.join(root, 'docker-compose.yml'),
  envExample: path.join(root, 'api', '.env.example'),
  envFile: path.join(root, 'api', '.env'),
  state: path.join(root, '.balcao'),
  run: path.join(root, '.balcao', 'run'),
  logs: path.join(root, '.balcao', 'logs'),
  install: path.join(root, '.balcao', 'install'),
  instanceFile: path.join(root, '.balcao', 'instance.json'),
  stateFile: path.join(root, '.balcao', 'state.json'),
}

// Valores padrão do Passo 5: os mesmos da baseline (README original).
export const DEFAULTS = Object.freeze({
  apiPort: 4000,
  webPort: 5173,
  dbPort: 5432,
  dbName: 'balcao',
  dbUser: 'balcao',
  dbPassword: 'balcao', // credencial pública de desenvolvimento (docker-compose.yml)
})

export const TIMEOUT_DEFAULTS = Object.freeze({
  db: 90_000,
  api: 60_000,
  web: 60_000,
  worker: 30_000,
  stop: 10_000,
})

// Mesmo nome que o Docker Compose usaria por padrão (nome da pasta normalizado),
// para preservar o volume <pasta>_pgdata da baseline. Sempre passado com -p.
export function defaultComposeProject(dir = root) {
  const name = path.basename(dir).toLowerCase().replace(/[^a-z0-9_-]/g, '')
  return name.replace(/^[^a-z0-9]+/, '') || 'balcao'
}

function intFromEnv(name, fallback) {
  const raw = process.env[name]
  if (raw === undefined || raw === '') return { value: fallback }
  const n = Number(raw)
  if (!Number.isInteger(n)) return { value: fallback, error: `${name}="${raw}" não é um inteiro` }
  return { value: n }
}

// Precedência: variável BALCAO_* do ambiente > valor padrão.
// Retorna { config, errors } — erros de configuração são tratados pelo chamador (código 2).
export function resolveConfig() {
  const errors = []
  const pick = (name, fallback) => {
    const r = intFromEnv(name, fallback)
    if (r.error) errors.push(r.error)
    return r.value
  }
  const ports = {
    api: pick('BALCAO_API_PORT', DEFAULTS.apiPort),
    web: pick('BALCAO_WEB_PORT', DEFAULTS.webPort),
    db: pick('BALCAO_DB_PORT', DEFAULTS.dbPort),
  }
  for (const [k, v] of Object.entries(ports)) {
    if (!(v >= 1024 && v <= 65535)) errors.push(`porta ${k}=${v} fora do intervalo 1024–65535`)
  }
  if (new Set(Object.values(ports)).size !== 3) errors.push(`portas repetidas: ${JSON.stringify(ports)}`)

  const dbName = process.env.BALCAO_DB_NAME || DEFAULTS.dbName
  if (!/^[a-z_][a-z0-9_]{0,57}$/.test(dbName)) {
    errors.push(`BALCAO_DB_NAME="${dbName}" inválido (use [a-z0-9_], começando por letra ou _, até 58 caracteres)`)
  }
  const composeProject = process.env.BALCAO_COMPOSE_PROJECT || defaultComposeProject()
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(composeProject)) {
    errors.push(`BALCAO_COMPOSE_PROJECT="${composeProject}" inválido (use [a-z0-9_-])`)
  }

  const timeouts = {}
  for (const [k, v] of Object.entries(TIMEOUT_DEFAULTS)) {
    timeouts[k] = pick(`BALCAO_TIMEOUT_${k.toUpperCase()}_MS`, v)
    if (timeouts[k] <= 0) errors.push(`BALCAO_TIMEOUT_${k.toUpperCase()}_MS deve ser positivo`)
  }

  const config = {
    root,
    composeProject,
    ports,
    db: {
      name: dbName,
      testName: `${dbName}_test`,
      user: DEFAULTS.dbUser,
      password: DEFAULTS.dbPassword,
      host: '127.0.0.1',
    },
    timeouts,
  }
  return { config, errors }
}

export function databaseUrl(config, name = config.db.name) {
  const { user, password, host } = config.db
  return `postgresql://${user}:${password}@${host}:${config.ports.db}/${name}`
}

// Configuração registrada pela última subida (fonte para down/status quando existe).
export function readInstance() {
  try {
    return JSON.parse(fs.readFileSync(paths.instanceFile, 'utf8'))
  } catch {
    return null
  }
}

export function writeJsonAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n')
  fs.renameSync(tmp, file)
}

export function ensureStateDirs() {
  for (const d of [paths.state, paths.run, paths.logs, paths.install]) fs.mkdirSync(d, { recursive: true })
}
