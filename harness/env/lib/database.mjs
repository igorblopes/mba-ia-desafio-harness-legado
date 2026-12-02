// Migrations, banco de testes e seed — sempre pelos comandos oficiais do projeto
// (`npm run db:migrate` = prisma migrate deploy; `npm run seed`), sobre o banco da cópia.
import fs from 'node:fs'
import path from 'node:path'
import { databaseUrl, paths } from './context.mjs'
import { psql } from './compose.mjs'
import { runToLog } from './exec.mjs'
import { OpError, out, tail } from './output.mjs'
import { apiEnv } from './processes.mjs'

async function npmApi(script, env, logName, step, fix) {
  const logFile = path.join(paths.logs, `${logName}.log`)
  const r = await runToLog('npm', ['run', script], { cwd: paths.api, env, logFile })
  if (r.code !== 0) {
    throw new OpError(step, `"npm run ${script}" falhou (código ${r.code})`, { details: tail(logFile, 12), log: logFile, fix })
  }
  return logFile
}

export async function generateClient() {
  await npmApi('db:generate', apiEnv(), 'prisma', 'cliente Prisma',
    'Verifique a rede (engines do Prisma) e rode a subida de novo.')
  out.step('DB', 'cliente Prisma gerado')
}

// Confere que a URL usada aponta para o Postgres desta cópia antes de migrar.
function assertTarget(config, url) {
  const expected = `@${config.db.host}:${config.ports.db}/`
  if (!url.includes(expected)) {
    throw new OpError('migrations', 'DATABASE_URL não aponta para o banco desta cópia', {
      expected: `host:porta ${config.db.host}:${config.ports.db}`,
      found: url.replace(/\/\/[^@]*@/, '//***@'),
      fix: 'Não edite as chaves gerenciadas de api/.env; rode a subida para regenerá-las.',
    })
  }
}

export async function migrate(config) {
  const env = apiEnv()
  assertTarget(config, env.DATABASE_URL)
  const log = await npmApi('db:migrate', env, 'migrate', 'migrations',
    'Leia o log; migrations já aplicadas não são reexecutadas. Corrija a causa e rode a subida de novo (nenhum dado foi apagado).')
  const text = fs.readFileSync(log, 'utf8').split('\n=== ').pop()
  const summary = /No pending migrations/.test(text) ? 'nenhuma pendente' : `aplicadas (${(text.match(/(\d+) migrations? found/) || [])[1] || '?'} encontradas)`
  out.step('DB', `migrations (${config.db.name}): ${summary}`)
}

// Banco de testes de integração (BASE-FAIL-001): criado se não existir e migrado.
export async function ensureTestDatabase(config) {
  const name = config.db.testName
  const exists = psql(config, `SELECT 1 FROM pg_database WHERE datname = '${name}'`)
  if (exists.code !== 0) {
    throw new OpError('banco de testes', 'não foi possível consultar o Postgres da cópia', { details: exists.stderr })
  }
  if (exists.stdout !== '1') {
    const created = psql(config, `CREATE DATABASE ${name}`)
    if (created.code !== 0) throw new OpError('banco de testes', `CREATE DATABASE ${name} falhou`, { details: created.stderr })
    out.step('DB', `banco de testes ${name} criado`)
  }
  const env = { ...apiEnv(), DATABASE_URL: databaseUrl(config, name) }
  await npmApi('db:migrate', env, 'migrate-test', 'banco de testes', 'Leia o log e rode a subida de novo.')
  out.step('DB', `migrations (${name}): em dia`)
}

export async function seed() {
  const log = await npmApi('seed', apiEnv(), 'seed', 'seed',
    'Leia o log; a seed é idempotente e pode ser repetida após corrigir a causa. Não use "docker compose down -v".')
  const line = tail(log, 3).split('\n').reverse().find((l) => l.startsWith('seed ok')) || 'seed ok'
  out.step('DB', line)
}
