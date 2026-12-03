#!/usr/bin/env node
// G10 — tags JSDoc que o knip trata como EXCEÇÃO (Passo 15, DEF-ADV-03).
//
// O knip 6 nunca reporta um export marcado com @public, @beta ou @alias (src/util/tag.js,
// "isAlwaysIgnored"), e isso não se desliga por opção. Na prática, a tag é um comentário de
// supressão: `/** @public */ export const sobra = 1` some da G10 mesmo sem uso. A spec da G10 já
// dizia "tags de exceção (@public/@internal) não aceitas", mas nada verificava; esta unidade
// verifica. (@internal só é ignorado com --production, que os gates não usam.)
//
// Escopo = o "project" exigido do knip (checks/config-integrity.mjs): TypeScript em qualquer pasta
// de api/ e web/ e JavaScript em src/, fora de node_modules/ e dist/.
// Saída: uma linha JSON { scanned, findings: [{ file, line, tag }] }; código 0 sem achados,
// 1 com achados, 2 em falha (o adaptador e o executor tratam qualquer outra coisa como ERROR).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..'))
const TS = /\.(ts|tsx|mts|cts)$/
const JS = /\.(js|jsx|mjs|cjs)$/
const SKIP = new Set(['node_modules', 'dist'])
export const EXCEPTION_TAGS = ['public', 'beta', 'alias']
const TAG_RE = new RegExp(`(^|[\\s*{])@(${EXCEPTION_TAGS.join('|')})\\b`, 'g')

function walk(dir, inSrc, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, inSrc, out)
    else if (e.isFile() && (TS.test(e.name) || (inSrc(p) && JS.test(e.name)))) out.push(p)
  }
  return out
}

try {
  const files = []
  for (const app of ['api', 'web']) {
    const base = path.join(root, app)
    if (!fs.existsSync(base)) throw new Error(`${app}/ não existe nesta cópia`)
    const src = path.join(base, 'src') + path.sep
    walk(base, (p) => p.startsWith(src), files)
  }
  const findings = []
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8')
    for (const m of text.matchAll(/\/\*\*[\s\S]*?\*\//g)) {
      for (const t of m[0].matchAll(TAG_RE)) {
        const offset = m.index + t.index + t[1].length
        findings.push({ file: path.relative(root, f).split(path.sep).join('/'), line: text.slice(0, offset).split('\n').length, tag: `@${t[2]}` })
      }
    }
  }
  process.stdout.write(`${JSON.stringify({ scanned: files.length, findings })}\n`)
  process.exit(findings.length ? 1 : 0)
} catch (e) {
  process.stderr.write(`knip-tags: ${e.message}\n`)
  process.exit(2)
}
