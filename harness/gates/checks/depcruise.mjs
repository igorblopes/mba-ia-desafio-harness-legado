#!/usr/bin/env node
// Execução do dependency-cruiser para os gates G4, G6, G7, G8 e G9 (Passo 8).
//
// Por que um invólucro: o reporter "json" do dependency-cruiser 18 SEMPRE sai com código 0
// (src/report/json.mjs: exitCode 0), mesmo com violações de severidade "error"; só os reporters
// de texto ("err", "err-long") devolvem o número de violações. O executor exige que o código
// da ferramenta concorde com os achados (código 0 + achado = resultado incoerente), então este
// script roda o CLI oficial com -T json e devolve um código coerente com o relatório:
//   0  nenhuma violação · 1  há violações (summary.violations) · 2  falha da ferramenta
// A ferramenta é SEMPRE a do node_modules desta cópia (realpath dentro da raiz), sem PATH/npx.
//
// Uso: node harness/gates/checks/depcruise.mjs <relatorio.json> <argumentos do depcruise...>
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..'))
const fail = (msg) => {
  process.stderr.write(`depcruise (invólucro): ${msg}\n`)
  process.exit(2)
}
const [report, ...args] = process.argv.slice(2)
if (!report || args.length === 0) fail('uso: depcruise.mjs <relatorio.json> <argumentos>')

const pkgDir = path.join(root, 'node_modules', 'dependency-cruiser')
if (!fs.existsSync(path.join(pkgDir, 'package.json'))) fail(`ferramenta dependency-cruiser não instalada em node_modules desta cópia (${root}); rode "npm run up" (npm ci)`)
const realPkg = fs.realpathSync(pkgDir)
if (path.relative(root, realPkg).startsWith('..')) fail(`node_modules/dependency-cruiser aponta para fora da cópia (${realPkg})`)
const manifest = JSON.parse(fs.readFileSync(path.join(realPkg, 'package.json'), 'utf8'))
const bin = path.join(realPkg, manifest.bin.depcruise)

const r = spawnSync(process.execPath, [bin, ...args, '--output-type', 'json', '--output-to', report], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 })
process.stdout.write(r.stdout || '')
process.stderr.write(r.stderr || '')
if (r.error) fail(`o processo não iniciou: ${r.error.message}`)
if (r.status !== 0) fail(`dependency-cruiser ${manifest.version} terminou com código ${r.status}${r.signal ? ` (sinal ${r.signal})` : ''}`)
let data
try {
  data = JSON.parse(fs.readFileSync(report, 'utf8'))
} catch (e) {
  fail(`relatório JSON ausente ou ilegível: ${e.message}`)
}
process.stdout.write(`dependency-cruiser ${manifest.version}: ${data.summary.totalCruised} módulos, ${data.summary.violations.length} violação(ões)\n`)
process.exit(data.summary.violations.length > 0 ? 1 : 0)
