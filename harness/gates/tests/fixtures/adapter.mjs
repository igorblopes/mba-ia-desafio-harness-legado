// Adaptador de TESTE: lê as linhas "FINDING <json>" e "SCANNED <n>" escritas por emit.mjs.
// Opcionalmente lê um relatório JSON gerado em {tmp} (simula ferramentas com --outputFile).
import fs from 'node:fs'
import path from 'node:path'

export function parseLines({ stdout }) {
  const findings = []
  let scanned
  for (const line of stdout.split('\n')) {
    if (line.startsWith('FINDING ')) findings.push(JSON.parse(line.slice(8)))
    else if (line.startsWith('SCANNED ')) scanned = Number(line.slice(8))
  }
  return scanned === undefined ? { findings } : { findings, scanned }
}

// Exige o relatório que a ferramenta deveria ter gravado em {tmp}/report.json.
export function parseReport({ tmp }) {
  const file = path.join(tmp, 'report.json')
  if (!fs.existsSync(file)) throw new Error(`relatório ${file} não foi gerado`)
  const text = fs.readFileSync(file, 'utf8')
  // emit.mjs --write grava "artefato <pid>": relatório desta execução, sem achados
  if (text.startsWith('artefato ')) return { findings: [] }
  return JSON.parse(text)
}
