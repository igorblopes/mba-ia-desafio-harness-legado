// Identidade da cópia (ADR-002, docs/isolation/02-instance-identity.md).
// Ponto ÚNICO de resolução: up, down, status, testes e (Passo 7) gates chamam resolveIdentity().
//
//   id      = <slug do nome da pasta>-<8 hex de sha256(caminho canônico da raiz)>
//   projeto = balcao-<id>                      (Docker Compose, sempre com -p)
//   banco   = balcao_<slug com _>_<hash>       (≤ 58 caracteres; + "_test" para integração)
//
// O caminho canônico é o realpath da raiz (links simbólicos resolvidos). O nome da pasta
// entra só para leitura humana: duas pastas "copia-a" em lugares diferentes têm hashes
// diferentes. Branch e commit NÃO entram (cópias na mesma revisão precisam de IDs distintos).
// BALCAO_INSTANCE substitui o id (uso avançado); a propriedade continua conferida pela raiz.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { paths, root as defaultRoot } from './context.mjs'

export const INSTANCE_SCHEMA = 2
const ID_RE = /^[a-z0-9][a-z0-9-]{0,39}$/

// Chave de comparação do caminho: no Windows o sistema de arquivos não diferencia
// maiúsculas e aceita "\" e "/"; no Linux/macOS o caminho é usado como está.
export function rootKey(dir, platform = process.platform) {
  return platform === 'win32' ? dir.replace(/\\/g, '/').toLowerCase() : dir
}

export function slugify(name) {
  const s = String(name)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20)
    .replace(/-+$/g, '')
  return s || 'copia'
}

export function hashRoot(dir, platform = process.platform) {
  return crypto.createHash('sha256').update(rootKey(dir, platform)).digest('hex').slice(0, 8)
}

// Cálculo puro (testável sem disco): raiz canônica -> identidade.
export function computeIdentity(dir, { override, platform = process.platform } = {}) {
  const slug = slugify(path.basename(dir))
  const hash = hashRoot(dir, platform)
  const errors = []
  let id = `${slug}-${hash}`
  let source = 'caminho'
  if (override !== undefined && override !== '') {
    if (!ID_RE.test(override)) errors.push(`BALCAO_INSTANCE="${override}" inválido (use [a-z0-9-], até 40 caracteres, começando por letra ou dígito)`)
    else {
      id = override
      source = 'BALCAO_INSTANCE'
    }
  }
  const dbBase = source === 'caminho' ? `${slug}_${hash}` : id
  return {
    id,
    slug,
    hash,
    source,
    root: dir,
    rootKey: rootKey(dir, platform),
    composeProject: `balcao-${id}`,
    dbName: `balcao_${dbBase.replace(/-/g, '_')}`.slice(0, 58),
    errors,
  }
}

export function resolveIdentity(env = process.env) {
  return computeIdentity(defaultRoot, { override: env.BALCAO_INSTANCE })
}

// Estado gravado da instância (.balcao/instance.json) classificado em relação à cópia atual:
//   none     — não existe (cópia nova, worktree, clone)
//   current  — pertence a esta cópia e a esta identidade
//   renamed  — mesma raiz, outra identidade (BALCAO_INSTANCE mudou)
//   legacy   — formato do Passo 5 (sem id), mesma raiz
//   foreign  — gravado por outra raiz: pasta copiada (cp -r) ou movida/renomeada
//   corrupt  — JSON ilegível
export function readInstanceState(identity, file = paths.instanceFile) {
  let raw
  try {
    raw = fs.readFileSync(file, 'utf8')
  } catch {
    return { kind: 'none', data: null }
  }
  let data
  try {
    data = JSON.parse(raw)
  } catch (err) {
    return { kind: 'corrupt', data: null, detail: err.message }
  }
  if (!data || typeof data !== 'object') return { kind: 'corrupt', data: null, detail: 'conteúdo não é um objeto' }
  const recordedKey = data.rootKey || (data.root ? rootKey(data.root) : null)
  if (recordedKey !== identity.rootKey) {
    const otherRootStillThere = data.root && data.root !== identity.root && fs.existsSync(path.join(data.root, '.balcao', 'instance.json'))
    return { kind: 'foreign', data, detail: otherRootStillThere ? 'copiada' : 'movida' }
  }
  if (data.schema !== INSTANCE_SCHEMA || !data.id) return { kind: 'legacy', data }
  if (data.id !== identity.id) return { kind: 'renamed', data }
  return { kind: 'current', data }
}

// Para down/status: usa o registro só se pertencer a esta cópia; senão, a identidade calculada.
export function trustedInstance(identity) {
  const st = readInstanceState(identity)
  return st.kind === 'current' ? st.data : null
}
