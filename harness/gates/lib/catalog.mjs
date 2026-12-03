// Contrato do catálogo de gates: conjunto oficial de regras, validação e seleção.
// Documentação: docs/gates/02-gate-execution-contract.md e docs/gates/03-gate-registry.md.
//
// O catálogo (harness/gates/registry.mjs) tem duas listas:
//   rules — as regras (o "o quê"): G1..G10 do enunciado e, no futuro, as próprias (B<n>).
//   units — as unidades de execução (o "como"): uma ferramenta, seus argumentos e o
//           adaptador que transforma a saída dela em achados { rule, file, ... }.
// Uma unidade pode alimentar várias regras (ex.: dependency-cruiser → G4, G6..G9).
//
// A completude é conferida contra OFFICIAL_RULES, que fica AQUI e não no catálogo:
// apagar uma regra do registry.mjs não a faz sumir da verificação, invalida o catálogo.
import fs from 'node:fs'
import path from 'node:path'

// ENUNCIADO.md, "Gates que barram o desvio": as dez invariantes obrigatórias.
export const OFFICIAL_RULES = Object.freeze(['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9', 'G10'])

// Regras próprias (Passos 10 e 11): B1, B2, ... (ADR-009, architecture/09 §9).
export const OWN_RULE_RE = /^B[1-9][0-9]*$/

// Regras próprias SELECIONADAS para a entrega (Passo 10, ADR-016) e implementadas no Passo 11.
// O brief exige "pelo menos duas regras suas" passando no comando de gates; por isso elas entram
// no conjunto que não pode faltar, como G1..G10: apagar B1, B2 ou B3 do registry.mjs (ou deixá-la
// "pending") invalida o catálogo ou deixa a execução INCOMPLETA (código 2), nunca aprova.
export const REQUIRED_OWN_RULES = Object.freeze(['B1', 'B2', 'B3'])
// Conjunto exigido pelo comando oficial (run.mjs): as dez do enunciado + as próprias selecionadas.
export const REQUIRED_RULES = Object.freeze([...OFFICIAL_RULES, ...REQUIRED_OWN_RULES])
// Unidades EXIGIDAS do catálogo oficial (Passo 15, DEF-ADV-08). A completude por REGRA não basta:
// tirar a unidade tsc-web deixava a G1 "implementada" (por tsc-api) e o front sem checagem de tipo;
// tirar config-eslint desligava a integridade da configuração sem nenhum aviso. Cada unidade
// abaixo precisa existir no registry.mjs com as mesmas regras, ferramenta, diretório e argumentos.
// Fica aqui, e não no catálogo, pelo mesmo motivo de OFFICIAL_RULES: o catálogo é o que se testa.
// Mudar uma unidade de propósito = mudar os dois lugares (e rodar o kit), nunca um só.
const TSC_ARGS = ['-p', 'tsconfig.json', '--noEmit', '--pretty', 'false', '--listFiles']
const KNIP_UNIT_ARGS = ['--config', 'knip.json', '--reporter', 'json', '--no-progress', '--no-gitignore', '--no-config-hints', '--include', 'files,dependencies,exports,nsExports,types,nsTypes,namespaceMembers']
const CHECK = 'harness/gates/checks/config-integrity.mjs'
export const REQUIRED_UNITS = Object.freeze({
  'tsc-api': { rules: ['G1'], cwd: 'api', tool: { script: 'harness/gates/checks/tsc.mjs', package: 'typescript', from: 'api' }, args: TSC_ARGS },
  'tsc-web': { rules: ['G1'], cwd: 'web', tool: { script: 'harness/gates/checks/tsc.mjs', package: 'typescript', from: 'web' }, args: TSC_ARGS },
  eslint: { rules: ['G2', 'G5', 'B1', 'B3'], cwd: '.', tool: { package: 'eslint', bin: 'eslint', from: '.' }, args: ['--config', 'eslint.config.mjs', '--max-warnings', '0', '--format', 'json', '--output-file', '{tmp}/eslint.json', 'api', 'web'] },
  'config-eslint': { rules: ['G2', 'G5', 'B1', 'B3'], cwd: '.', tool: { script: CHECK }, args: ['eslint', 'G2,G5,B1,B3'] },
  'vitest-api': { rules: ['G3'], cwd: 'api', tool: { package: 'vitest', bin: 'vitest', from: 'api' }, args: ['run', '--config', 'vitest.config.mts', '--reporter=json', '--outputFile={tmp}/vitest.json', '--allowOnly=false', '--passWithNoTests=false'] },
  depcruise: { rules: ['G4', 'G6', 'G7', 'G8', 'G9', 'B2'], cwd: '.', tool: { script: 'harness/gates/checks/depcruise.mjs' }, args: ['{tmp}/depcruise.json', '--config', '.dependency-cruiser.cjs', '--no-progress', 'api', 'web'] },
  'config-depcruise': { rules: ['G4', 'G6', 'G7', 'G8', 'G9', 'B2'], cwd: '.', tool: { script: CHECK }, args: ['depcruise', 'G4,G6,G7,G8,G9,B2', '{tmp}'] },
  'knip-api': { rules: ['G10'], cwd: 'api', tool: { package: 'knip', bin: 'knip', from: '.' }, args: KNIP_UNIT_ARGS },
  'knip-web': { rules: ['G10'], cwd: 'web', tool: { package: 'knip', bin: 'knip', from: '.' }, args: KNIP_UNIT_ARGS },
  'knip-tags': { rules: ['G10'], cwd: '.', tool: { script: 'harness/gates/checks/knip-tags.mjs' }, args: [] },
  'config-knip': { rules: ['G10'], cwd: '.', tool: { script: CHECK }, args: ['knip', 'G10', '{tmp}'] },
})
const UNIT_ID_RE = /^[a-z0-9][a-z0-9-]{0,39}$/
const PLACEHOLDER_RE = /\{([a-z_]+)\}/g
const PLACEHOLDERS = new Set(['tmp', 'root'])

export const RULE_STATUS = Object.freeze({ PENDING: 'pending', IMPLEMENTED: 'implemented' })
export const DEFAULT_TIMEOUT_MS = 300_000
export const MAX_TIMEOUT_MS = 1_800_000
export const DEFAULT_EXIT_CODES = Object.freeze({ pass: [0], violation: [1] })

const RULE_FIELDS = new Set(['id', 'title', 'spec', 'status', 'planned'])
const UNIT_FIELDS = new Set(['id', 'rules', 'tool', 'args', 'cwd', 'timeoutMs', 'requires', 'exitCodes', 'parse'])

// Ordem natural dos IDs: G1, G2, ..., G10, depois B1, B2, ... (e outros prefixos em ordem alfabética).
export function compareRuleIds(a, b) {
  const pa = /^([A-Z]+)(\d+)$/.exec(a)
  const pb = /^([A-Z]+)(\d+)$/.exec(b)
  if (!pa || !pb) return a < b ? -1 : a > b ? 1 : 0
  const order = (p) => (p === 'G' ? 0 : p === 'B' ? 1 : 2)
  if (pa[1] !== pb[1]) return order(pa[1]) - order(pb[1]) || (pa[1] < pb[1] ? -1 : 1)
  return Number(pa[2]) - Number(pb[2])
}

// Caminho relativo à raiz, sem sair dela. Retorna o caminho absoluto ou null.
function insideRoot(root, rel) {
  if (typeof rel !== 'string' || rel === '' || path.isAbsolute(rel)) return null
  const abs = path.resolve(root, rel)
  const r = path.relative(root, abs)
  if (r.startsWith('..') || path.isAbsolute(r)) return null
  return abs
}

const isIntArray = (v) => Array.isArray(v) && v.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)

// Valida o catálogo inteiro ANTES de qualquer execução. Cada erro traz a categoria:
//   [omissão]       regra oficial ausente (ou catálogo vazio)
//   [configuração]  campo inválido, duplicado, caminho inexistente, ferramenta mal declarada
//   [estado]        status incoerente com as unidades registradas
// Retorna { errors, rules, units } com valores normalizados (defaults aplicados).
export function validateCatalog(catalog, { root, official = OFFICIAL_RULES, requiredUnits = null }) {
  const errors = []
  const err = (cat, msg) => errors.push(`[${cat}] ${msg}`)
  const rules = []
  const units = []
  if (!catalog || typeof catalog !== 'object' || !Array.isArray(catalog.rules) || !Array.isArray(catalog.units)) {
    err('configuração', 'o catálogo precisa exportar { rules: [...], units: [...] }')
    return { errors, rules, units }
  }
  if (catalog.rules.length === 0) err('omissão', 'catálogo vazio: nenhuma regra registrada')
  const officialSet = new Set(official)

  const seenRules = new Set()
  catalog.rules.forEach((r, i) => {
    const where = `rules[${i}]${r && typeof r.id === 'string' ? ` (${r.id})` : ''}`
    if (!r || typeof r !== 'object') return err('configuração', `${where}: não é um objeto`)
    for (const k of Object.keys(r)) if (!RULE_FIELDS.has(k)) err('configuração', `${where}: campo desconhecido "${k}"`)
    if (typeof r.id !== 'string' || !(officialSet.has(r.id) || OWN_RULE_RE.test(r.id))) {
      return err('configuração', `${where}: id inválido (oficiais: ${official.join(', ')}; próprias: B1, B2, ...)`)
    }
    if (seenRules.has(r.id)) return err('configuração', `${where}: id duplicado`)
    seenRules.add(r.id)
    if (typeof r.title !== 'string' || !r.title.trim()) err('configuração', `${where}: "title" obrigatório`)
    if (!Object.values(RULE_STATUS).includes(r.status)) err('configuração', `${where}: "status" deve ser "pending" ou "implemented"`)
    const spec = insideRoot(root, r.spec)
    if (!spec) err('configuração', `${where}: "spec" deve ser um caminho relativo dentro da cópia`)
    else if (!fs.existsSync(spec)) err('configuração', `${where}: especificação ${r.spec} não existe`)
    if (r.planned !== undefined && typeof r.planned !== 'string') err('configuração', `${where}: "planned" deve ser texto`)
    rules.push({ id: r.id, title: r.title, spec: r.spec, status: r.status, planned: r.planned || '', units: [] })
  })
  for (const id of official) {
    if (seenRules.has(id)) continue
    if (OWN_RULE_RE.test(id)) err('omissão', `regra própria obrigatória ${id} ausente do catálogo (selecionada no Passo 10, ADR-016; exigidas: ${official.join(', ')})`)
    else err('omissão', `regra obrigatória ${id} ausente do catálogo (o enunciado exige ${official.join(', ')})`)
  }

  const byRule = new Map(rules.map((r) => [r.id, r]))
  const seenUnits = new Set()
  catalog.units.forEach((u, i) => {
    const where = `units[${i}]${u && typeof u.id === 'string' ? ` (${u.id})` : ''}`
    if (!u || typeof u !== 'object') return err('configuração', `${where}: não é um objeto`)
    for (const k of Object.keys(u)) if (!UNIT_FIELDS.has(k)) err('configuração', `${where}: campo desconhecido "${k}"`)
    if (typeof u.id !== 'string' || !UNIT_ID_RE.test(u.id)) return err('configuração', `${where}: id inválido (use [a-z0-9-])`)
    if (seenUnits.has(u.id)) return err('configuração', `${where}: id duplicado`)
    seenUnits.add(u.id)

    const unitRules = Array.isArray(u.rules) ? u.rules : []
    if (unitRules.length === 0) err('configuração', `${where}: "rules" deve listar ao menos uma regra`)
    if (new Set(unitRules).size !== unitRules.length) err('configuração', `${where}: "rules" repetidas`)
    for (const id of unitRules) {
      if (!byRule.has(id)) err('configuração', `${where}: alimenta a regra ${id}, que não está no catálogo`)
    }

    const t = u.tool
    let tool = null
    if (!t || typeof t !== 'object') err('configuração', `${where}: "tool" obrigatório`)
    else if (t.script !== undefined) {
      // { script, package?, from? }: script versionado que usa uma ferramenta LOCAL (Passo 15: o
      // invólucro do tsc). O pacote é conferido no preflight como nas unidades { package, bin }:
      // ausente = BLOCKED, fora da cópia = BLOCKED.
      const extra = Object.keys(t).filter((k) => !['script', 'package', 'from'].includes(k))
      const abs = insideRoot(root, t.script)
      if (extra.length) err('configuração', `${where}: tool.script não aceita ${extra.join(', ')}`)
      else if (!abs) err('configuração', `${where}: tool.script deve ser um caminho relativo dentro da cópia`)
      else if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) err('configuração', `${where}: script ${t.script} não existe`)
      else if (t.package !== undefined && (typeof t.package !== 'string' || !t.package)) err('configuração', `${where}: tool.package deve ser o nome de um pacote`)
      else if (t.from !== undefined && t.package === undefined) err('configuração', `${where}: tool.from só vale com tool.package`)
      else if (t.from !== undefined && t.from !== '.' && !insideRoot(root, t.from)) err('configuração', `${where}: tool.from deve ser uma pasta relativa dentro da cópia`)
      else tool = t.package ? { script: t.script, package: t.package, from: t.from || '.' } : { script: t.script }
    } else {
      const extra = Object.keys(t).filter((k) => !['package', 'bin', 'from'].includes(k))
      if (extra.length) err('configuração', `${where}: tool não aceita ${extra.join(', ')}`)
      else if (typeof t.package !== 'string' || !t.package || typeof t.bin !== 'string' || !t.bin) {
        err('configuração', `${where}: tool precisa de { script } ou de { package, bin, from }`)
      } else if (t.from !== undefined && t.from !== '.' && !insideRoot(root, t.from)) {
        err('configuração', `${where}: tool.from deve ser uma pasta relativa dentro da cópia`)
      } else tool = { package: t.package, bin: t.bin, from: t.from || '.' }
    }

    const args = u.args === undefined ? [] : u.args
    if (!Array.isArray(args) || !args.every((a) => typeof a === 'string')) {
      err('configuração', `${where}: "args" deve ser uma lista de textos (sem shell)`)
    } else {
      for (const a of args) {
        for (const m of a.matchAll(PLACEHOLDER_RE)) {
          if (!PLACEHOLDERS.has(m[1])) err('configuração', `${where}: marcador {${m[1]}} desconhecido (aceitos: {tmp}, {root})`)
        }
      }
    }

    const cwdRel = u.cwd === undefined ? '.' : u.cwd
    const cwdAbs = cwdRel === '.' ? root : insideRoot(root, cwdRel)
    if (!cwdAbs) err('configuração', `${where}: "cwd" deve ser uma pasta relativa dentro da cópia`)
    else if (!fs.existsSync(cwdAbs) || !fs.statSync(cwdAbs).isDirectory()) {
      err('configuração', `${where}: diretório de execução ${cwdRel} não existe`)
    }

    const timeoutMs = u.timeoutMs === undefined ? DEFAULT_TIMEOUT_MS : u.timeoutMs
    if (!Number.isInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > MAX_TIMEOUT_MS) {
      err('configuração', `${where}: "timeoutMs" deve ser inteiro entre 1 e ${MAX_TIMEOUT_MS}`)
    }

    const requires = u.requires === undefined ? [] : u.requires
    if (!Array.isArray(requires)) err('configuração', `${where}: "requires" deve ser uma lista`)
    else {
      for (const rel of requires) {
        const abs = insideRoot(root, rel)
        if (!abs) err('configuração', `${where}: requires "${rel}" deve ser relativo à cópia`)
        else if (!fs.existsSync(abs)) err('configuração', `${where}: configuração exigida ${rel} não existe`)
      }
    }

    const exitCodes = u.exitCodes === undefined ? DEFAULT_EXIT_CODES : u.exitCodes
    if (!exitCodes || !isIntArray(exitCodes.pass) || !isIntArray(exitCodes.violation) || exitCodes.pass.length === 0) {
      err('configuração', `${where}: "exitCodes" deve ser { pass: [inteiros], violation: [inteiros] }`)
    } else if (exitCodes.pass.some((c) => exitCodes.violation.includes(c))) {
      err('configuração', `${where}: um código não pode ser ao mesmo tempo aprovação e violação`)
    }

    if (typeof u.parse !== 'function') err('configuração', `${where}: "parse" (adaptador da saída) deve ser uma função`)

    units.push({
      id: u.id,
      rules: unitRules.filter((id) => byRule.has(id)),
      tool,
      args: Array.isArray(args) ? args : [],
      cwd: cwdRel,
      timeoutMs,
      requires: Array.isArray(requires) ? requires : [],
      exitCodes,
      parse: u.parse,
    })
  })

  // Unidades exigidas (só no comando oficial; os testes do executor usam catálogos próprios).
  if (requiredUnits) {
    const byUnit = new Map(units.map((u) => [u.id, u]))
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
    for (const [id, want] of Object.entries(requiredUnits)) {
      const got = byUnit.get(id)
      if (!got) {
        err('omissão', `unidade obrigatória ${id} ausente do catálogo (verifica ${want.rules.join(', ')} em ${want.cwd}; sem ela parte do escopo deixaria de ser analisada)`)
        continue
      }
      const diff = []
      if (!same([...got.rules].sort(), [...want.rules].sort())) diff.push(`regras ${got.rules.join(',')} (exigidas ${want.rules.join(',')})`)
      if (got.cwd !== want.cwd) diff.push(`cwd ${got.cwd} (exigido ${want.cwd})`)
      if (got.tool && !same(got.tool, want.tool)) diff.push(`ferramenta ${JSON.stringify(got.tool)} (exigida ${JSON.stringify(want.tool)})`)
      if (!same(got.args, want.args)) diff.push(`argumentos ${JSON.stringify(got.args)} (exigidos ${JSON.stringify(want.args)})`)
      if (diff.length) err('configuração', `unidade obrigatória ${id} alterada: ${diff.join('; ')} — mude também REQUIRED_UNITS em harness/gates/lib/catalog.mjs se a mudança for intencional, e rode o kit`)
    }
  }

  for (const u of units) for (const id of u.rules) byRule.get(id).units.push(u.id)
  for (const r of rules) {
    if (r.status === RULE_STATUS.IMPLEMENTED && r.units.length === 0) {
      err('estado', `${r.id}: marcada como "implemented", mas nenhuma unidade a alimenta`)
    }
    if (r.status === RULE_STATUS.PENDING && r.units.length > 0) {
      err('estado', `${r.id}: marcada como "pending", mas é alimentada por ${r.units.join(', ')} (mude para "implemented")`)
    }
  }
  rules.sort((a, b) => compareRuleIds(a.id, b.id))
  return { errors, rules, units }
}

// Seleção das regras a verificar. Sem --only: escopo integral (todas as regras do catálogo).
// Com --only: escopo parcial, nunca apresentado como validação integral.
export function planRun({ rules, units }, only) {
  if (!only) return { scope: 'integral', selected: rules.map((r) => r.id), units: units.slice(), errors: [] }
  const known = new Set(rules.map((r) => r.id))
  const unknown = only.filter((id) => !known.has(id))
  if (unknown.length) {
    return { scope: 'parcial', selected: [], units: [], errors: [`regra desconhecida em --only: ${unknown.join(', ')} (veja --list)`] }
  }
  const selected = [...new Set(only)].sort(compareRuleIds)
  const sel = new Set(selected)
  return { scope: 'parcial', selected, units: units.filter((u) => u.rules.some((id) => sel.has(id))), errors: [] }
}
