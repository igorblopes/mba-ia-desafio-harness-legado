// Geração e validação de api/.env (architecture/06 §3).
// Precedência por chave:
//   chaves gerenciadas (DATABASE_URL, DATABASE_URL_TEST, PORT) -> sempre derivadas da configuração da cópia;
//   demais chaves -> valor já existente em api/.env (do usuário) > valor de api/.env.example.
// O arquivo nunca é apagado nem reescrito do zero: linhas e comentários existentes são mantidos.
import fs from 'node:fs'
import { databaseUrl, paths } from './context.mjs'
import { EXIT, OpError, maskUrl, out } from './output.mjs'

const LINE = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/

export function parseEnv(text) {
  const values = {}
  for (const raw of text.split(/\r?\n/)) {
    const m = raw.match(LINE)
    if (!m) continue
    let v = m[2].trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    values[m[1]] = v
  }
  return values
}

// Chaves gerenciadas: valor derivado da configuração da cópia.
// Política por chave (docs/isolation/01-isolation-implementation.md §4):
//   DATABASE_URL, DATABASE_URL_TEST, PORT, CORS_ORIGIN -> sempre derivadas (por instância)
//   UPLOAD_DIR  -> derivada se ausente, igual ao modelo (/tmp/balcao/uploads) ou apontando para
//                  a pasta gerenciada de QUALQUER cópia (".../.balcao/uploads", ex.: .env copiado);
//                  um caminho próprio do usuário é preservado (aviso)
//   JWT_SECRET  -> derivada se ausente, igual ao modelo ("dev-secret") ou no formato gerado
//                  "dev-secret-<id>" de qualquer cópia; um segredo próprio do usuário é preservado
export const EXAMPLE_UPLOAD_DIR = '/tmp/balcao/uploads'
export const EXAMPLE_JWT_SECRET = 'dev-secret'
const MANAGED_UPLOAD = /[\\/]\.balcao[\\/]uploads[\\/]?$/
const MANAGED_JWT = /^dev-secret-[a-z0-9-]+$/

export function managedValues(config, current = {}) {
  const managed = {
    DATABASE_URL: databaseUrl(config),
    DATABASE_URL_TEST: databaseUrl(config, config.db.testName),
    PORT: String(config.ports.api),
    CORS_ORIGIN: `http://localhost:${config.ports.web}`,
  }
  const up = current.UPLOAD_DIR
  if (!up || up === EXAMPLE_UPLOAD_DIR || MANAGED_UPLOAD.test(up)) managed.UPLOAD_DIR = config.uploadDir
  const jwt = current.JWT_SECRET
  if (!jwt || jwt === EXAMPLE_JWT_SECRET || MANAGED_JWT.test(jwt)) managed.JWT_SECRET = `${EXAMPLE_JWT_SECRET}-${config.instanceId}`
  return managed
}

const SENSITIVE = new Set(['OPENAI_API_KEY', 'JWT_SECRET'])

function validate(values) {
  const errors = []
  if (!['fake', 'openai'].includes(values.AI_MODE)) errors.push(`AI_MODE="${values.AI_MODE ?? ''}" (esperado "fake" ou "openai")`)
  if (values.AI_MODE === 'openai' && !values.OPENAI_API_KEY) errors.push('AI_MODE=openai exige OPENAI_API_KEY preenchida')
  if (!values.JWT_SECRET) errors.push('JWT_SECRET vazio')
  if (!/^[1-9][0-9]*$/.test(values.TRIAGE_INTERVAL_MS ?? '')) errors.push(`TRIAGE_INTERVAL_MS="${values.TRIAGE_INTERVAL_MS ?? ''}" (esperado inteiro positivo em ms)`)
  if (!values.UPLOAD_DIR || !values.UPLOAD_DIR.startsWith('/')) errors.push(`UPLOAD_DIR="${values.UPLOAD_DIR ?? ''}" (esperado caminho absoluto)`)
  return errors
}

// Calcula o conteúdo final sem escrever; valida antes de qualquer alteração em disco.
export function planEnv(config) {
  const example = fs.readFileSync(paths.envExample, 'utf8')
  const exists = fs.existsSync(paths.envFile)
  const current = exists ? fs.readFileSync(paths.envFile, 'utf8') : example
  const currentValues = parseEnv(current)
  const exampleValues = parseEnv(example)
  const managed = managedValues(config, currentValues)
  const userKept = ['UPLOAD_DIR', 'JWT_SECRET'].filter((k) => currentValues[k] && !(k in managed))

  const changes = []
  const lines = current.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n')
  const seen = new Set()
  const result = lines.map((raw) => {
    const m = raw.match(LINE)
    if (!m) return raw
    const key = m[1]
    seen.add(key)
    if (key in managed && parseEnv(raw)[key] !== managed[key]) {
      if (exists) changes.push({ key, from: currentValues[key], to: managed[key] })
      return `${key}=${managed[key]}`
    }
    return raw
  })
  for (const [key, value] of Object.entries({ ...exampleValues, ...managed })) {
    if (seen.has(key)) continue
    const v = key in managed ? managed[key] : value
    result.push(`${key}=${v}`)
    if (exists) changes.push({ key, from: undefined, to: v })
  }
  const text = result.join('\n') + '\n'
  const values = parseEnv(text)
  const errors = validate(values)
  if (errors.length) {
    throw new OpError('configuração', 'api/.env contém valores inválidos', {
      code: EXIT.PREREQ,
      details: errors.join('\n'),
      fix: 'Corrija as chaves indicadas em api/.env (modelo em api/.env.example) e rode a subida de novo. Nada foi alterado.',
    })
  }
  return { exists, text, values, changes, userKept, unchanged: exists && text === current }
}

export function applyEnv(plan) {
  for (const k of plan.userKept || []) {
    out.warn(k === 'UPLOAD_DIR'
      ? `UPLOAD_DIR definido por você em api/.env (${plan.values.UPLOAD_DIR}) foi mantido: garanta que nenhuma outra cópia use a mesma pasta.`
      : 'JWT_SECRET definido por você em api/.env foi mantido: cópias com o mesmo segredo aceitam os tokens umas das outras.')
  }
  if (plan.unchanged) {
    out.step('CONFIG', 'api/.env: sem alterações')
    return
  }
  const tmp = `${paths.envFile}.${process.pid}.tmp`
  fs.writeFileSync(tmp, plan.text)
  fs.renameSync(tmp, paths.envFile)
  if (!plan.exists) {
    out.step('CONFIG', 'api/.env criado a partir de api/.env.example + chaves gerenciadas')
    return
  }
  for (const c of plan.changes) {
    const show = (v) => (v === undefined ? '(ausente)' : SENSITIVE.has(c.key) ? '***' : maskUrl(v))
    out.step('CONFIG', `api/.env: ${c.key} ${show(c.from)} -> ${show(c.to)}`)
  }
}
