// Adaptador do ESLint (formato json, arquivo em {tmp}/eslint.json) → achados da G2 e da G5.
// Especificações: docs/specifications/gates/G2.md e G5.md. Configuração: eslint.config.mjs.
//
// Mapeamento por regra da ferramenta (os nomes começam pelo ID, docs/gates/07 §2):
//   balcao/g5-*                         → G5 (leitura de ambiente fora de config/)
//   balcao/b<n>-*                       → B<n> (regras próprias, Passo 11: B1 e B3)
//   balcao/<outro>                      → exceção (regra do plugin sem ID: nada é atribuído
//                                         a uma regra por adivinhação; a unidade fica ERROR)
//   qualquer outra (inclusive ruleId null: erro de sintaxe ou comentário de supressão
//   sem efeito por causa do noInlineConfig) → G2
// Warning conta como violação (o enunciado exige "sem erro e sem warning").
// Mensagens em suppressedMessages (não deveriam existir com noInlineConfig) também contam.
// Fail-closed: JSON ausente/ilegível, ou arquivo de api/src ou web/src que não foi analisado
// (ignorado por configuração) → exceção → unidade ERROR.
import fs from 'node:fs'
import path from 'node:path'
import { CODE_EXT, assertCovered, listFiles, rel } from './scope.mjs'

export const ESLINT_SCOPE = ['api/src', 'web/src']

export function ruleOf(ruleId) {
  if (typeof ruleId !== 'string' || !ruleId.startsWith('balcao/')) return 'G2'
  const m = /^balcao\/([gb])(\d+)-/.exec(ruleId)
  if (!m) throw new Error(`regra do plugin balcao sem prefixo de gate: "${ruleId}" (use balcao/g<n>-... ou balcao/b<n>-...)`)
  const id = `${m[1].toUpperCase()}${m[2]}`
  if (id !== 'G5' && m[1] === 'g') throw new Error(`regra do plugin balcao com ID de gate obrigatório inesperado: "${ruleId}"`)
  return id
}

export function parseEslint({ tmp, cwd, root }) {
  const file = path.join(tmp, 'eslint.json')
  if (!fs.existsSync(file)) throw new Error('o ESLint não gerou o relatório JSON (eslint.json)')
  const results = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (!Array.isArray(results)) throw new Error('relatório do ESLint fora do formato (esperado um array de arquivos)')
  const findings = []
  const analyzed = []
  for (const r of results) {
    if (!r || typeof r.filePath !== 'string' || !Array.isArray(r.messages)) throw new Error('entrada do relatório do ESLint sem filePath/messages')
    analyzed.push(rel(root, r.filePath, cwd))
    for (const [m, suppressed] of [...r.messages.map((x) => [x, false]), ...(r.suppressedMessages || []).map((x) => [x, true])]) {
      const ruleId = m.ruleId || (m.fatal ? 'erro-de-sintaxe' : 'comentario-de-configuracao')
      findings.push({
        rule: ruleOf(m.ruleId),
        file: r.filePath,
        line: m.line,
        column: m.column,
        message: `${ruleId}${m.severity === 1 ? ' (warning)' : ''}${suppressed ? ' (suprimida por comentário)' : ''}: ${m.message}`,
      })
    }
  }
  assertCovered(ESLINT_SCOPE.flatMap((d) => listFiles(root, d, CODE_EXT)), analyzed, 'eslint')
  return { findings, scanned: results.length }
}
