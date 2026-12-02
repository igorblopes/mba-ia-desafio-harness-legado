// Adaptador do knip (reporter json em stdout) → achados da G10 (Passo 8.10).
// Especificação: docs/specifications/gates/G10.md. Configuração: api/knip.json e web/knip.json.
//
// Tipos de problema verificados (--include, ver registry.mjs) e conversão para a lista final:
//   files                              → G10 <app>/<arquivo>
//   exports, nsExports, types, nsTypes,
//   namespaceMembers                   → G10 <app>/<arquivo> <símbolo>
//   dependencies (inclui devDependencies e optionalPeerDependencies)
//                                      → G10 <app>/package.json <dependência>
// Fora da regra (não incluídos): unlisted, unresolved, binaries, duplicates, enumMembers, catalog.
// Fail-closed: saída não JSON, formato desconhecido ou um tipo de problema NÃO previsto com
// conteúdo (ex.: nova categoria numa versão futura) → exceção → unidade ERROR.
import path from 'node:path'

const FILE_TYPES = new Set(['files'])
const SYMBOL_TYPES = new Set(['exports', 'nsExports', 'types', 'nsTypes', 'namespaceMembers'])
const DEP_TYPES = new Set(['dependencies', 'devDependencies', 'optionalPeerDependencies'])
const IGNORED_EMPTY = new Set(['binaries', 'catalog', 'catalogReferences', 'duplicates', 'enumMembers', 'subpaths', 'unlisted', 'unresolved', 'cycles'])
const LABEL = { exports: 'export sem uso', nsExports: 'export sem uso (namespace)', types: 'tipo exportado sem uso', nsTypes: 'tipo exportado sem uso (namespace)', namespaceMembers: 'membro de namespace sem uso' }

export function parseKnip({ stdout, cwd }) {
  const text = stdout.trim()
  const start = text.indexOf('{')
  if (start < 0) throw new Error('o knip não produziu relatório JSON')
  const data = JSON.parse(text.slice(start))
  if (!data || !Array.isArray(data.issues)) throw new Error('relatório do knip fora do formato (sem issues)')
  const findings = []
  for (const issue of data.issues) {
    if (typeof issue.file !== 'string') throw new Error('problema do knip sem "file"')
    const file = path.resolve(cwd, issue.file)
    for (const [type, list] of Object.entries(issue)) {
      if (!Array.isArray(list) || list.length === 0) continue
      if (FILE_TYPES.has(type)) findings.push({ rule: 'G10', file, message: 'arquivo sem uso (nenhuma entrada o alcança)' })
      else if (SYMBOL_TYPES.has(type)) {
        for (const s of list) findings.push({ rule: 'G10', file, detail: s.name, line: s.line, column: s.col, message: `${LABEL[type]}: ${s.name}` })
      } else if (DEP_TYPES.has(type)) {
        for (const s of list) findings.push({ rule: 'G10', file, detail: s.name, line: s.line, column: s.col, message: `${type === 'dependencies' ? 'dependência' : type} declarada sem uso: ${s.name}` })
      } else if (!IGNORED_EMPTY.has(type)) throw new Error(`tipo de problema do knip não previsto pelo adaptador: ${type}`)
    }
  }
  return { findings }
}
