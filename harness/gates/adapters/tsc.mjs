// Adaptador do `tsc --noEmit --pretty false --listFiles` → achados da G1 (Passo 8.1).
// Especificação: docs/specifications/gates/G1.md.
//
// Saída esperada do TypeScript 5.9 (confirmada no Passo 8, EVD-P8-G1-*):
//   /caminho/absoluto/arquivo.ts                                 ← --listFiles (um por linha)
//   src/x.ts(1,14): error TS2322: Type 'string' is not ...         ← diagnóstico com arquivo
//     continuação indentada de uma mensagem com várias linhas
//   error TS5058: The specified path does not exist: '...'        ← diagnóstico global
//   tsconfig.json(11,5): error TS5023: Unknown compiler option     ← opção inválida (tem arquivo!)
// Códigos: 0 sem erros; 1 erro sem emissão (ex.: configuração); 2 erros de tipo.
//
// Fail-closed: diagnóstico global (sem arquivo), linha que não segue o formato conhecido,
// arquivo de src/ fora do programa (exclude) ou projeto sem nenhum arquivo próprio analisado
// viram exceção → a unidade fica ERROR (código 2).
import path from 'node:path'
import { assertCovered, listFiles, rel } from './scope.mjs'

const DIAG_RE = /^(.+?)\((\d+),(\d+)\): (error|warning) (TS\d+): (.*)$/
const GLOBAL_RE = /^(error|warning) (TS\d+): (.*)$/

export function parseTsc({ stdout, stderr, cwd }) {
  const findings = []
  const analyzed = []
  let last = null
  const text = `${stdout}\n${stderr}`.replace(/\r\n/g, '\n')
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue
    const d = DIAG_RE.exec(line)
    if (d) {
      // TS5xxx/TS6xxx são diagnósticos de opções do compilador/tsconfig (o tsc os anexa ao
      // tsconfig.json): configuração inválida é erro operacional, não "erro de tipo" (OC-P8-01).
      const code = Number(d[5].slice(2))
      if (code >= 5000 && code < 7000) throw new Error(`configuração do TypeScript inválida (${d[1]}:${d[2]}): ${d[5]} ${d[6]}`)
      last = { rule: 'G1', file: d[1], line: Number(d[2]), column: Number(d[3]), message: `${d[5]}: ${d[6]}` }
      findings.push(last)
      continue
    }
    const g = GLOBAL_RE.exec(line)
    if (g) throw new Error(`diagnóstico do TypeScript sem arquivo (configuração ou projeto inválido): ${line.trim()}`)
    if (/^\s/.test(line) && last) {
      last.message += ` ${line.trim()}`
      continue
    }
    if (path.isAbsolute(line.trim())) {
      // --listFiles: conta só os arquivos do próprio projeto (fora de node_modules).
      const r = rel(cwd, line.trim())
      if (!r.startsWith('..') && !path.isAbsolute(r) && !r.split('/').includes('node_modules')) analyzed.push(r)
      continue
    }
    throw new Error(`linha fora do formato esperado do tsc: ${line.slice(0, 200)}`)
  }
  // Todo .ts/.tsx de src/ precisa estar no programa (um "exclude" no tsconfig não esconde nada).
  assertCovered(listFiles(cwd, 'src'), analyzed, 'tsc')
  return { findings, scanned: analyzed.length }
}
