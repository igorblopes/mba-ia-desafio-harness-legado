// Utilidades dos testes do executor: raízes descartáveis e catálogos CONTROLADOS.
// Nada aqui é usado pelo comando oficial; as regras de teste usam IDs X1, X2, ... e B99,
// nunca G1..G10, para não serem confundidas com as regras do enunciado.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const here = path.dirname(fileURLToPath(import.meta.url))
export const fixtures = path.join(here, 'fixtures')
export const repoRoot = fs.realpathSync(path.resolve(here, '..', '..', '..'))
const cli = path.join(fixtures, 'cli.mjs')

// Raiz de teste com espaço no caminho, a ferramenta fictícia e um pacote local "fake-tool".
export function makeRoot(prefix = 'gates teste ') {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)))
  fs.mkdirSync(path.join(root, 'tools'))
  fs.copyFileSync(path.join(fixtures, 'emit.mjs'), path.join(root, 'tools', 'emit.mjs'))
  fs.mkdirSync(path.join(root, 'docs'))
  for (const id of ['X1', 'X2', 'X3', 'B99']) fs.writeFileSync(path.join(root, 'docs', `${id}.md`), `# ${id} (teste)\n`)
  fs.mkdirSync(path.join(root, 'src', 'sub dir'), { recursive: true })
  fs.writeFileSync(path.join(root, 'src', 'a.ts'), 'export const a = 1\n')
  const pkg = path.join(root, 'node_modules', 'fake-tool')
  fs.mkdirSync(path.join(pkg, 'bin'), { recursive: true })
  fs.writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name: 'fake-tool', version: '1.2.3', bin: { 'fake-tool': 'bin/fake.mjs' } }))
  fs.copyFileSync(path.join(fixtures, 'emit.mjs'), path.join(pkg, 'bin', 'fake.mjs'))
  return root
}

export const rule = (id, extra = {}) => ({ id, title: `Regra de teste ${id}`, spec: `docs/${id}.md`, status: 'implemented', ...extra })
export const unit = (id, rules, args = [], extra = {}) => ({ id, rules, tool: { script: 'tools/emit.mjs' }, args, cwd: '.', parse: 'lines', ...extra })

// Catálogo padrão: duas regras oficiais de teste, cada uma com uma unidade que aprova.
export function baseCatalog() {
  return {
    official: ['X1', 'X2'],
    rules: [rule('X1'), rule('X2')],
    units: [unit('u1', ['X1'], ['--stdout', 'ok u1']), unit('u2', ['X2'], ['--stdout', 'ok u2'])],
  }
}

// Grava o catálogo como módulo ESM. "parse" é dado por nome: lines | report | throws | evil
// (evil devolve um achado cujo acesso lança exceção: simula bug interno fora do adaptador).
export function writeCatalog(root, catalog, name = 'catalogo.mjs') {
  const adapter = pathToFileURL(path.join(fixtures, 'adapter.mjs')).href
  const file = path.join(root, name)
  fs.writeFileSync(
    file,
    `import { parseLines, parseReport } from ${JSON.stringify(adapter)}\n` +
      `const P = { lines: parseLines, report: parseReport, throws: () => { throw new Error('formato inesperado') }, evil: () => ({ findings: [{ get rule() { throw new Error('boom') } }] }) }\n` +
      `export const official = ${JSON.stringify(catalog.official)}\n` +
      `export const rules = ${JSON.stringify(catalog.rules)}\n` +
      `export const units = ${JSON.stringify(catalog.units)}.map((u) => (typeof u.parse === 'string' && P[u.parse] ? { ...u, parse: P[u.parse] } : u))\n`,
  )
  return file
}

export function runFixture(root, catalog, args = [], opts = {}) {
  const file = writeCatalog(root, catalog)
  const r = spawnSync(process.execPath, [cli, root, file, ...args], { encoding: 'utf8', timeout: 60_000, ...opts })
  return { code: r.status, signal: r.signal, out: `${r.stdout}${r.stderr}`, stdout: r.stdout }
}

export function spawnFixture(root, catalog, args = []) {
  const file = writeCatalog(root, catalog)
  return spawn(process.execPath, [cli, root, file, ...args], { stdio: ['ignore', 'pipe', 'pipe'] })
}

export function runOfficial(args = [], opts = {}) {
  const r = spawnSync(process.execPath, [path.join(repoRoot, 'harness', 'gates', 'run.mjs'), ...args], { encoding: 'utf8', timeout: 60_000, ...opts })
  return { code: r.status, out: `${r.stdout}${r.stderr}` }
}

// Seção final "-- Violações (n) --": devolve as linhas da lista.
export function violationsOf(out) {
  const i = out.lastIndexOf('-- Violações (')
  if (i < 0) return null
  return out.slice(i).split('\n').slice(1).filter((l) => l && !l.startsWith('('))
}

// Processo vivo? Um zumbi (já encerrado, aguardando o init do container colhê-lo) conta como morto.
export const alive = (pid) => {
  try {
    process.kill(pid, 0)
  } catch {
    return false
  }
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8')
    return stat.slice(stat.lastIndexOf(')') + 2)[0] !== 'Z'
  } catch {
    return true
  }
}
