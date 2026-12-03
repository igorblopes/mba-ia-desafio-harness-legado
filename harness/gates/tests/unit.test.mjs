// Testes unitários dos componentes do executor (docs/gates/05-executor-validation.md §2).
// Testam a ORQUESTRAÇÃO com entradas controladas; não testam nenhuma regra G1..G10.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, test } from 'node:test'
import { OFFICIAL_RULES, REQUIRED_OWN_RULES, REQUIRED_RULES, REQUIRED_UNITS, compareRuleIds, planRun, validateCatalog } from '../lib/catalog.mjs'
import { resolveContext } from '../lib/context.mjs'
import { parseArgs } from '../lib/engine.mjs'
import { runProcess } from '../lib/process.mjs'
import { STATUS, aggregateRules, classifyUnit, normalizeFile, overallResult, violationLines } from '../lib/results.mjs'
import { expandArgs, resolveTool } from '../lib/tools.mjs'
import * as registry from '../registry.mjs'
import { alive, makeRoot, repoRoot, rule, unit } from './helpers.mjs'
import { parseLines } from './fixtures/adapter.mjs'

const root = makeRoot('gates unit ')
const withParse = (u) => ({ ...u, parse: parseLines })
const catalog = (rules, units) => ({ rules, units: units.map(withParse) })
const errorsOf = (cat, official = ['X1', 'X2']) => validateCatalog(cat, { root, official }).errors

describe('contexto (Context Resolver)', () => {
  test('EXEC-001 resolve a raiz da cópia pelo próprio script, conferida pelo Git', () => {
    const ctx = resolveContext({ cwd: os.tmpdir() })
    assert.equal(ctx.root, repoRoot)
    assert.deepEqual(ctx.errors, [])
    assert.match(ctx.instanceId, /^[a-z0-9-]+-[0-9a-f]{8}$/)
    assert.equal(ctx.cwdInside, false)
    assert.ok(ctx.warnings.some((w) => w.includes('fora desta cópia')))
  })
  test('cwd dentro da cópia não gera aviso; BALCAO_INSTANCE inválido vira aviso, não erro', () => {
    const ctx = resolveContext({ cwd: path.join(repoRoot, 'api'), env: { BALCAO_INSTANCE: 'INVÁLIDO!' } })
    assert.equal(ctx.cwdInside, true)
    assert.deepEqual(ctx.errors, [])
    assert.equal(ctx.warnings.length, 1)
  })
})

describe('catálogo (Gate Registry + validação)', () => {
  test('EXEC-002 catálogo válido é aceito e normalizado', () => {
    const v = validateCatalog(catalog([rule('X1'), rule('X2')], [unit('u1', ['X1']), unit('u2', ['X2'])]), { root, official: ['X1', 'X2'] })
    assert.deepEqual(v.errors, [])
    assert.equal(v.units[0].timeoutMs, 300_000)
    assert.deepEqual(v.units[0].exitCodes, { pass: [0], violation: [1] })
    assert.deepEqual(v.rules[0].units, ['u1'])
  })
  test('EXEC-003 catálogo vazio é inválido (e reporta as regras oficiais ausentes)', () => {
    const e = errorsOf({ rules: [], units: [] })
    assert.ok(e.some((x) => x.includes('catálogo vazio')))
    assert.ok(e.some((x) => x.includes('X1 ausente')))
    assert.ok(errorsOf(null).length > 0)
    assert.ok(errorsOf({ rules: [] }).length > 0)
  })
  test('EXEC-004 IDs duplicados (regra e unidade) são erro de configuração', () => {
    const e = errorsOf(catalog([rule('X1'), rule('X1'), rule('X2')], [unit('u1', ['X1']), unit('u1', ['X2'])]))
    assert.ok(e.some((x) => x.startsWith('[configuração]') && x.includes('(X1): id duplicado')))
    assert.ok(e.some((x) => x.includes('(u1): id duplicado')))
  })
  test('EXEC-005 regra oficial ausente é omissão, mesmo com o restante válido', () => {
    const e = errorsOf(catalog([rule('X1')], [unit('u1', ['X1'])]))
    assert.deepEqual(e, ['[omissão] regra obrigatória X2 ausente do catálogo (o enunciado exige X1, X2)'])
  })
  test('estado incoerente: "implemented" sem unidade e "pending" com unidade', () => {
    const e = errorsOf(catalog([rule('X1'), rule('X2', { status: 'pending' })], [unit('u2', ['X2'])]))
    assert.ok(e.some((x) => x.startsWith('[estado] X1')))
    assert.ok(e.some((x) => x.startsWith('[estado] X2')))
  })
  test('não existe campo para desligar regra: campos desconhecidos são rejeitados', () => {
    const e = errorsOf(catalog([rule('X1', { enabled: false }), rule('X2')], [unit('u1', ['X1'], [], { skip: true }), unit('u2', ['X2'])]))
    assert.ok(e.some((x) => x.includes('campo desconhecido "enabled"')))
    assert.ok(e.some((x) => x.includes('campo desconhecido "skip"')))
  })
  test('referências inválidas: regra inexistente, spec ausente, script ausente, cwd inexistente, requires ausente', () => {
    const e = errorsOf(
      catalog(
        [rule('X1', { spec: 'docs/nao-existe.md' }), rule('X2')],
        [
          unit('u1', ['X1', 'X9']),
          unit('u2', ['X2'], [], { tool: { script: 'tools/nao-existe.mjs' } }),
          unit('u3', ['X2'], [], { cwd: 'nao-existe' }),
          unit('u4', ['X2'], [], { requires: ['config/ausente.json'] }),
          unit('u5', ['X2'], [], { cwd: '../fora' }),
        ],
      ),
    )
    for (const frag of ['especificação docs/nao-existe.md', 'regra X9', 'script tools/nao-existe.mjs', 'diretório de execução nao-existe', 'configuração exigida config/ausente.json', '"cwd" deve ser uma pasta relativa']) {
      assert.ok(e.some((x) => x.includes(frag)), `esperava erro contendo: ${frag}\n${e.join('\n')}`)
    }
  })
  test('comandos inválidos: args não-texto, marcador desconhecido, tool incompleta, exitCodes e timeout inválidos, parse ausente', () => {
    const e = errorsOf({
      rules: [rule('X1'), rule('X2')],
      units: [
        withParse(unit('u1', ['X1'], ['ok', 3])),
        withParse(unit('u2', ['X2'], ['{shell}'])),
        withParse(unit('u3', ['X2'], [], { tool: { package: 'fake-tool' } })),
        withParse(unit('u4', ['X2'], [], { exitCodes: { pass: [0], violation: [0] } })),
        withParse(unit('u5', ['X2'], [], { timeoutMs: 0 })),
        { id: 'u6', rules: ['X2'], tool: { script: 'tools/emit.mjs' } },
      ],
    })
    for (const frag of ['"args" deve ser uma lista de textos', 'marcador {shell}', 'tool precisa de', 'ao mesmo tempo aprovação e violação', '"timeoutMs"', '"parse"']) {
      assert.ok(e.some((x) => x.includes(frag)), `esperava erro contendo: ${frag}\n${e.join('\n')}`)
    }
  })
  test('IDs de regra fora do contrato (G11, minúsculas) são rejeitados; B<n> é aceito como regra própria', () => {
    const e = errorsOf(catalog([rule('X1'), rule('X2'), rule('G11'), rule('b1'), rule('B99', { status: 'pending' })], [unit('u1', ['X1']), unit('u2', ['X2'])]))
    assert.equal(e.filter((x) => x.includes('id inválido')).length, 2)
    assert.ok(!e.some((x) => x.includes('B99')))
  })
  test('EXEC-029 catálogo OFICIAL: G1..G10 e B1..B3 registradas e IMPLEMENTADAS por unidades reais (Passos 8 e 11)', () => {
    assert.deepEqual(REQUIRED_RULES, [...OFFICIAL_RULES, 'B1', 'B2', 'B3'])
    const v = validateCatalog({ rules: registry.rules, units: registry.units }, { root: repoRoot, official: REQUIRED_RULES })
    assert.deepEqual(v.errors, [])
    assert.deepEqual(v.rules.map((r) => r.id), REQUIRED_RULES)
    assert.ok(v.rules.every((r) => r.status === 'implemented' && r.units.length > 0), 'toda regra oficial precisa de ao menos uma unidade')
    // Nenhuma unidade fictícia: ou é uma ferramenta instalada (package/bin) ou um script versionado
    // do próprio harness (harness/gates/checks/); nunca as ferramentas de teste do Passo 7.
    for (const u of v.units) {
      if (u.tool.script) assert.match(u.tool.script, /^harness\/gates\/checks\/[a-z-]+\.mjs$/, u.id)
      else assert.ok(['typescript', 'eslint', 'vitest', 'knip'].includes(u.tool.package), `${u.id}: ${u.tool.package}`)
      assert.ok(!JSON.stringify(u.args).includes('--fix'), `${u.id} não pode corrigir código`)
    }
  })
  test('EXEC-031 completude das regras próprias (Passo 11): tirar B1..B3 do catálogo oficial ou deixá-las pending nunca aprova', () => {
    for (const id of REQUIRED_OWN_RULES) {
      const rules = registry.rules.filter((r) => r.id !== id)
      const units = registry.units.map((u) => ({ ...u, rules: u.rules.filter((x) => x !== id) }))
      const e = validateCatalog({ rules, units }, { root: repoRoot, official: REQUIRED_RULES }).errors
      assert.ok(e.some((x) => x.startsWith('[omissão]') && x.includes(`regra própria obrigatória ${id} ausente`)), `${id}: ${e.join(' | ')}`)
      // Declarada mas sem unidade (pending): catálogo válido, porém a regra fica NOT IMPLEMENTED
      // e o resultado integral é INCOMPLETO (código 2), nunca APROVADO.
      const pend = validateCatalog({ rules: registry.rules.map((r) => (r.id === id ? { ...r, status: 'pending' } : r)), units }, { root: repoRoot, official: REQUIRED_RULES })
      assert.deepEqual(pend.errors, [])
      const rr = aggregateRules(pend.rules, pend.rules.map((r) => r.id), new Map(pend.units.map((u) => [u.id, { status: STATUS.PASS, findings: [] }])))
      assert.deepEqual([overallResult(rr, REQUIRED_RULES).verdict, overallResult(rr, REQUIRED_RULES).exitCode], ['INCOMPLETO', 2])
    }
  })
  test('EXEC-033 unidades obrigatórias (Passo 15, DEF-ADV-08): o catálogo oficial confere; remover ou alterar uma unidade nunca aprova', () => {
    const opts = { root: repoRoot, official: REQUIRED_RULES, requiredUnits: REQUIRED_UNITS }
    assert.deepEqual(validateCatalog({ rules: registry.rules, units: registry.units }, opts).errors, [])
    for (const id of Object.keys(REQUIRED_UNITS)) {
      const e = validateCatalog({ rules: registry.rules, units: registry.units.filter((u) => u.id !== id) }, opts).errors
      assert.ok(e.some((x) => x.startsWith('[omissão]') && x.includes(`unidade obrigatória ${id} ausente`)), `${id}: ${e.join(' | ')}`)
    }
    // Mesma unidade, escopo reduzido (ex.: tsc-web rodando na api, ESLint sem web/): erro de configuração.
    const mut = (id, f) => registry.units.map((u) => (u.id === id ? f(u) : u))
    for (const units of [mut('tsc-web', (u) => ({ ...u, cwd: 'api' })), mut('eslint', (u) => ({ ...u, args: u.args.filter((a) => a !== 'web') })), mut('knip-tags', (u) => ({ ...u, rules: [] }))]) {
      const e = validateCatalog({ rules: registry.rules, units }, opts).errors
      assert.ok(e.some((x) => x.startsWith('[configuração]') && x.includes('unidade obrigatória')), e.join(' | '))
    }
  })
  test('ordem natural dos IDs e não limitada a dez regras', () => {
    assert.deepEqual(['G10', 'B2', 'G2', 'B10', 'G1'].sort(compareRuleIds), ['G1', 'G2', 'G10', 'B2', 'B10'])
    const many = Array.from({ length: 15 }, (_, i) => `X${i + 1}`)
    for (const id of many) fs.writeFileSync(path.join(root, 'docs', `${id}.md`), '#\n')
    const v = validateCatalog(catalog(many.map((id) => rule(id)), [unit('u', many)]), { root, official: many })
    assert.deepEqual(v.errors, [])
    assert.equal(v.rules.length, 15)
  })
})

describe('planejamento (Execution Planner)', () => {
  const v = validateCatalog(catalog([rule('X1'), rule('X2'), rule('X3')], [unit('u1', ['X1']), unit('u23', ['X2', 'X3'])]), { root, official: ['X1', 'X2', 'X3'] })
  test('integral: todas as regras e unidades, na ordem do catálogo', () => {
    const p = planRun(v, null)
    assert.equal(p.scope, 'integral')
    assert.deepEqual(p.selected, ['X1', 'X2', 'X3'])
    assert.deepEqual(p.units.map((u) => u.id), ['u1', 'u23'])
  })
  test('parcial: só as unidades que alimentam as regras escolhidas', () => {
    const p = planRun(v, ['X3'])
    assert.equal(p.scope, 'parcial')
    assert.deepEqual(p.units.map((u) => u.id), ['u23'])
  })
  test('EXEC-020 ID desconhecido em --only é erro de uso', () => {
    assert.match(planRun(v, ['X1', 'G42']).errors[0], /G42/)
  })
  test('argumentos: opções desconhecidas, --only vazio ou repetido e --list com --only são rejeitados', () => {
    assert.ok(parseArgs(['--catalog', 'x']).error)
    assert.ok(parseArgs(['--only']).error)
    assert.ok(parseArgs(['--only', ',']).error)
    assert.ok(parseArgs(['--only', 'X1', '--only', 'X2']).error)
    assert.ok(parseArgs(['--list', '--only', 'X1']).error)
    assert.deepEqual(parseArgs(['--only=X1, X2']).opts.only, ['X1', 'X2'])
    assert.ok(parseArgs(['positional']).error)
  })
})

describe('resolução de ferramentas', () => {
  test('EXEC-007 pacote local resolvido pelo campo "bin", dentro da cópia, com versão', () => {
    const t = resolveTool({ package: 'fake-tool', bin: 'fake-tool', from: '.' }, root)
    assert.equal(t.ok, true)
    assert.equal(t.file, path.join(root, 'node_modules', 'fake-tool', 'bin', 'fake.mjs'))
    assert.match(t.label, /fake-tool@1\.2\.3/)
  })
  test('EXEC-008 pacote não instalado é bloqueio com ação sugerida (sem PATH, sem npx)', () => {
    const t = resolveTool({ package: 'typescript', bin: 'tsc', from: '.' }, root)
    assert.equal(t.ok, false)
    assert.match(t.reason, /não instalada em node_modules/)
    assert.match(t.fix, /npm run up/)
  })
  test('bin inexistente no pacote é recusado', () => {
    assert.equal(resolveTool({ package: 'fake-tool', bin: 'outro', from: '.' }, root).ok, false)
  })
  test('pacote que aponta para fora da cópia (link simbólico para outra cópia) é recusado', () => {
    const other = makeRoot('gates outra copia ')
    fs.symlinkSync(path.join(other, 'node_modules', 'fake-tool'), path.join(root, 'node_modules', 'linked-tool'), 'dir')
    const t = resolveTool({ package: 'linked-tool', bin: 'fake-tool', from: '.' }, root)
    assert.equal(t.ok, false)
    assert.match(t.reason, /fora da cópia/)
  })
  test('marcadores {tmp} e {root} sem shell', () => {
    assert.deepEqual(expandArgs(['--out={tmp}/r.json', '{root}', 'a b; rm -rf /'], { tmp: '/t', root: '/r' }), ['--out=/t/r.json', '/r', 'a b; rm -rf /'])
  })
})

describe('execução de subprocessos (Process Runner)', () => {
  const emit = path.join(root, 'tools', 'emit.mjs')
  const run = (args, extra = {}) => runProcess({ file: process.execPath, args: [emit, ...args], cwd: root, env: process.env, timeoutMs: 20_000, ...extra })
  test('preserva stdout, stderr, código e diretório de execução', async () => {
    const r = await run(['--stdout', 'saída', '--stderr', 'erro', '--cwd', '--exit', '7'], { cwd: path.join(root, 'src', 'sub dir') })
    assert.equal(r.code, 7)
    assert.match(r.stdout, /saída/)
    assert.match(r.stderr, /erro/)
    assert.match(r.stdout, new RegExp(`CWD ${path.join(root, 'src', 'sub dir').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
  })
  test('falha de inicialização do processo é devolvida, não vira sucesso', async () => {
    const r = await runProcess({ file: path.join(root, 'nao-existe'), args: [], cwd: root, env: process.env })
    assert.ok(r.spawnError)
    assert.equal(r.code, null)
  })
  test('timeout encerra o grupo inteiro (inclusive netos)', async () => {
    const r = await run(['--grandchild', '--sleep', '30000'], { timeoutMs: 500 })
    assert.equal(r.timedOut, true)
    const gpid = Number(/GRANDCHILD (\d+)/.exec(r.stdout)[1])
    await new Promise((res) => setTimeout(res, 200))
    assert.equal(alive(gpid), false)
  })
  test('sinal de abortar encerra o processo e marca "aborted"', async () => {
    const ac = new AbortController()
    setTimeout(() => ac.abort('SIGINT'), 300)
    const r = await run(['--sleep', '30000'], { signal: ac.signal })
    assert.equal(r.aborted, true)
  })
  test('saída acima do limite é marcada como truncada', async () => {
    const r = await run(['--flood', '20'])
    assert.equal(r.truncated, true)
  })
})

describe('classificação, consolidação e código de saída', () => {
  const u = { id: 'u', rules: ['X1', 'X2'], exitCodes: { pass: [0], violation: [1] }, timeoutMs: 1000, parse: parseLines }
  const ctx = { root, cwd: root, tmp: root }
  const proc = (o) => ({ code: 0, signal: null, stdout: '', stderr: '', timedOut: false, aborted: false, truncated: false, spawnError: null, ...o })
  const F = (o) => `FINDING ${JSON.stringify(o)}\n`
  test('EXEC-009 código de aprovação e nenhum achado → PASS', () => {
    assert.equal(classifyUnit(u, proc({}), ctx).status, STATUS.PASS)
  })
  test('EXEC-010 código de violação com achados → FAIL, com caminho normalizado', () => {
    const r = classifyUnit(u, proc({ code: 1, stdout: F({ rule: 'X1', file: path.join(root, 'src', 'a.ts'), line: 3 }) }), ctx)
    assert.equal(r.status, STATUS.FAIL)
    assert.equal(r.findings[0].file, 'src/a.ts')
  })
  test('EXEC-011 código fora do contrato → ERROR (nem todo código ≠ 0 é violação)', () => {
    assert.match(classifyUnit(u, proc({ code: 2 }), ctx).reason, /fora do contrato/)
  })
  test('código mascarado: violação sem achado, aprovação com achado → ERROR', () => {
    assert.equal(classifyUnit(u, proc({ code: 1 }), ctx).status, STATUS.ERROR)
    assert.equal(classifyUnit(u, proc({ code: 0, stdout: F({ rule: 'X1', file: 'src/a.ts' }) }), ctx).status, STATUS.ERROR)
  })
  test('achado de regra não mapeada, sem arquivo ou fora da cópia → ERROR', () => {
    assert.match(classifyUnit(u, proc({ code: 1, stdout: F({ rule: 'X9', file: 'src/a.ts' }) }), ctx).reason, /não mapeada/)
    assert.match(classifyUnit(u, proc({ code: 1, stdout: F({ rule: 'X1' }) }), ctx).reason, /sem arquivo/)
    assert.match(classifyUnit(u, proc({ code: 1, stdout: F({ rule: 'X1', file: '/etc/passwd' }) }), ctx).reason, /sem arquivo dentro da cópia/)
  })
  test('escopo vazio (scanned = 0) → ERROR; adaptador que falha → ERROR', () => {
    assert.match(classifyUnit(u, proc({ stdout: 'SCANNED 0\n' }), ctx).reason, /escopo vazio/)
    assert.equal(classifyUnit(u, proc({ stdout: 'SCANNED 4\n' }), ctx).status, STATUS.PASS)
    assert.match(classifyUnit({ ...u, parse: () => { throw new Error('json') } }, proc({}), ctx).reason, /não interpretável/)
  })
  test('timeout, sinal, truncamento, falha de spawn e interrupção → ERROR', () => {
    for (const o of [{ timedOut: true }, { signal: 'SIGKILL', code: null }, { truncated: true }, { spawnError: new Error('x') }, { aborted: true }]) {
      assert.equal(classifyUnit(u, proc(o), ctx).status, STATUS.ERROR, JSON.stringify(o))
    }
  })
  test('normalização de caminhos relativos ao cwd da unidade', () => {
    assert.equal(normalizeFile('a.ts', { root, cwd: path.join(root, 'src') }), 'src/a.ts')
    assert.equal(normalizeFile('../../x', { root, cwd: root }), null)
  })

  const rules = [
    { id: 'X1', units: ['u1'], status: 'implemented' },
    { id: 'X2', units: ['u2'], status: 'implemented' },
    { id: 'X3', units: [], status: 'pending' },
  ]
  const res = (o) => new Map(Object.entries(o))
  const pass = { status: STATUS.PASS, findings: [] }
  test('EXEC-006 regra pendente → INCOMPLETO (2), mesmo com as outras aprovadas', () => {
    const rr = aggregateRules(rules, ['X1', 'X2', 'X3'], res({ u1: pass, u2: pass }))
    assert.equal(rr[2].status, STATUS.NOT_IMPLEMENTED)
    const o = overallResult(rr, ['X1', 'X2', 'X3'])
    assert.deepEqual([o.verdict, o.exitCode], ['INCOMPLETO', 2])
  })
  test('EXEC-012 todas aprovadas → APROVADO (0)', () => {
    const rr = aggregateRules(rules.slice(0, 2), ['X1', 'X2'], res({ u1: pass, u2: pass }))
    assert.equal(overallResult(rr, ['X1', 'X2']).exitCode, 0)
  })
  test('EXEC-013 uma reprovada → REPROVADO (1); a aprovação de outra não compensa', () => {
    const rr = aggregateRules(rules.slice(0, 2), ['X1', 'X2'], res({ u1: pass, u2: { status: STATUS.FAIL, findings: [{ rule: 'X2', file: 'b', detail: '' }] } }))
    assert.deepEqual([overallResult(rr, ['X1', 'X2']).verdict, overallResult(rr, ['X1', 'X2']).exitCode], ['REPROVADO', 1])
  })
  test('EXEC-014 unidade sem resultado → NOT RUN → ERRO (2); ERROR prevalece sobre FAIL', () => {
    const rr = aggregateRules(rules.slice(0, 2), ['X1', 'X2'], res({ u2: { status: STATUS.FAIL, findings: [{ rule: 'X2', file: 'b', detail: '' }] } }))
    assert.equal(rr[0].status, STATUS.NOT_RUN)
    assert.deepEqual([overallResult(rr, ['X1', 'X2']).verdict, overallResult(rr, ['X1', 'X2']).exitCode], ['ERRO', 2])
  })
  test('interrupção → 130 (SIGINT) / 143 (SIGTERM), mesmo que o resto tenha passado', () => {
    const rr = aggregateRules(rules.slice(0, 2), ['X1', 'X2'], res({ u1: pass, u2: pass }))
    assert.equal(overallResult(rr, ['X1', 'X2'], { interruptedBy: 'SIGINT' }).exitCode, 130)
    assert.equal(overallResult(rr, ['X1', 'X2'], { interruptedBy: 'SIGTERM' }).exitCode, 143)
  })
  test('escopo vazio nunca aprova', () => {
    assert.equal(overallResult([], []).exitCode, 2)
  })
  test('parcial: regras fora da seleção ficam SKIPPED e não entram no veredito', () => {
    const rr = aggregateRules(rules.slice(0, 2), ['X1'], res({ u1: pass }))
    assert.equal(rr[1].status, STATUS.SKIPPED)
    assert.equal(overallResult(rr, ['X1']).exitCode, 0)
  })
  test('EXEC-032 unidade compartilhada em FAIL: só a regra com achados reprova; as demais da unidade ficam PASS (Passo 11)', () => {
    const shared = [{ ...rules[0], units: ['u'] }, { ...rules[1], units: ['u'] }]
    const rr = aggregateRules(shared, ['X1', 'X2'], res({ u: { status: STATUS.FAIL, findings: [{ rule: 'X2', file: 'b', detail: '' }] } }))
    assert.deepEqual(rr.map((r) => r.status), [STATUS.PASS, STATUS.FAIL])
    assert.deepEqual([overallResult(rr, ['X1', 'X2']).verdict, overallResult(rr, ['X1', 'X2']).exitCode], ['REPROVADO', 1])
    // ERROR na unidade compartilhada continua tirando a verificação de todas as regras dela.
    const er = aggregateRules(shared, ['X1', 'X2'], res({ u: { status: STATUS.ERROR, findings: [] } }))
    assert.deepEqual(er.map((r) => r.status), [STATUS.ERROR, STATUS.ERROR])
  })
  test('lista final: uma linha por (regra, arquivo, detalhe), sem duplicatas, ordem G1<G2<G10<B1', () => {
    const f = (rule, file, detail = '') => ({ rule, file, detail })
    const lines = violationLines([
      { findings: [f('G10', 'api/package.json', 'left-pad'), f('G2', 'b.ts'), f('G2', 'a.ts'), f('G2', 'a.ts')] },
      { findings: [f('B1', 'z.ts'), f('G1', 'c.ts')] },
    ])
    assert.deepEqual(lines, ['G1 c.ts', 'G2 a.ts', 'G2 b.ts', 'G10 api/package.json left-pad', 'B1 z.ts'])
  })
})

test('limpeza da raiz de teste', () => {
  fs.rmSync(root, { recursive: true, force: true })
})
