// Contexto da cópia: raiz do repositório, caminhos do estado local e configuração
// operacional resolvida (portas, banco, projeto Compose, timeouts).
// Ponto único de configuração: up, down e status leem daqui (sem duplicação entre scripts).
// Passo 6: a identidade da cópia vem de lib/instance.mjs e as portas de lib/ports.mjs.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveIdentity, trustedInstance } from './instance.mjs'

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
  uploads: path.join(root, '.balcao', 'uploads'),
}

// Credenciais públicas de desenvolvimento (docker-compose.yml), compartilhadas intencionalmente.
// As portas 4000/5173/5432 deixaram de ser padrão do harness no Passo 6 (ver lib/ports.mjs);
// continuam sendo o padrão de quem sobe o projeto manualmente, sem o harness.
export const DEFAULTS = Object.freeze({
  dbUser: 'balcao',
  dbPassword: 'balcao',
})

export const TIMEOUT_DEFAULTS = Object.freeze({
  db: 90_000,
  api: 60_000,
  web: 60_000,
  worker: 30_000,
  stop: 10_000,
})

function intFromEnv(name, fallback) {
  const raw = process.env[name]
  if (raw === undefined || raw === '') return { value: fallback }
  const n = Number(raw)
  if (!Number.isInteger(n)) return { value: fallback, error: `${name}="${raw}" não é um inteiro` }
  return { value: n }
}

// Configuração da cópia, a partir da identidade (lib/instance.mjs) e das variáveis BALCAO_*.
// As portas NÃO são decididas aqui: a subida as aloca (lib/ports.mjs) e grava em
// instance.json; down/status leem as gravadas (config.ports = null se não houver).
// Retorna { config, identity, explicitPorts, errors } — erros viram código 2 no chamador.
export function resolveConfig() {
  const identity = resolveIdentity()
  const errors = [...identity.errors]
  const pick = (name, fallback) => {
    const r = intFromEnv(name, fallback)
    if (r.error) errors.push(r.error)
    return r.value
  }
  const explicitPorts = {}
  for (const [svc, name] of [['api', 'BALCAO_API_PORT'], ['web', 'BALCAO_WEB_PORT'], ['db', 'BALCAO_DB_PORT']]) {
    const v = pick(name, undefined)
    if (v === undefined) continue
    if (!(v >= 1024 && v <= 65535)) errors.push(`${name}=${v} fora do intervalo 1024–65535`)
    explicitPorts[svc] = v
  }
  const ex = Object.values(explicitPorts)
  if (new Set(ex).size !== ex.length) errors.push(`portas explícitas repetidas: ${JSON.stringify(explicitPorts)}`)

  const dbName = process.env.BALCAO_DB_NAME || identity.dbName
  if (!/^[a-z_][a-z0-9_]{0,57}$/.test(dbName)) {
    errors.push(`BALCAO_DB_NAME="${dbName}" inválido (use [a-z0-9_], começando por letra ou _, até 58 caracteres)`)
  }
  const composeProject = process.env.BALCAO_COMPOSE_PROJECT || identity.composeProject
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(composeProject)) {
    errors.push(`BALCAO_COMPOSE_PROJECT="${composeProject}" inválido (use [a-z0-9_-])`)
  }

  const timeouts = {}
  for (const [k, v] of Object.entries(TIMEOUT_DEFAULTS)) {
    timeouts[k] = pick(`BALCAO_TIMEOUT_${k.toUpperCase()}_MS`, v)
    if (timeouts[k] <= 0) errors.push(`BALCAO_TIMEOUT_${k.toUpperCase()}_MS deve ser positivo`)
  }

  const recorded = trustedInstance(identity)
  const config = {
    root,
    instanceId: identity.id,
    composeProject,
    ports: recorded && recorded.composeProject === composeProject ? { ...recorded.ports } : null,
    db: {
      name: dbName,
      testName: `${dbName}_test`,
      user: DEFAULTS.dbUser,
      password: DEFAULTS.dbPassword,
      host: '127.0.0.1',
    },
    uploadDir: paths.uploads,
    timeouts,
  }
  return { config, identity, explicitPorts, errors }
}

export function databaseUrl(config, name = config.db.name) {
  const { user, password, host } = config.db
  return `postgresql://${user}:${password}@${host}:${config.ports.db}/${name}`
}

export function writeJsonAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n')
  fs.renameSync(tmp, file)
}

export function ensureStateDirs() {
  for (const d of [paths.state, paths.run, paths.logs, paths.install, paths.uploads]) fs.mkdirSync(d, { recursive: true })
}
