// Orquestração (Entrypoint lógico + Execution Planner + Preflight).
// Fluxo: contexto → catálogo → validação → plano → [preflight → processo → classificação]
//        por unidade, em sequência e sem parar na primeira falha → consolidação → código.
// Documentação: docs/gates/01-executor-implementation.md.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { OFFICIAL_RULES, planRun, validateCatalog } from './catalog.mjs'
import { runProcess } from './process.mjs'
import * as report from './report.mjs'
import { EXIT, STATUS, aggregateRules, classifyUnit, overallResult, violationLines } from './results.mjs'
import { expandArgs, resolveTool } from './tools.mjs'

export const USAGE = `Uso: npm run gates [-- opções]
       node harness/gates/run.mjs [opções]

Sem opções: execução INTEGRAL (todas as regras do catálogo; é o comando do kit e do avaliador).
  --only G1,G2   execução PARCIAL só das regras indicadas (nunca vale como validação integral)
  --list         mostra o catálogo (regras, estado e unidades) e valida; não executa nada
  --help         esta ajuda

Códigos: 0 aprovado · 1 violações · 2 incompleto, erro operacional, catálogo inválido ou uso
incorreto · 130/143 interrompido. Detalhes: docs/gates/04-result-and-exit-code-policy.md`

export function parseArgs(argv) {
  const opts = { list: false, help: false, only: null }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--list') opts.list = true
    else if (a === '--help' || a === '-h') opts.help = true
    else if (a === '--only' || a.startsWith('--only=')) {
      const v = a === '--only' ? argv[++i] : a.slice('--only='.length)
      if (opts.only) return { error: '--only informado mais de uma vez' }
      const ids = (v || '').split(',').map((s) => s.trim()).filter(Boolean)
      if (ids.length === 0) return { error: '--only exige ao menos um ID de regra (ex.: --only G1,G2)' }
      opts.only = ids
    } else return { error: `opção desconhecida: ${a}` }
  }
  if (opts.list && opts.only) return { error: '--list não se combina com --only' }
  return { opts }
}

// Executa os gates. Devolve o código de saída; não chama process.exit (testável).
//   ctx      — resultado de resolveContext() (ou equivalente controlado nos testes)
//   catalog  — { rules, units } (registry.mjs em produção)
//   official — conjunto de regras que não pode faltar (OFFICIAL_RULES em produção)
//   signal   — AbortSignal; reason "SIGINT"/"SIGTERM" quando o usuário interrompe
export async function runGates({ ctx, catalog, official = OFFICIAL_RULES, requiredUnits = null, argv = [], signal, write = (l) => process.stdout.write(`${l}\n`), env = process.env }) {
  const parsed = parseArgs(argv)
  if (parsed.error) {
    write(`ERRO [uso]: ${parsed.error}`)
    write(USAGE)
    return EXIT.INCOMPLETE
  }
  const { opts } = parsed
  if (opts.help) {
    write(USAGE)
    return EXIT.OK
  }
  const scopeText = opts.list ? 'listagem do catálogo (nada é executado)' : opts.only ? `PARCIAL: ${opts.only.join(', ')} (não é a validação integral)` : 'integral (todas as regras do catálogo)'
  report.header(write, ctx, scopeText)
  if (ctx.errors && ctx.errors.length) {
    write('')
    for (const e of ctx.errors) write(`ERRO [contexto]: ${e}`)
    write('  Como resolver .. rode o comando dentro de uma cópia (clone ou worktree) do Balcão: npm run gates')
    return EXIT.INCOMPLETE
  }

  const valid = validateCatalog(catalog, { root: ctx.root, official, requiredUnits })
  if (valid.errors.length) {
    report.catalogErrors(write, valid.errors)
    return EXIT.INCOMPLETE
  }
  const { rules, units } = valid
  if (opts.list) {
    report.listCatalog(write, valid, official)
    write('')
    write('Catálogo válido.')
    return EXIT.OK
  }

  const plan = planRun(valid, opts.only)
  if (plan.errors.length) {
    for (const e of plan.errors) write(`ERRO [uso]: ${e}`)
    return EXIT.INCOMPLETE
  }

  // Diretório temporário exclusivo desta execução (nunca um nome fixo; nunca dentro do
  // working tree). Cada unidade recebe uma subpasta, oferecida como {tmp}.
  const runTmp = fs.mkdtempSync(path.join(os.tmpdir(), `balcao-gates-${ctx.instanceId}-`))
  const childEnv = toolEnv(env)
  const unitResults = new Map()
  let tmpNote = ''
  try {
    write('')
    write('-- Execução --')
    if (plan.units.length === 0) write('(nenhuma unidade de execução no escopo: não há o que rodar)')
    for (const unit of plan.units) {
      if (signal && signal.aborted) {
        unitResults.set(unit.id, { status: STATUS.NOT_RUN, reason: 'não iniciada: execução interrompida', findings: [] })
        report.unitLine(write, unit, unitResults.get(unit.id))
        continue
      }
      try {
        unitResults.set(unit.id, await runUnit(unit, { root: ctx.root, runTmp, env: childEnv, signal, write }))
      } catch (e) {
        // Falha inesperada do próprio executor nesta unidade: ERROR, as demais continuam.
        unitResults.set(unit.id, { status: STATUS.ERROR, reason: `erro interno do executor: ${e && e.message ? e.message : e}`, findings: [] })
      }
      report.unitLine(write, unit, unitResults.get(unit.id))
    }
  } finally {
    try {
      fs.rmSync(runTmp, { recursive: true, force: true })
      tmpNote = `${runTmp} (removido)`
    } catch (e) {
      tmpNote = `${runTmp} (NÃO removido: ${e.message})`
    }
  }

  const interruptedBy = signal && signal.aborted ? String(signal.reason || 'SIGINT') : null
  const ruleResults = aggregateRules(rules, plan.selected, unitResults)
  const overall = overallResult(ruleResults, plan.selected, { interruptedBy })
  const violations = violationLines(ruleResults.filter((r) => plan.selected.includes(r.id)))
  const rulesById = new Map(rules.map((r) => [r.id, r]))

  report.diagnostics(write, plan.units, unitResults, rulesById)
  report.rulesTable(write, ruleResults)
  report.summary(write, { rules, units, official, plan, unitResults, overall, violations, tmpNote })
  report.violationList(write, violations, overall)
  return overall.exitCode
}

// Ambiente das ferramentas (Passo 15, DEF-ADV-09): o do usuário, sem as variáveis que mudam o
// comportamento ou a SAÍDA das ferramentas dos gates (TIMING faz o ESLint imprimir uma tabela no
// stdout e a verificação de integridade virava ERROR; ESLINT_FLAGS/ESLINT_USE_FLAT_CONFIG mudam como
// o ESLint lê a configuração). A configuração dos gates vem só dos arquivos versionados.
// NODE_OPTIONS NÃO é removido: o próprio executor já roda com ele (fronteira de confiança, ver
// docs/adversarial-validation/17).
export const TOOL_ENV_DENY = /^(TIMING|ESLINT_[A-Z_]+|DEBUG|DEPCRUISE_[A-Z_]+|KNIP_[A-Z_]+|VITEST_[A-Z_]+|TSC_[A-Z_]+)$/
export function toolEnv(env) {
  const out = {}
  for (const [k, v] of Object.entries(env)) if (!TOOL_ENV_DENY.test(k)) out[k] = v
  return { ...out, NO_COLOR: '1', FORCE_COLOR: '0' }
}

// Ponto de entrada de processo: tratamento de sinais e de saída fechada, código de saída.
// Usado por run.mjs (catálogo oficial) e pelo CLI de testes (catálogos controlados).
export async function runCli({ ctx, catalog, official, requiredUnits = null }) {
  // Saída fechada antes do fim (ex.: `npm run gates | head`) não vira exceção nem sucesso.
  process.stdout.on('error', (e) => {
    if (e.code !== 'EPIPE') throw e
  })
  // Interrupção: encerra as ferramentas desta execução (e só elas), conclui o relatório com o
  // que já foi produzido e sai com 130 (SIGINT) ou 143 (SIGTERM). Um segundo sinal encerra já.
  const controller = new AbortController()
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => {
      if (controller.signal.aborted) process.exit(sig === 'SIGTERM' ? EXIT.INTERRUPTED_SIGTERM : EXIT.INTERRUPTED_SIGINT)
      controller.abort(sig)
    })
  }
  try {
    process.exitCode = await runGates({ ctx, catalog, official, requiredUnits, argv: process.argv.slice(2), signal: controller.signal })
  } catch (e) {
    // Erro interno fora de uma unidade: nunca 0 nem 1 (que significaria "violações").
    process.stdout.write(`\nERRO [interno]: ${e && e.stack ? e.stack : e}\nResultado: ERRO (código ${EXIT.INCOMPLETE})\n`)
    process.exitCode = EXIT.INCOMPLETE
  }
}

async function runUnit(unit, { root, runTmp, env, signal, write }) {
  const tool = resolveTool(unit.tool, root)
  if (!tool.ok) return { status: STATUS.BLOCKED, reason: tool.reason, fix: tool.fix, findings: [] }
  write(`[${unit.id}] executando: ${tool.label} (cwd ${unit.cwd}, regras ${unit.rules.join(', ')})`)
  const tmp = path.join(runTmp, unit.id)
  fs.mkdirSync(tmp)
  const cwd = path.resolve(root, unit.cwd)
  const args = expandArgs(unit.args, { tmp, root })
  const proc = await runProcess({ file: process.execPath, args: [tool.file, ...args], cwd, env, timeoutMs: unit.timeoutMs, signal })
  const cls = classifyUnit(unit, proc, { root, cwd, tmp })
  return {
    ...cls,
    ran: !proc.spawnError,
    toolLabel: tool.label,
    argv: args,
    code: proc.code,
    signal: proc.signal,
    durationMs: proc.durationMs,
    stdout: proc.stdout,
    stderr: proc.stderr,
  }
}
