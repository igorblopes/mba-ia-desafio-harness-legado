// Escopo obrigatório das regras: os arquivos-fonte que PRECISAM ter sido analisados.
// Usado pelos adaptadores para provar que a ferramenta não deixou nada de fora
// (configuração que exclui um arquivo ou pasta de api/src ou web/src → erro operacional,
// nunca aprovação silenciosa). Ver docs/gates/mandatory/03-enforcement-scope.md.
import fs from 'node:fs'
import path from 'node:path'

// TypeScript (o que o tsc da G1 precisa ter no programa) e código em geral (TypeScript e
// JavaScript: o que ESLint e dependency-cruiser precisam ter analisado). Passo 15 (DEF-ADV-01):
// antes só havia a lista de TypeScript, e um .js em api/src ou web/src ficava fora de G2/G5/B1/B3
// sem que a verificação de cobertura acusasse.
export const SOURCE_EXT = /\.(ts|tsx|mts|cts)$/
export const CODE_EXT = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/

// Lista (relativa a `base`, com "/") os arquivos de `dir` cujo nome casa com `re`.
// Não entra em node_modules nem segue links simbólicos de diretório.
export function listFiles(base, dir, re = SOURCE_EXT) {
  const out = []
  const start = path.join(base, dir)
  if (!fs.existsSync(start)) return out
  const walk = (abs) => {
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      if (e.name === 'node_modules') continue
      const p = path.join(abs, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.isFile() && re.test(e.name)) out.push(path.relative(base, p).split(path.sep).join('/'))
    }
  }
  walk(start)
  return out.sort()
}

// Normaliza um caminho da ferramenta (absoluto ou relativo a `from`) para relativo a `base`.
export function rel(base, file, from = base) {
  const abs = path.isAbsolute(file) ? file : path.resolve(from, file)
  return path.relative(base, abs).split(path.sep).join('/')
}

// Lança erro se algum arquivo obrigatório não foi analisado.
export function assertCovered(required, analyzed, what) {
  const seen = new Set(analyzed)
  const missing = required.filter((f) => !seen.has(f))
  if (missing.length) {
    const list = missing.slice(0, 10).join(', ') + (missing.length > 10 ? ` e mais ${missing.length - 10}` : '')
    throw new Error(`${what}: ${missing.length} arquivo(s) do escopo da regra não foram analisados pela ferramenta (configuração exclui código-fonte?): ${list}`)
  }
}
