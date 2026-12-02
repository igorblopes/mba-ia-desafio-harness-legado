// Testes de integração do executor: o runCli() real (o mesmo do comando oficial) em processo
// separado, contra catálogos e ferramentas CONTROLADOS (docs/gates/05-executor-validation.md §3).
// Provam a orquestração, não a semântica de G1..G10 nem a efetividade do harness.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { after, describe, test } from 'node:test'
import { alive, baseCatalog, makeRoot, repoRoot, rule, runFixture, runOfficial, spawnFixture, unit, violationsOf } from './helpers.mjs'

const root = makeRoot()
after(() => fs.rmSync(root, { recursive: true, force: true }))
const F = (o) => ['--finding', JSON.stringify(o)]
const withUnits = (units, extra = {}) => ({ ...baseCatalog(), units, ...extra })

describe('fluxo positivo', () => {
  test('EXEC-012 múltiplas verificações aprovadas → APROVADO, código 0, contagens coerentes', () => {
    const r = runFixture(root, baseCatalog())
    assert.equal(r.code, 0, r.out)
    assert.match(r.out, /\[u1\] PASS/)
    assert.match(r.out, /\[u2\] PASS/)
    assert.match(r.out, /Unidades executadas \.+ 2 de 2/)
    assert.match(r.out, /Aprovadas \(PASS\) \.+ 2/)
    assert.match(r.out, /Resultado integral: APROVADO/)
    assert.deepEqual(violationsOf(r.out), [])
  })
  test('EXEC-007 ferramenta de pacote local (node_modules/fake-tool) é executada de fato', () => {
    const cat = withUnits([unit('u1', ['X1'], ['--stdout', 'via pacote'], { tool: { package: 'fake-tool', bin: 'fake-tool' } }), unit('u2', ['X2'])])
    const r = runFixture(root, cat)
    assert.equal(r.code, 0, r.out)
  })
})

describe('violações e falhas', () => {
  test('EXEC-010/013 violação simulada → FAIL, lista final no formato "<ID> <arquivo>", código 1, demais regras executadas', () => {
    const cat = withUnits([unit('u1', ['X1'], [...F({ rule: 'X1', file: 'src/a.ts', line: 1, message: 'violação simulada' }), '--exit', '1']), unit('u2', ['X2'])])
    const r = runFixture(root, cat)
    assert.equal(r.code, 1, r.out)
    assert.match(r.out, /\[u2\] PASS/)
    assert.deepEqual(violationsOf(r.out), ['X1 src/a.ts'])
    assert.match(r.out, /src\/a\.ts:1 {2}violação simulada/)
    assert.match(r.out, /Resultado integral: REPROVADO/)
    assert.ok(r.out.trimEnd().endsWith('X1 src/a.ts'), 'a lista de violações é a última coisa impressa')
  })
  test('EXEC-011 erro operacional (código fora do contrato) → ERROR, código 2, ERROR prevalece sobre FAIL', () => {
    const cat = withUnits([unit('u1', ['X1'], ['--stderr', 'config quebrada', '--exit', '2']), unit('u2', ['X2'], [...F({ rule: 'X2', file: 'src/a.ts' }), '--exit', '1'])])
    const r = runFixture(root, cat)
    assert.equal(r.code, 2, r.out)
    assert.match(r.out, /\[u1\] ERROR .*código 2 fora do contrato/)
    assert.match(r.out, /\| config quebrada/)
    assert.deepEqual(violationsOf(r.out), ['X2 src/a.ts'])
    assert.match(r.out, /Resultado integral: ERRO/)
  })
  test('EXEC-008 ferramenta ausente → BLOCKED com ação sugerida, código 2', () => {
    const cat = withUnits([unit('u1', ['X1'], [], { tool: { package: 'eslint', bin: 'eslint' } }), unit('u2', ['X2'])])
    const r = runFixture(root, cat)
    assert.equal(r.code, 2, r.out)
    assert.match(r.out, /\[u1\] BLOCKED — ferramenta eslint não instalada em node_modules/)
    assert.match(r.out, /npm run up/)
  })
  test('EXEC-015/016 stdout e stderr originais preservados no diagnóstico de erro', () => {
    const cat = withUnits([unit('u1', ['X1'], ['--stdout', 'linha do stdout', '--stderr', 'linha do stderr', '--exit', '3']), unit('u2', ['X2'])])
    const r = runFixture(root, cat)
    assert.match(r.out, /--- stdout original ---\n {2}\| linha do stdout/)
    assert.match(r.out, /--- stderr original ---\n {2}\| linha do stderr/)
    assert.match(r.out, /Código \.+ 3/)
  })
  test('EXEC-017 timeout → ERROR controlado, processo e netos encerrados, demais unidades seguem', () => {
    const cat = withUnits([unit('u1', ['X1'], ['--pid', '--grandchild', '--sleep', '60000'], { timeoutMs: 800 }), unit('u2', ['X2'])])
    const r = runFixture(root, cat)
    assert.equal(r.code, 2, r.out)
    assert.match(r.out, /\[u1\] ERROR .*excedeu o tempo limite de 800 ms/)
    assert.match(r.out, /\[u2\] PASS/)
    for (const m of r.out.matchAll(/(?:PID|GRANDCHILD) (\d+)/g)) assert.equal(alive(Number(m[1])), false, `processo ${m[1]} ficou vivo`)
  })
  test('processo terminado por sinal (encerramento inesperado) → ERROR', () => {
    const r = runFixture(root, withUnits([unit('u1', ['X1'], ['--kill-self', 'SIGKILL']), unit('u2', ['X2'])]))
    assert.equal(r.code, 2)
    assert.match(r.out, /terminou pelo sinal SIGKILL/)
  })
  test('EXEC-019 diretório de execução inexistente → catálogo inválido, nada executado, mensagem acionável', () => {
    const r = runFixture(root, withUnits([unit('u1', ['X1'], [], { cwd: 'pasta-que-nao-existe' }), unit('u2', ['X2'])]))
    assert.equal(r.code, 2)
    assert.match(r.out, /ERRO \[catálogo\]/)
    assert.match(r.out, /diretório de execução pasta-que-nao-existe não existe/)
    assert.doesNotMatch(r.out, /-- Execução --/)
  })
})

describe('integridade do catálogo e proteção contra aprovação artificial', () => {
  test('EXEC-003 catálogo vazio → falha explícita (2)', () => {
    const r = runFixture(root, { official: ['X1', 'X2'], rules: [], units: [] })
    assert.equal(r.code, 2)
    assert.match(r.out, /catálogo vazio/)
  })
  test('EXEC-004 ID duplicado → falha de configuração (2)', () => {
    const r = runFixture(root, withUnits([unit('u1', ['X1']), unit('u1', ['X2'])]))
    assert.equal(r.code, 2)
    assert.match(r.out, /id duplicado/)
  })
  test('EXEC-005 regra obrigatória removida do catálogo → omissão (2), mesmo com o resto aprovando', () => {
    const r = runFixture(root, { official: ['X1', 'X2'], rules: [rule('X1')], units: [unit('u1', ['X1'])] })
    assert.equal(r.code, 2)
    assert.match(r.out, /\[omissão\] regra obrigatória X2 ausente/)
  })
  test('EXEC-006 regra pendente → INCOMPLETO (2) mesmo com as demais aprovadas', () => {
    const r = runFixture(root, { official: ['X1', 'X2'], rules: [rule('X1'), rule('X2', { status: 'pending', planned: 'ferramenta futura' })], units: [unit('u1', ['X1'])] })
    assert.equal(r.code, 2, r.out)
    assert.match(r.out, /\[X2\] +NOT IMPLEMENTED/)
    assert.match(r.out, /Resultado integral: INCOMPLETO/)
    assert.match(r.out, /isto NÃO é aprovação/)
  })
  test('ausência de saída não é prova de aprovação: violação sem achados → ERROR', () => {
    const r = runFixture(root, withUnits([unit('u1', ['X1'], ['--exit', '1']), unit('u2', ['X2'])]))
    assert.equal(r.code, 2)
    assert.match(r.out, /nenhum achado foi atribuído/)
    assert.match(r.out, /a ferramenta não produziu saída/)
  })
  test('escopo de arquivos inesperadamente vazio (scanned = 0) → ERROR', () => {
    const r = runFixture(root, withUnits([unit('u1', ['X1'], ['--scanned', '0']), unit('u2', ['X2'])]))
    assert.equal(r.code, 2)
    assert.match(r.out, /escopo vazio/)
  })
  test('relatório esperado em {tmp} não gerado → ERROR; gerado nesta execução → aceito', () => {
    const missing = runFixture(root, withUnits([unit('u1', ['X1'], [], { parse: 'report' }), unit('u2', ['X2'])]))
    assert.equal(missing.code, 2)
    assert.match(missing.out, /relatório .* não foi gerado/)
    const ok = runFixture(root, withUnits([unit('u1', ['X1'], ['--write', '{tmp}/report.json'], { parse: 'report' }), unit('u2', ['X2'])]))
    assert.equal(ok.code, 0, ok.out)
  })
  test('artefatos temporários: pasta exclusiva por execução, removida ao final, fora do working tree', () => {
    const r1 = runFixture(root, withUnits([unit('u1', ['X1'], ['--write', '{tmp}/artefato.txt']), unit('u2', ['X2'])]))
    const r2 = runFixture(root, withUnits([unit('u1', ['X1'], ['--write', '{tmp}/artefato.txt']), unit('u2', ['X2'])]))
    const t1 = /Temporários \.+ (.+) \(removido\)/.exec(r1.out)[1]
    const t2 = /Temporários \.+ (.+) \(removido\)/.exec(r2.out)[1]
    assert.notEqual(t1, t2)
    assert.equal(fs.existsSync(t1), false)
    assert.ok(!t1.startsWith(root))
  })
})

describe('execução parcial e uso', () => {
  test('EXEC-021 --only: resultado identificado como PARCIAL, regras fora da seleção SKIPPED', () => {
    const r = runFixture(root, baseCatalog(), ['--only', 'X2'])
    assert.equal(r.code, 0)
    assert.match(r.out, /Escopo \.+ PARCIAL: X2 \(não é a validação integral\)/)
    assert.match(r.out, /\[X1\] +SKIPPED/)
    assert.match(r.out, /Resultado PARCIAL: APROVADO — regras selecionadas aprovadas \(X2\); NÃO é a validação integral/)
    assert.doesNotMatch(r.out, /\[u1\]/)
  })
  test('EXEC-020 regra desconhecida em --only → erro de uso (2)', () => {
    const r = runFixture(root, baseCatalog(), ['--only', 'X7'])
    assert.equal(r.code, 2)
    assert.match(r.out, /ERRO \[uso\]: regra desconhecida em --only: X7/)
  })
  test('--list mostra o catálogo e não executa nada', () => {
    const r = runFixture(root, withUnits([unit('u1', ['X1'], ['--write', path.join(root, 'nao-deveria-existir')]), unit('u2', ['X2'])]), ['--list'])
    assert.equal(r.code, 0)
    assert.match(r.out, /Catálogo válido/)
    assert.equal(fs.existsSync(path.join(root, 'nao-deveria-existir')), false)
  })
})

describe('caminhos e diretório de execução', () => {
  test('EXEC-017b cwd da unidade respeitado, com espaço no caminho; caminho relativo ao cwd vira relativo à raiz', () => {
    assert.ok(root.includes(' '))
    const cwd = runFixture(root, withUnits([unit('u1', ['X1'], ['--cwd', '--exit', '3'], { cwd: 'src/sub dir' }), unit('u2', ['X2'])]))
    assert.match(cwd.out, new RegExp(`\\| CWD ${path.join(root, 'src', 'sub dir').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
    const rel = runFixture(root, withUnits([unit('u1', ['X1'], [...F({ rule: 'X1', file: 'a.ts' }), '--exit', '1'], { cwd: 'src' }), unit('u2', ['X2'])]))
    assert.deepEqual(violationsOf(rel.out), ['X1 src/a.ts'])
  })
})

describe('interrupção', () => {
  test('EXEC-018 SIGINT durante a execução → INTERROMPIDO, 130, ferramenta encerrada, unidades seguintes NOT RUN', async () => {
    const cat = withUnits([unit('u1', ['X1'], ['--pid', '--grandchild', '--sleep', '60000']), unit('u2', ['X2'])])
    const child = spawnFixture(root, cat)
    let out = ''
    child.stdout.on('data', (b) => (out += b))
    child.stderr.on('data', (b) => (out += b))
    const deadline = Date.now() + 15_000
    while (!/\[u1\] executando/.test(out) && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50))
    // a saída da ferramenta (PIDs) só aparece no diagnóstico final; dá tempo de o neto nascer
    await new Promise((r) => setTimeout(r, 700))
    child.kill('SIGINT')
    const code = await new Promise((r) => child.on('close', (c) => r(c)))
    assert.equal(code, 130, out)
    assert.match(out, /\[u1\] ERROR .*interrompida/)
    assert.match(out, /\[u2\] NOT RUN/)
    assert.match(out, /Resultado integral: INTERROMPIDO/)
    for (const m of out.matchAll(/(?:PID|GRANDCHILD) (\d+)/g)) assert.equal(alive(Number(m[1])), false, `processo ${m[1]} ficou vivo`)
  })
})

describe('extensibilidade', () => {
  test('EXEC-025 novo gate de teste (B99) com outra ferramenta: só entradas no catálogo, nenhuma mudança no executor', () => {
    const cat = baseCatalog()
    cat.rules.push(rule('B99'))
    cat.units.push(unit('b99-pacote', ['B99'], [...F({ rule: 'B99', file: 'src/sub dir/novo.ts', detail: 'detalhe da regra' }), '--exit', '1'], { tool: { package: 'fake-tool', bin: 'fake-tool' } }))
    const r = runFixture(root, cat)
    assert.equal(r.code, 1, r.out)
    assert.match(r.out, /\[B99\] +FAIL/)
    assert.match(r.out, /Regras registradas no catálogo \.+ 3 \(próprias: 1\)/)
    assert.deepEqual(violationsOf(r.out), ['B99 src/sub dir/novo.ts detalhe da regra'])
  })
})

describe('comando oficial (run.mjs + registry.mjs)', () => {
  test('EXEC-029/030 catálogo oficial completo (Passos 8 e 11): G1..G10 e B1..B3 executadas, resultado = estado real do código', () => {
    const r = runOfficial([], { timeout: 600_000 })
    for (const id of [...Array.from({ length: 10 }, (_, i) => `G${i + 1}`), 'B1', 'B2', 'B3']) {
      assert.match(r.out, new RegExp(`\\[${id}\\] +(PASS|FAIL|ERROR|BLOCKED)`), `${id} ausente da tabela de regras`)
      assert.doesNotMatch(r.out, new RegExp(`\\[${id}\\] +NOT IMPLEMENTED`))
    }
    assert.match(r.out, /Regras implementadas \.+ 13/)
    assert.match(r.out, /Regras próprias exigidas \.+ 3 \(B1, B2, B3\)/)
    assert.match(r.out, /Pendentes \(NOT IMPLEMENTED\) \.+ 0/)
    // Com as dependências instaladas: REPROVADO (1) enquanto houver violações preexistentes
    // (Passo 9) ou APROVADO (0) depois; sem elas: ERRO (2). Nunca INCOMPLETO.
    assert.doesNotMatch(r.out, /Resultado integral: INCOMPLETO/)
    const verdict = /Resultado integral: (\S+)/.exec(r.out)[1]
    assert.equal(r.code, { APROVADO: 0, REPROVADO: 1, ERRO: 2 }[verdict], r.out.slice(-2000))
    if (verdict === 'APROVADO') assert.deepEqual(violationsOf(r.out), [])
    else if (verdict === 'REPROVADO') assert.ok(violationsOf(r.out).length > 0)
  })
  test('o comando oficial não pode ser apontado para um catálogo de teste', () => {
    const r = runOfficial(['--catalog', path.join(root, 'catalogo.mjs')])
    assert.equal(r.code, 2)
    assert.match(r.out, /opção desconhecida: --catalog/)
    const env = runOfficial([], { env: { ...process.env, BALCAO_GATES_CATALOG: path.join(root, 'catalogo.mjs') } })
    assert.match(env.out, /Regras registradas no catálogo \.+ 13 \(próprias: 3\)/)
  })
  test('resolve a mesma cópia a partir de qualquer diretório', () => {
    const a = runOfficial([], { cwd: path.join(repoRoot, 'api') })
    const b = runOfficial([], { cwd: root })
    const cop = (o) => /Cópia \.+ (.+)/.exec(o)[1]
    assert.equal(cop(a.out), cop(b.out))
    assert.match(b.out, /AVISO: o diretório atual .* está fora desta cópia/)
  })
})

describe('erro interno', () => {
  test('exceção inesperada dentro do executor numa unidade → ERROR (2), nunca 0 ou 1; as demais unidades rodam', () => {
    const r = runFixture(root, withUnits([unit('u1', ['X1'], [], { parse: 'evil' }), unit('u2', ['X2'])]))
    assert.equal(r.code, 2, r.out)
    assert.match(r.out, /\[u1\] ERROR .*erro interno do executor: boom/)
    assert.match(r.out, /\[u2\] PASS/)
  })
})
