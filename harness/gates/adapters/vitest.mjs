// Adaptador do Vitest (reporter json, arquivo em {tmp}/vitest.json) → achados da G3 (Passo 8.3).
// Especificação: docs/specifications/gates/G3.md.
//
// Achado G3 (uma linha por arquivo de teste):
//   - arquivo com status "failed" (teste falhando OU erro ao carregar o arquivo/módulo);
//   - `.only` esquecido: barrado pelo `--allowOnly=false` (o Vitest falha o arquivo).
// Não é achado: teste marcado com skip/todo. O Vitest sai com 0 nesse caso e o executor não
// aceita achado com código de aprovação; tratar skip como violação seria ampliar a regra
// ("rodam e passam" os testes que existem). Limitação L-G3-01, candidata a regra própria (P10).
// Fail-closed: JSON ausente/ilegível; arquivo api/src/**/*.test.ts que o Vitest não executou
// (include/exclude alterado) → exceção → unidade ERROR. Código 1 sem nenhum arquivo reprovado
// (ex.: erro não tratado fora de um teste) também vira ERROR no executor (código sem achado).
import fs from 'node:fs'
import path from 'node:path'
import { assertCovered, listFiles, rel } from './scope.mjs'

export function parseVitest({ tmp, cwd }) {
  const file = path.join(tmp, 'vitest.json')
  if (!fs.existsSync(file)) throw new Error('o Vitest não gerou o relatório JSON (vitest.json): falha antes de executar os testes')
  const report = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (!report || !Array.isArray(report.testResults)) throw new Error('relatório do Vitest fora do formato (sem testResults)')
  const findings = []
  const ran = []
  for (const t of report.testResults) {
    if (typeof t.name !== 'string') throw new Error('entrada do relatório do Vitest sem "name"')
    ran.push(rel(cwd, t.name))
    const failed = (t.assertionResults || []).filter((a) => a.status === 'failed')
    if (t.status !== 'passed' || failed.length) {
      const first = failed[0]
      const why = first ? `${first.fullName || first.title}: ${(first.failureMessages || [])[0] || 'falhou'}` : t.message || `status ${t.status}`
      findings.push({ rule: 'G3', file: t.name, message: `${failed.length || 'arquivo'} teste(s) falhando ou arquivo não carregou — ${String(why).split('\n')[0]}` })
    }
  }
  assertCovered(listFiles(cwd, 'src', /\.test\.ts$/), ran, 'vitest')
  return { findings, scanned: report.testResults.length }
}
