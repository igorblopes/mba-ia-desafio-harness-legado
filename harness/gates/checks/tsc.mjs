#!/usr/bin/env node
// G1 — invólucro do `tsc --noEmit` (Passo 15, DEF-ADV-04).
//
// Por que: os tsconfig de api/ e web/ usam "skipLibCheck": true (configuração da aplicação, que
// os gates não mudam). Essa opção pula TODA declaração .d.ts, inclusive as do próprio projeto:
// `src/tipos.d.ts` com `type T = NaoExiste` passava na G1. Sem skipLibCheck em tudo, o tsc também
// checaria node_modules (a API tem erro de tipo de terceiros: vitest → vite/module-runner).
// Solução: a 1ª passada é exatamente a de antes; se o programa tiver .d.ts PRÓPRIOS (fora de
// node_modules, vistos pelo --listFiles), uma 2ª passada com --skipLibCheck false acrescenta só
// os diagnósticos desses arquivos, no mesmo formato do tsc (o adaptador adapters/tsc.mjs não muda).
// Códigos: o da 1ª passada; 2 se ela aprovou e a 2ª achou erro em .d.ts próprio; 3 em falha do
// invólucro (fora do contrato da unidade → ERROR no executor, nunca aprovação).
// A ferramenta é o typescript do node_modules da aplicação (cwd), dentro da cópia (realpath).
// Uso: node harness/gates/checks/tsc.mjs <argumentos do tsc...>   (cwd = api/ ou web/)
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..'))
const cwd = process.cwd()
const fail = (msg) => {
  process.stderr.write(`tsc (invólucro): ${msg}\n`)
  process.exit(3)
}
const args = process.argv.slice(2)
if (!args.includes('--listFiles')) fail('o invólucro precisa de --listFiles (para achar as declarações próprias)')
const pkg = path.join(cwd, 'node_modules', 'typescript')
if (!fs.existsSync(path.join(pkg, 'package.json'))) fail(`typescript não instalado em ${path.relative(root, cwd) || '.'}/node_modules; rode "npm run up" (npm ci)`)
const realPkg = fs.realpathSync(pkg)
if (path.relative(root, realPkg).startsWith('..')) fail(`typescript aponta para fora da cópia (${realPkg})`)
const bin = path.join(realPkg, JSON.parse(fs.readFileSync(path.join(realPkg, 'package.json'), 'utf8')).bin.tsc)
const run = (a) => spawnSync(process.execPath, [bin, ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 })

const first = run(args)
if (first.error) fail(`o processo não iniciou: ${first.error.message}`)
if (first.signal) fail(`tsc terminou pelo sinal ${first.signal}`)
process.stdout.write(first.stdout || '')
process.stderr.write(first.stderr || '')

const own = new Set()
for (const line of (first.stdout || '').split(/\r?\n/)) {
  const f = line.trim()
  if (!f.endsWith('.d.ts') || !path.isAbsolute(f)) continue
  const rel = path.relative(cwd, f)
  if (rel.startsWith('..') || rel.split(path.sep).includes('node_modules')) continue
  own.add(rel.split(path.sep).join('/'))
}
if (own.size === 0) process.exit(first.status)

const second = run([...args.filter((a) => a !== '--listFiles'), '--skipLibCheck', 'false'])
if (second.error) fail(`2ª passada (declarações próprias) não iniciou: ${second.error.message}`)
if (second.signal) fail(`2ª passada terminou pelo sinal ${second.signal}`)
const DIAG = /^(.+?)\(\d+,\d+\): (error|warning) TS\d+: /
let keep = false
let extra = 0
for (const line of `${second.stdout || ''}\n${second.stderr || ''}`.split(/\r?\n/)) {
  const d = DIAG.exec(line)
  if (d) {
    keep = own.has(d[1].split(path.sep).join('/'))
    if (keep) extra++
  } else if (!/^\s/.test(line)) keep = false
  if (keep) process.stdout.write(`${line}\n`)
}
process.exit(extra && first.status === 0 ? 2 : first.status)
