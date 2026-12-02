// Comunicação dos resultados (Reporter). Documentação: docs/gates/04-result-and-exit-code-policy.md §4.
//
// Restrições de formato vindas do kit-gates/verificar.sh e do enunciado:
//   - a seção "Violações" é a ÚLTIMA e tem uma linha por violação: "<ID> <arquivo> [detalhe]";
//   - fora dessa lista, nenhuma linha do executor junta um ID de regra e um caminho de arquivo
//     analisado (o kit procura o ID e o arquivo na mesma linha e conta as regras citadas);
//   - sem cores (o kit remove ANSI, mas agentes e logs leem melhor texto puro).
import { STATUS } from './results.mjs'
import { OWN_RULE_RE } from './catalog.mjs'

const pad = (s, n) => (s.length >= n ? s : s + ' '.repeat(n - s.length))
const secs = (ms) => `${(ms / 1000).toFixed(1)}s`

export function header(write, ctx, scopeText) {
  write('== Gates do Balcão ==')
  write(`Cópia ....... ${ctx.instanceId}  (${ctx.root})`)
  write(`Escopo ...... ${scopeText}`)
  for (const w of ctx.warnings || []) write(`AVISO: ${w}`)
}

export function catalogErrors(write, errors) {
  write('')
  write(`ERRO [catálogo]: o catálogo de gates é inválido (${errors.length} problema(s)); nada foi executado.`)
  for (const e of errors) write(`  - ${e}`)
  write('  Como resolver .. corrija harness/gates/registry.mjs (contrato em docs/gates/02-gate-execution-contract.md)')
}

// Regra própria = ID B<n> (OWN_RULE_RE), exigida ou não; "oficiais" = as demais.
const isOwn = (id) => OWN_RULE_RE.test(id)

export function listCatalog(write, { rules, units }, official) {
  const own = rules.filter((r) => isOwn(r.id)).length
  const ownRequired = official.filter(isOwn).length
  write(`Catálogo .... ${rules.length} regra(s) (${rules.length - own} oficiais, ${own} próprias${ownRequired ? `, ${ownRequired} próprias obrigatórias` : ''}) · ${units.length} unidade(s) de execução`)
  write('')
  write('-- Regras --')
  for (const r of rules) {
    const state = r.units.length ? `implementada por ${r.units.join(', ')}` : `pendente${r.planned ? ` (previsto: ${r.planned})` : ''}`
    write(`[${r.id}] ${r.title}`)
    write(`    ${state} · ${r.spec}`)
  }
  write('')
  write('-- Unidades de execução --')
  if (units.length === 0) write('(nenhuma unidade registrada)')
  for (const u of units) {
    const tool = u.tool.script ? `node ${u.tool.script}` : `${u.tool.package}/${u.tool.bin} (${u.tool.from})`
    write(`[${u.id}] ${tool} ${u.args.join(' ')} · cwd ${u.cwd} · timeout ${u.timeoutMs} ms · regras ${u.rules.join(', ')}`)
  }
}

export function unitLine(write, unit, res) {
  const extra = res.status === STATUS.PASS ? '' : ` — ${res.reason}`
  const dur = res.durationMs !== undefined ? ` ${secs(res.durationMs)}` : ''
  write(`[${unit.id}] ${res.status}${dur}${extra}`)
}

// Diagnóstico individual de cada unidade que não aprovou. A saída original da ferramenta
// é preservada: no FAIL, os achados com a mensagem da ferramenta e o stderr; no ERROR e no
// BLOCKED, a saída completa (stdout e stderr) e a ação sugerida.
export function diagnostics(write, units, unitResults, rulesById) {
  const bad = units.filter((u) => {
    const r = unitResults.get(u.id)
    return r && r.status !== STATUS.PASS && r.status !== STATUS.NOT_RUN
  })
  if (bad.length === 0) return
  write('')
  write('-- Diagnósticos --')
  for (const u of bad) {
    const r = unitResults.get(u.id)
    write('')
    write(`[${u.id}] ${r.status}`)
    write(`  Ferramenta ... ${r.toolLabel || '(não resolvida)'}`)
    write(`  Diretório .... ${u.cwd}`)
    if (r.argv) write(`  Argumentos ... ${r.argv.join(' ')}`)
    write(`  Código ....... ${r.code === undefined || r.code === null ? '-' : r.code}${r.signal ? ` (sinal ${r.signal})` : ''}`)
    if (r.durationMs !== undefined) write(`  Duração ...... ${secs(r.durationMs)}`)
    write(`  Causa ........ ${r.reason}`)
    if (r.fix) write(`  Como resolver  ${r.fix}`)
    write(`  Orientação ... ${u.rules.map((id) => rulesById.get(id).spec).join(' · ')}`)
    if (r.status === STATUS.FAIL) {
      const byRule = new Map()
      for (const f of r.findings) {
        if (!byRule.has(f.rule)) byRule.set(f.rule, [])
        byRule.get(f.rule).push(f)
      }
      for (const [rule, list] of byRule) {
        write(`  Achados da regra ${rule}: ${list.length}`)
        for (const f of list) {
          const loc = `${f.file}${f.line ? `:${f.line}${f.column ? `:${f.column}` : ''}` : ''}`
          write(`    ${loc}${f.message ? `  ${f.message.split('\n')[0]}` : ''}`)
        }
      }
      if (r.stderr && r.stderr.trim()) block(write, 'stderr original', r.stderr)
    } else if (r.status === STATUS.ERROR) {
      if (r.stdout && r.stdout.trim()) block(write, 'stdout original', r.stdout)
      if (r.stderr && r.stderr.trim()) block(write, 'stderr original', r.stderr)
      if (r.stdout !== undefined && !(r.stdout || '').trim() && !(r.stderr || '').trim()) write('  (a ferramenta não produziu saída; ausência de saída nunca conta como aprovação)')
    }
  }
}

function block(write, title, text) {
  write(`  --- ${title} ---`)
  for (const l of text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n')) write(`  | ${l}`)
  write(`  --- fim ---`)
}

export function rulesTable(write, ruleResults) {
  write('')
  write('-- Regras --')
  const w = Math.max(...ruleResults.map((r) => r.id.length)) + 2
  for (const r of ruleResults) {
    let note = ''
    if (r.status === STATUS.NOT_IMPLEMENTED) note = `previsto: ${r.planned || 'a definir'}`
    else if (r.status === STATUS.FAIL) note = `${r.findings.length} violação(ões)`
    else if (r.status === STATUS.SKIPPED) note = 'fora da seleção desta execução parcial'
    else if (r.status !== STATUS.PASS) note = `não verificada (unidades: ${r.units.join(', ')})`
    write(`${pad(`[${r.id}]`, w + 1)} ${pad(r.status, 15)} ${r.title}${note ? ` — ${note}` : ''}`)
  }
}

export function summary(write, { rules, units, official, plan, unitResults, overall, violations, tmpNote }) {
  const c = overall.counts
  const ran = [...unitResults.values()].filter((u) => u.ran).length
  const implemented = rules.filter((r) => r.units.length > 0).length
  const own = rules.filter((r) => isOwn(r.id)).length
  const ownRequired = official.filter(isOwn)
  write('')
  write('-- Resumo --')
  write(`  Regras oficiais exigidas (G1–G10) ....... ${official.length - ownRequired.length}`)
  if (ownRequired.length) write(`  Regras próprias exigidas ................ ${ownRequired.length} (${ownRequired.join(', ')})`)
  write(`  Regras registradas no catálogo .......... ${rules.length} (próprias: ${own})`)
  write(`  Regras implementadas .................... ${implemented}`)
  write(`  Regras no escopo desta execução ......... ${c.expected}`)
  write(`  Unidades executadas ..................... ${ran} de ${plan.units.length} planejada(s) (${units.length} no catálogo)`)
  write(`  Aprovadas (PASS) ........................ ${c.pass}`)
  write(`  Reprovadas (FAIL) ....................... ${c.fail}`)
  write(`  Erros operacionais (ERROR) .............. ${c.error}`)
  write(`  Bloqueadas (BLOCKED) .................... ${c.blocked}`)
  write(`  Pendentes (NOT IMPLEMENTED) ............. ${c.notImplemented}`)
  write(`  Não executadas (NOT RUN) ................ ${c.notRun}`)
  write(`  Omitidas pela seleção (SKIPPED) ......... ${c.skipped}`)
  write(`  Violações listadas ...................... ${violations.length}`)
  if (tmpNote) write(`  Temporários ............................. ${tmpNote}`)
  write('')
  const label = plan.scope === 'integral' ? 'Resultado integral' : 'Resultado PARCIAL'
  const why = {
    APROVADO: plan.scope === 'integral' ? 'todas as regras do catálogo foram executadas e aprovadas' : `regras selecionadas aprovadas (${plan.selected.join(', ')}); NÃO é a validação integral`,
    REPROVADO: 'violações detectadas',
    INCOMPLETO: `${c.notImplemented} regra(s) obrigatória(s) sem implementação; nenhuma aprovação é possível enquanto houver regra pendente`,
    ERRO: overall.why || 'há regra(s) que não puderam ser verificadas (ERROR/BLOCKED/NOT RUN); veja os diagnósticos',
    INTERROMPIDO: 'execução interrompida; as regras não concluídas não foram verificadas',
  }[overall.verdict]
  write(`${label}: ${overall.verdict} — ${why} (código ${overall.exitCode})`)
}

export function violationList(write, violations, overall) {
  write('')
  write(`-- Violações (${violations.length}) --`)
  if (violations.length === 0 && overall.verdict !== 'APROVADO') {
    write('(nenhuma violação listada pelas regras que rodaram; isto NÃO é aprovação, veja o resultado acima)')
  }
  for (const l of violations) write(l)
}
