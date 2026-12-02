#!/usr/bin/env node
// Conferência estrutural das instruções dos agentes (Passo 12; docs/context/governanca.md §8).
// NÃO é um gate: não entra em `npm run gates`, não roda no hook e não olha o código.
// Confere, nos arquivos de instrução (padrão: AGENTS.md, CLAUDE.md e docs/context/*.md):
//   - AGENTS.md existe e tem no máximo 60 linhas (brief, RG-01);
//   - CLAUDE.md aponta para o AGENTS.md (RG-05);
//   - todo link Markdown relativo aponta para um arquivo que existe e, com #âncora, para um título
//     que existe no destino;
//   - todo caminho citado entre crases existe no repositório (relativo à raiz ou à pasta do
//     componente: api/src, web/src, api, web), salvo caminhos gerados em tempo de execução;
//   - todo `npm run <script>` e `npm test` citado existe em algum package.json do repositório;
//   - todo `node <arquivo>` e `bash <arquivo>` citado aponta para um arquivo que existe.
// Linha que cita de propósito algo inexistente (ex.: o que o CLAUDE.md antigo mandava) termina
// com <!-- check-docs: ignorar --> e não é conferida.
// Uso: node harness/validation/check-docs.mjs [arquivos .md ...]   (na raiz da cópia)
// Saída: uma linha por problema; código 0 sem problemas, 1 com problemas, 2 uso incorreto.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const rel = (p) => path.relative(root, p).split(path.sep).join('/')

const defaults = () => [
  'AGENTS.md',
  'CLAUDE.md',
  ...fs.readdirSync(path.join(root, 'docs/context')).filter((f) => f.endsWith('.md')).map((f) => `docs/context/${f}`),
]
const files = process.argv.length > 2 ? process.argv.slice(2) : defaults()

// Caminhos que só existem depois de `npm run up` ou fora do repositório: citados de propósito.
const GENERATED = [/^api\/\.env$/, /^\.balcao(\/|$)/, /^\/tmp\//, /(^|\/)node_modules(\/|$)/, /(^|\/)dist(\/|$)/]
// Pastas onde caminhos curtos são citados no contexto de um componente (ex.: `http/routes/stats.ts`).
const BASES = ['', 'api/src', 'web/src', 'api', 'web', 'harness']
const PATHY = /^(\.{0,2}\/)?[\w.@-]+(\/[\w.@-]*)*$/
const FILE_EXT = /\.(md|mjs|cjs|js|ts|tsx|mts|json|yml|yaml|sh|css|html|prisma|toml|sql)$/

const scripts = new Set()
for (const dir of ['.', 'api', 'web', 'blackbox']) {
  const pkg = path.join(root, dir, 'package.json')
  if (fs.existsSync(pkg)) for (const s of Object.keys(JSON.parse(fs.readFileSync(pkg, 'utf8')).scripts || {})) scripts.add(s)
}

// Âncoras no estilo do GitHub: minúsculas, sem pontuação (letras acentuadas ficam), espaço vira hífen.
const slug = (title) =>
  title
    .trim()
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
const anchorsCache = new Map()
function anchorsOf(file) {
  if (!anchorsCache.has(file)) {
    const set = new Set()
    let inFence = false
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      if (/^\s*```/.test(line)) inFence = !inFence
      const m = !inFence && /^#{1,6}\s+(.*)$/.exec(line)
      if (m) set.add(slug(m[1]))
      for (const a of line.matchAll(/<a id="([^"]+)"/g)) set.add(a[1])
    }
    anchorsCache.set(file, set)
  }
  return anchorsCache.get(file)
}

const problems = []
const stats = { files: 0, links: 0, paths: 0, commands: 0 }
const report = (file, line, msg) => problems.push(`${file}:${line} ${msg}`)
// Lista dos arquivos da cópia (sem node_modules, .git e estado de execução) para aceitar caminhos
// curtos citados no contexto de uma pasta (ex.: `routes/tickets.ts`, `client.ts`).
const repoFiles = []
;(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.balcao', 'dist'].includes(e.name)) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else repoFiles.push(rel(p))
  }
})(root)
const existsAnywhere = (p) => {
  const q = p.replace(/\/$/, '')
  if (BASES.some((b) => fs.existsSync(path.join(root, b, q)))) return true
  return repoFiles.some((f) => f === q || f.endsWith('/' + q) || f.includes('/' + q + '/') || f.startsWith(q + '/'))
}

for (const f of files) {
  const abs = path.resolve(root, f)
  if (!fs.existsSync(abs)) {
    report(f, 0, 'arquivo de instrução não encontrado')
    continue
  }
  stats.files++
  const lines = fs.readFileSync(abs, 'utf8').split('\n')
  let inFence = false
  lines.forEach((text, i) => {
    const n = i + 1
    if (/^\s*```/.test(text)) {
      inFence = !inFence
      return
    }
    if (inFence) return
    // Menção proposital a algo que NÃO existe (ex.: estrutura do CLAUDE.md antigo):
    // a linha termina com o marcador <!-- check-docs: ignorar -->.
    if (text.includes('<!-- check-docs: ignorar -->')) return
    // Links Markdown relativos.
    for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = m[1]
      if (/^(https?:|mailto:)/.test(target)) continue
      stats.links++
      const [p, anchor] = target.split('#')
      const dest = p ? path.resolve(path.dirname(abs), p) : abs
      if (!fs.existsSync(dest)) report(rel(abs), n, `link quebrado: ${target}`)
      else if (anchor && dest.endsWith('.md') && !anchorsOf(dest).has(anchor)) report(rel(abs), n, `âncora inexistente: ${target}`)
    }
    // Trechos entre crases: comandos e caminhos.
    for (const m of text.matchAll(/`([^`]+)`/g)) {
      const code = m[1].trim()
      const npm = /^(?:cd \S+ && )?(?:npm ci && )?(?:\S+=\S+ )?npm (run ([\w:-]+)|test)\b/.exec(code)
      if (npm) {
        stats.commands++
        const name = npm[2] || 'test'
        if (!scripts.has(name)) report(rel(abs), n, `script npm inexistente: ${code}`)
        continue
      }
      const runner = /^(?:node|bash) (\S+)/.exec(code)
      if (runner) {
        stats.commands++
        if (!fs.existsSync(path.join(root, runner[1]))) report(rel(abs), n, `arquivo do comando inexistente: ${code}`)
        continue
      }
      if (/\s|[<>*{}$]/.test(code) || code.startsWith('@') || !PATHY.test(code)) continue
      // Só o que tem cara de arquivo (extensão conhecida) ou de pasta (barra no fim); nomes de
      // pacote, de regra (`balcao/g5-env-access`) e módulos sem extensão ficam de fora.
      if (!FILE_EXT.test(code) && !code.endsWith('/')) continue
      const clean = code.replace(/^\.\//, '')
      if (GENERATED.some((g) => g.test(clean))) continue
      stats.paths++
      if (!existsAnywhere(clean)) report(rel(abs), n, `caminho inexistente: ${code}`)
    }
  })
}

// Regras do brief para os dois arquivos de entrada.
const agents = path.join(root, 'AGENTS.md')
if (!fs.existsSync(agents)) report('AGENTS.md', 0, 'AGENTS.md ausente na raiz')
else {
  const count = fs.readFileSync(agents, 'utf8').split('\n').length - (fs.readFileSync(agents, 'utf8').endsWith('\n') ? 1 : 0)
  if (count > 60) report('AGENTS.md', count, `AGENTS.md tem ${count} linhas (máximo 60)`)
  stats.agentsLines = count
}
const claude = path.join(root, 'CLAUDE.md')
if (!fs.existsSync(claude) || !/AGENTS\.md/.test(fs.readFileSync(claude, 'utf8'))) report('CLAUDE.md', 0, 'CLAUDE.md não aponta para o AGENTS.md')

for (const p of problems) console.log(p)
console.log(
  `check-docs: ${stats.files} arquivo(s), ${stats.links} link(s), ${stats.paths} caminho(s), ${stats.commands} comando(s); ` +
    `AGENTS.md com ${stats.agentsLines ?? '?'} linha(s); ${problems.length} problema(s)`,
)
process.exit(problems.length ? 1 : 0)
