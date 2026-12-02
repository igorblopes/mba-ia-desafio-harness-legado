#!/usr/bin/env node
// Executa uma bateria de violações no formato do kit-gates/ com o PRÓPRIO juiz do kit (ADR-012).
//
//   node harness/validation/run-suite.mjs [pasta] [regra]
//   npm run gates:exemplos                  (pasta harness/violacoes: exemplos B1, B2, B3)
//   npm run gates:exemplos -- B2            (só os exemplos da regra B2)
//
// Por que existe: o brief pede, para cada regra própria, "um exemplo de violação versionado que,
// aplicado, faz os gates falharem". Os exemplos ficam em harness/violacoes/<nome>/ no formato do
// kit (manifesto com regra= e cita=, arquivos/<caminho>.modelo). O kit-gates/verificar.sh lê as
// violações da pasta onde ele está e o kit NÃO pode ser alterado; então este runner copia o
// verificar.sh, sem mudar um byte (conferido por SHA-256), para uma pasta temporária ao lado de
// uma cópia dos exemplos e o executa contra esta cópia com o comando oficial `npm run gates`.
// O resultado (barrada / NÃO BARRADA / ...) e o código de saída são os do kit: 0 só se todos os
// exemplos foram barrados. Pré-requisito do kit: `git status` limpo (ele se recusa a rodar).
// A pasta temporária é removida no fim; o kit desfaz cada violação (e confere git status).
import { spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'))
const [dirArg = 'harness/violacoes', rule] = process.argv.slice(2)
const fail = (msg) => {
  process.stderr.write(`run-suite: ${msg}\n`)
  process.exit(2)
}
const source = path.resolve(root, dirArg)
if (!fs.existsSync(source) || !fs.statSync(source).isDirectory()) fail(`pasta de violações não encontrada: ${dirArg}`)
const kit = path.join(root, 'kit-gates', 'verificar.sh')
if (!fs.existsSync(kit)) fail('kit-gates/verificar.sh não encontrado')
const cases = fs.readdirSync(source).filter((n) => fs.existsSync(path.join(source, n, 'manifesto')))
if (cases.length === 0) fail(`nenhuma violação (pasta com "manifesto") em ${dirArg}`)

const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'balcao-exemplos-'))
let code = 2
try {
  const judge = path.join(tmp, 'verificar.sh')
  fs.copyFileSync(kit, judge)
  if (sha(judge) !== sha(kit)) fail('a cópia do verificar.sh difere do original')
  fs.cpSync(source, path.join(tmp, 'violacoes'), { recursive: true })
  process.stdout.write(`Juiz: kit-gates/verificar.sh (sha256 ${sha(kit).slice(0, 16)}…, cópia idêntica em ${tmp})\nExemplos: ${dirArg} (${cases.length}: ${cases.join(', ')})\n\n`)
  const r = spawnSync('bash', [judge, root, 'npm run gates', ...(rule ? [rule] : [])], { cwd: root, stdio: 'inherit' })
  code = r.status === null ? 2 : r.status
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
process.exit(code)
