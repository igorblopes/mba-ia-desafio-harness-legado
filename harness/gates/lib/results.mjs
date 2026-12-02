// Classificação dos resultados (Result Classifier), consolidação por regra e política do
// código de saída (Exit Code Policy). Documentação: docs/gates/04-result-and-exit-code-policy.md.
import path from 'node:path'
import { compareRuleIds } from './catalog.mjs'

export const STATUS = Object.freeze({
  PASS: 'PASS', //               executada e aprovada
  FAIL: 'FAIL', //               violação detectada pela regra
  ERROR: 'ERROR', //             falha operacional ou interna (resultado não confiável)
  BLOCKED: 'BLOCKED', //         pré-requisito indisponível (ferramenta não instalada)
  NOT_IMPLEMENTED: 'NOT IMPLEMENTED', // regra prevista, ainda sem unidade de execução
  NOT_RUN: 'NOT RUN', //         deveria rodar, mas não rodou (execução interrompida)
  SKIPPED: 'SKIPPED', //         fora da seleção de uma execução parcial (--only)
})

export const EXIT = Object.freeze({ OK: 0, VIOLATION: 1, INCOMPLETE: 2, INTERRUPTED_SIGINT: 130, INTERRUPTED_SIGTERM: 143 })

// Normaliza o caminho de um achado: relativo à raiz, com "/". Caminhos relativos vindos da
// ferramenta são relativos ao diretório de execução da unidade. Fora da cópia = null.
export function normalizeFile(file, { root, cwd }) {
  if (typeof file !== 'string' || file.trim() === '') return null
  const abs = path.isAbsolute(file) ? path.normalize(file) : path.resolve(cwd, file)
  const rel = path.relative(root, abs)
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return null
  return rel.split(path.sep).join('/')
}

const oneLine = (v) => String(v).replace(/\s+/g, ' ').trim()

// Classifica uma unidade a partir do processo e do adaptador. Fail-closed: qualquer coisa
// que não prove "rodou e aprovou" ou "rodou e achou violações atribuíveis" vira ERROR.
// Retorna { status, reason, findings }.
export function classifyUnit(unit, proc, { root, cwd, tmp }) {
  const error = (reason) => ({ status: STATUS.ERROR, reason, findings: [] })
  if (proc.aborted) return { status: STATUS.ERROR, reason: 'interrompida durante a execução', findings: [], interrupted: true }
  if (proc.spawnError) return error(`o processo não iniciou: ${proc.spawnError.code || ''} ${proc.spawnError.message}`.trim())
  if (proc.timedOut) return error(`excedeu o tempo limite de ${unit.timeoutMs} ms e foi encerrada`)
  if (proc.truncated) return error('saída acima do limite de captura; resultado não interpretável')
  if (proc.signal) return error(`terminou pelo sinal ${proc.signal} (encerramento inesperado)`)
  if (!Number.isInteger(proc.code)) return error('terminou sem código de saída')
  const { pass, violation } = unit.exitCodes
  if (!pass.includes(proc.code) && !violation.includes(proc.code)) {
    return error(`código ${proc.code} fora do contrato da ferramenta (aprovação: ${pass.join('/')}; violação: ${violation.join('/') || 'nenhum'})`)
  }

  let parsed
  try {
    parsed = unit.parse({ code: proc.code, stdout: proc.stdout, stderr: proc.stderr, root, cwd, tmp })
  } catch (e) {
    return error(`saída não interpretável pelo adaptador: ${e && e.message ? e.message : e}`)
  }
  if (!parsed || !Array.isArray(parsed.findings)) return error('o adaptador não devolveu { findings: [...] }')
  if (parsed.scanned !== undefined && !(Number.isInteger(parsed.scanned) && parsed.scanned >= 0)) {
    return error('o adaptador devolveu "scanned" inválido')
  }
  if (parsed.scanned === 0) return error('escopo vazio: a ferramenta não analisou nenhum arquivo')

  const findings = []
  for (const f of parsed.findings) {
    if (!f || !unit.rules.includes(f.rule)) {
      return error(`achado atribuído a regra não mapeada nesta unidade (${f && f.rule}); nada é descartado em silêncio`)
    }
    const file = normalizeFile(f.file, { root, cwd })
    if (!file) return error(`achado de ${f.rule} sem arquivo dentro da cópia (${f.file === undefined ? 'sem arquivo' : f.file})`)
    findings.push({
      rule: f.rule,
      file,
      detail: f.detail ? oneLine(f.detail) : '',
      line: Number.isInteger(f.line) ? f.line : null,
      column: Number.isInteger(f.column) ? f.column : null,
      message: f.message ? String(f.message).trim() : '',
    })
  }
  if (pass.includes(proc.code) && findings.length > 0) {
    return error(`código ${proc.code} indica aprovação, mas o adaptador encontrou ${findings.length} achado(s): resultado incoerente`)
  }
  if (violation.includes(proc.code) && findings.length === 0) {
    return error(`código ${proc.code} indica violação, mas nenhum achado foi atribuído a uma regra: confira a saída original`)
  }
  return findings.length ? { status: STATUS.FAIL, reason: `${findings.length} achado(s)`, findings } : { status: STATUS.PASS, reason: '', findings }
}

// Estado de cada regra a partir das unidades que a alimentam.
// Precedência (pior primeiro): ERROR > BLOCKED > NOT RUN > FAIL > PASS.
// Unidade compartilhada (Passo 11, OC-P9-03/GAP-018): uma unidade em FAIL rodou inteira e teve
// TODOS os achados atribuídos a regras conhecidas (classifyUnit); por isso uma regra dessa unidade
// sem nenhum achado próprio está aprovada (PASS), e não "FAIL — 0 violações". ERROR, BLOCKED e
// NOT RUN continuam valendo para todas as regras da unidade (nada delas foi verificado).
const RANK = [STATUS.ERROR, STATUS.BLOCKED, STATUS.NOT_RUN, STATUS.FAIL, STATUS.PASS]
export function aggregateRules(rules, selected, unitResults) {
  const sel = new Set(selected)
  return rules.map((r) => {
    if (r.units.length === 0) return { ...r, status: STATUS.NOT_IMPLEMENTED, findings: [] }
    if (!sel.has(r.id)) return { ...r, status: STATUS.SKIPPED, findings: [] }
    const results = r.units.map((id) => unitResults.get(id) || { status: STATUS.NOT_RUN, findings: [] })
    const findings = results.flatMap((u) => u.findings.filter((f) => f.rule === r.id))
    const own = results.map((u) => (u.status === STATUS.FAIL && !u.findings.some((f) => f.rule === r.id) ? STATUS.PASS : u.status))
    let status = RANK.find((s) => own.includes(s)) || STATUS.NOT_RUN
    if (status === STATUS.PASS && findings.length) status = STATUS.FAIL
    return { ...r, status, findings }
  })
}

// Lista final: uma linha por (regra, arquivo, detalhe), sem duplicatas, ordem determinística.
export function violationLines(ruleResults) {
  const seen = new Set()
  const lines = []
  const all = ruleResults.flatMap((r) => r.findings)
  all.sort((a, b) => compareRuleIds(a.rule, b.rule) || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0) || (a.detail < b.detail ? -1 : a.detail > b.detail ? 1 : 0))
  for (const f of all) {
    const line = `${f.rule} ${f.file}${f.detail ? ` ${f.detail}` : ''}`
    if (!seen.has(line)) {
      seen.add(line)
      lines.push(line)
    }
  }
  return lines
}

// Resultado agregado e código de saída. Nunca há sucesso sem que TODAS as regras do escopo
// tenham sido executadas e aprovadas; uma aprovação não compensa outra regra.
//   APROVADO      todas as regras do escopo PASS                       → 0
//   REPROVADO     só violações (todas as regras do escopo verificadas)   → 1
//   INCOMPLETO    alguma regra do escopo NOT IMPLEMENTED                 → 2
//   ERRO          alguma ERROR/BLOCKED/NOT RUN (regra não verificada)    → 2
//   INTERROMPIDO  sinal recebido                                         → 130 (SIGINT) / 143 (SIGTERM)
// Catálogo inválido e uso incorreto também saem com 2, antes de executar (engine.mjs).
export function overallResult(ruleResults, selected, { interruptedBy = null } = {}) {
  const sel = new Set(selected)
  const scoped = ruleResults.filter((r) => sel.has(r.id))
  const count = (s) => scoped.filter((r) => r.status === s).length
  const c = {
    expected: scoped.length,
    pass: count(STATUS.PASS),
    fail: count(STATUS.FAIL),
    error: count(STATUS.ERROR),
    blocked: count(STATUS.BLOCKED),
    notImplemented: count(STATUS.NOT_IMPLEMENTED),
    notRun: count(STATUS.NOT_RUN),
    skipped: ruleResults.filter((r) => r.status === STATUS.SKIPPED).length,
  }
  if (interruptedBy) {
    return { verdict: 'INTERROMPIDO', exitCode: interruptedBy === 'SIGTERM' ? EXIT.INTERRUPTED_SIGTERM : EXIT.INTERRUPTED_SIGINT, counts: c }
  }
  if (scoped.length === 0) return { verdict: 'ERRO', exitCode: EXIT.INCOMPLETE, counts: c, why: 'nenhuma regra no escopo' }
  if (c.error + c.blocked + c.notRun > 0) return { verdict: 'ERRO', exitCode: EXIT.INCOMPLETE, counts: c }
  if (c.notImplemented > 0) return { verdict: 'INCOMPLETO', exitCode: EXIT.INCOMPLETE, counts: c }
  if (c.fail > 0) return { verdict: 'REPROVADO', exitCode: EXIT.VIOLATION, counts: c }
  if (c.pass === scoped.length) return { verdict: 'APROVADO', exitCode: EXIT.OK, counts: c }
  return { verdict: 'ERRO', exitCode: EXIT.INCOMPLETE, counts: c, why: 'estado não reconhecido' }
}
