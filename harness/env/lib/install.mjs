// Instalação determinística das dependências (ADR-007).
// - Sempre `npm ci` (nunca `npm install`): instala exatamente o package-lock.json.
// - Carimbo em .balcao/install/<pacote>.json: reinstala quando o lockfile, o manifest,
//   a versão do Node/npm ou a plataforma mudam, ou quando node_modules/.package-lock.json
//   (escrito pelo próprio npm ao final de uma instalação completa) não existe.
//   A simples existência de node_modules não é tratada como instalação válida.
// - O hash do lockfile é conferido antes e depois: se o npm o alterar, a subida falha.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { paths } from './context.mjs'
import { runToLog } from './exec.mjs'
import { OpError, out, tail } from './output.mjs'

// `api/` e `web/` são instalados pela subida. `blackbox/` não (architecture/08 §1).
// A raiz entra automaticamente quando passar a ter lockfile (Passo 7, ferramentas de gate).
export function packagesToInstall() {
  const list = [
    { name: 'api', dir: paths.api },
    { name: 'web', dir: paths.web },
  ]
  if (fs.existsSync(path.join(paths.root, 'package-lock.json'))) list.unshift({ name: 'root', dir: paths.root })
  return list
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
}

function fingerprint(pkg, npmVersion) {
  return {
    lockfile: sha256(path.join(pkg.dir, 'package-lock.json')),
    manifest: sha256(path.join(pkg.dir, 'package.json')),
    node: process.version,
    npm: npmVersion,
    platform: `${process.platform}-${process.arch}`,
  }
}

const stampFile = (pkg) => path.join(paths.install, `${pkg.name}.json`)

export function installState(pkg, npmVersion) {
  const want = fingerprint(pkg, npmVersion)
  if (!fs.existsSync(path.join(pkg.dir, 'node_modules', '.package-lock.json'))) {
    return { valid: false, reason: 'node_modules ausente ou instalação incompleta', want }
  }
  let have = null
  try {
    have = JSON.parse(fs.readFileSync(stampFile(pkg), 'utf8'))
  } catch {
    return { valid: false, reason: 'sem carimbo de instalação do harness (origem desconhecida)', want }
  }
  for (const k of Object.keys(want)) {
    if (have[k] !== want[k]) return { valid: false, reason: `${k} mudou desde a última instalação`, want }
  }
  return { valid: true, want }
}

export async function installPackage(pkg, npmVersion, want) {
  const logFile = path.join(paths.logs, `install-${pkg.name}.log`)
  const lock = path.join(pkg.dir, 'package-lock.json')
  const before = sha256(lock)
  try {
    fs.rmSync(stampFile(pkg), { force: true })
  } catch {
    // sem carimbo anterior
  }
  out.step('DEPS', `${pkg.name}: npm ci (log: ${path.relative(paths.root, logFile)})`)
  const started = Date.now()
  const r = await runToLog('npm', ['ci', '--no-audit', '--no-fund'], { cwd: pkg.dir, env: process.env, logFile })
  if (r.code !== 0) {
    throw new OpError('dependências', `npm ci falhou em ${pkg.name}/ (código ${r.code})`, {
      details: tail(logFile, 12),
      log: logFile,
      fix: 'Verifique a rede (registry npm e download das engines do Prisma) e se package.json e package-lock.json estão sincronizados; o lockfile não foi alterado.',
    })
  }
  const after = sha256(lock)
  if (after !== before) {
    throw new OpError('dependências', `npm ci alterou ${path.relative(paths.root, lock)}`, {
      expected: `lockfile intacto (${before.slice(0, 12)})`,
      found: after.slice(0, 12),
      fix: 'Revise com "git diff" e restaure com "git checkout -- <lockfile>"; use a versão do npm do Node 22.',
    })
  }
  fs.writeFileSync(stampFile(pkg), JSON.stringify({ ...want, installedAt: new Date().toISOString() }, null, 2) + '\n')
  out.step('DEPS', `${pkg.name}: instalado em ${((Date.now() - started) / 1000).toFixed(1)} s; lockfile preservado`)
}
