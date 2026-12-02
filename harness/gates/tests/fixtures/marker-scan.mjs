#!/usr/bin/env node
// Ferramenta FICTÍCIA dos testes de cópias: procura, a partir do diretório atual, arquivos
// que contenham o marcador GATES_TESTE_MARCADOR. Não é uma regra do Balcão; serve só para
// provar que cada cópia analisa os próprios arquivos (docs/gates/06-copy-isolation-evidence.md).
// Saída: "SCANNED <n>" e um "FINDING {...}" por arquivo marcado; código 1 se houver algum.
import fs from 'node:fs'
import path from 'node:path'

const MARK = ['GATES', 'TESTE', 'MARCADOR'].join('_')
let scanned = 0
let found = 0
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.isFile()) {
      scanned++
      if (fs.readFileSync(p, 'utf8').includes(MARK)) {
        found++
        process.stdout.write(`FINDING ${JSON.stringify({ rule: 'X1', file: path.relative(process.cwd(), p), message: 'marcador de teste encontrado' })}\n`)
      }
    }
  }
}
walk(process.cwd())
process.stdout.write(`SCANNED ${scanned}\n`)
process.exitCode = found ? 1 : 0
