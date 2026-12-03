#!/usr/bin/env node
// Integridade das configurações de gate (Passo 8, docs/gates/mandatory/02-tooling-and-configuration.md §4).
//
// Uso (pelo executor): node harness/gates/checks/config-integrity.mjs <eslint|depcruise|knip>
// Saída: um JSON { checked: n, problems: [{ rule, file, message }] } em stdout; código 0.
// O adaptador (adapters/config.mjs) transforma QUALQUER problema em erro operacional da unidade:
// uma regra desligada, rebaixada a "warn", um arquivo de src ignorado ou uma opção que esconde
// imports de tipo não é "violação do código" — é o harness deixando de verificar. Assim, uma
// configuração alterada nunca aprova em silêncio (o kit também precisaria ser rodado, mas este
// controle roda em TODA execução de `npm run gates`).
//
// Só lê configuração; não analisa nem altera código. Resolve as ferramentas do node_modules
// da cópia (raiz), como o executor.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const requireRoot = createRequire(path.join(root, 'package.json'))
const problems = []
let checked = 0
const problem = (rule, file, message) => problems.push({ rule, file, message })

// Arquivos-sonda (não precisam existir): um por pasta relevante de cada escopo.
const LINT_PROBES = [
  'api/src/__sonda__.ts',
  'api/src/http/routes/__sonda__.ts',
  'api/src/services/__sonda__.ts',
  'api/src/services/__sonda__.test.ts',
  'api/src/config/__sonda__.ts',
  'api/src/nova-pasta/__sonda__.ts',
  'api/prisma/__sonda__.ts',
  'web/src/__sonda__.ts',
  'web/src/pages/__sonda__.tsx',
  'web/src/config/__sonda__.ts',
  'web/src/nova-pasta/__sonda__.tsx',
  'web/src/api/__sonda__.ts',
  // JavaScript também é código de api/ e web/ (Passo 15, DEF-ADV-01): as regras precisam valer.
  'api/src/services/__sonda__.js',
  'api/src/nova-pasta/__sonda__.mjs',
  'api/src/jobs/__sonda__.cjs',
  'web/src/pages/__sonda__.jsx',
  'web/src/nova-pasta/__sonda__.js',
]
// Regras obrigatórias: [regra do ESLint, regra do enunciado, escopo (prefixos de caminho)].
const LINT_REQUIRED = [
  ['@typescript-eslint/no-unused-vars', 'G2', ['api/', 'web/']],
  ['@typescript-eslint/no-explicit-any', 'G2', ['api/', 'web/']],
  ['@typescript-eslint/ban-ts-comment', 'G2', ['api/', 'web/']],
  ['balcao/g5-env-access', 'G5', ['api/src/', 'web/src/']],
  // Regras próprias (Passo 11). A exceção de cada uma é uma opção da própria regra; ampliá-la
  // desligaria a regra para uma parte do escopo, por isso as opções são conferidas por igualdade.
  ['balcao/b1-valor-de-instancia-fixo', 'B1', ['api/src/', 'web/src/']],
  ['balcao/b3-rede-fora-da-camada-api', 'B3', ['web/src/']],
]
// Opções exigidas das regras próprias (exatamente estas; docs/specifications/gates/B1.md e B3.md).
const LINT_OPTIONS = {
  'balcao/b1-valor-de-instancia-fixo': { scope: ['api/src', 'web/src'], allow: ['api/src/config', 'web/src/config'] },
  'balcao/b3-rede-fora-da-camada-api': { scope: 'web/src', allow: ['web/src/api', 'web/src/config'] },
}
const sev = (v) => {
  const s = Array.isArray(v) ? v[0] : v
  return s === 'error' || s === 2 ? 2 : s === 'warn' || s === 1 ? 1 : 0
}

async function checkEslint(rules) {
  const { ESLint } = await import(pathToFileURL(requireRoot.resolve('eslint')).href)
  const eslint = new ESLint({ cwd: root, overrideConfigFile: path.join(root, 'eslint.config.mjs') })
  for (const probe of LINT_PROBES) {
    checked++
    if (await eslint.isPathIgnored(path.join(root, probe))) {
      problem('G2', 'eslint.config.mjs', `${probe} está ignorado pela configuração (nenhum arquivo de api/ ou web/ pode ficar de fora)`)
      continue
    }
    const cfg = await eslint.calculateConfigForFile(path.join(root, probe))
    if (!cfg) {
      problem('G2', 'eslint.config.mjs', `nenhuma configuração se aplica a ${probe}`)
      continue
    }
    if (cfg.linterOptions?.noInlineConfig !== true) problem('G2', 'eslint.config.mjs', `${probe}: linterOptions.noInlineConfig precisa ser true (comentários de supressão não podem ter efeito)`)
    if (sev(cfg.linterOptions?.reportUnusedDisableDirectives) !== 2) problem('G2', 'eslint.config.mjs', `${probe}: linterOptions.reportUnusedDisableDirectives precisa ser "error"`)
    for (const [name, rule, scopes] of LINT_REQUIRED) {
      if (!rules.includes(rule) || !scopes.some((s) => probe.startsWith(s))) continue
      const v = cfg.rules?.[name]
      if (sev(v) !== 2) {
        problem(rule, 'eslint.config.mjs', `${probe}: a regra ${name} precisa estar em "error" (está ${v === undefined ? 'ausente' : JSON.stringify(Array.isArray(v) ? v[0] : v)})`)
        continue
      }
      const opts = Array.isArray(v) ? v[1] || {} : {}
      if (name === '@typescript-eslint/no-unused-vars') {
        for (const k of Object.keys(opts)) if (/^(vars|args|caughtErrors|destructuredArray)IgnorePattern$/.test(k)) problem(rule, 'eslint.config.mjs', `${probe}: ${name} com ${k} (padrão de exceção esconde variáveis sem uso)`)
        if (opts.vars && opts.vars !== 'all') problem(rule, 'eslint.config.mjs', `${probe}: ${name} precisa de vars: "all"`)
        if (opts.args === 'none') problem(rule, 'eslint.config.mjs', `${probe}: ${name} com args: "none"`)
      }
      if (LINT_OPTIONS[name] && JSON.stringify(opts) !== JSON.stringify(LINT_OPTIONS[name])) {
        problem(rule, 'eslint.config.mjs', `${probe}: ${name} com opções ${JSON.stringify(opts)} (exigidas: ${JSON.stringify(LINT_OPTIONS[name])}; escopo ou exceção alterados)`)
      }
      if (name === '@typescript-eslint/no-explicit-any' && opts.ignoreRestArgs) problem(rule, 'eslint.config.mjs', `${probe}: ${name} com ignoreRestArgs`)
      if (name === '@typescript-eslint/ban-ts-comment') {
        for (const d of ['ts-expect-error', 'ts-ignore', 'ts-nocheck']) {
          if (opts[d] !== undefined && opts[d] !== true) problem(rule, 'eslint.config.mjs', `${probe}: ${name} precisa proibir @${d} sem exceção (está ${JSON.stringify(opts[d])})`)
        }
      }
    }
  }
  // Canário: código com violações conhecidas, analisado com lintText e a MESMA configuração,
  // em caminhos virtuais de cada escopo. Se uma regra não disparar, ela está desligada.
  const canaries = [
    ['G2', 'api/src/services/__canario__.ts', "// eslint-disable-next-line @typescript-eslint/no-explicit-any\nexport function f(x: any): number {\n  const naoUsada = 1\n  // @ts-ignore\n  return x\n}\n", ['@typescript-eslint/no-explicit-any', '@typescript-eslint/no-unused-vars', '@typescript-eslint/ban-ts-comment']],
    ['G2', 'web/src/pages/__canario__.tsx', "import { useState } from 'react'\nexport const C = (p: Array<any>) => <b>{p.length}</b>\n", ['@typescript-eslint/no-explicit-any', '@typescript-eslint/no-unused-vars']],
    ['G5', 'api/src/services/__canario__.ts', 'export const a = process.env.X\n', ['balcao/g5-env-access']],
    ['G5', 'api/src/nova-pasta/__canario__.ts', "const { env } = process\nexport const b = env\n", ['balcao/g5-env-access']],
    ['G5', 'web/src/__canario__.ts', 'export const u = import.meta.env.VITE_X\n', ['balcao/g5-env-access']],
    ['G5', 'api/src/config/__canario__.ts', 'export const a = process.env.X\n', [], ['balcao/g5-env-access']],
    ['G5', 'web/src/config/__canario__.ts', 'export const u = import.meta.env.VITE_X\n', [], ['balcao/g5-env-access']],
    // B1: valor fixo em cada aplicação e em pasta nova; o mesmo valor em config/ não acusa.
    ['B1', 'web/src/pages/__canario__.tsx', "export const u = 'http://localhost:4000/api'\n", ['balcao/b1-valor-de-instancia-fixo']],
    ['B1', 'api/src/nova-pasta/__canario__.ts', "export const d = '/tmp/canario'\nexport const b = 'postgres://u@h/db'\napp.listen(4000)\n", ['balcao/b1-valor-de-instancia-fixo']],
    ['B1', 'api/src/config/__canario__.ts', "export const u = 'http://localhost:4000'\n", [], ['balcao/b1-valor-de-instancia-fixo']],
    // B3: fetch e storage fora da camada; os mesmos dentro de web/src/api/ não acusam.
    ['B3', 'web/src/pages/__canario__.tsx', "export const f = () => window.fetch('/x')\nexport const t = () => localStorage.getItem('t')\n", ['balcao/b3-rede-fora-da-camada-api']],
    ['B3', 'web/src/nova-pasta/__canario__.ts', "import { API_URL } from '../config/env'\nexport const u = API_URL\n", ['balcao/b3-rede-fora-da-camada-api']],
    ['B3', 'web/src/api/__canario__.ts', "export const f = () => fetch('/x')\nexport const t = () => localStorage.getItem('t')\n", [], ['balcao/b3-rede-fora-da-camada-api']],
    // Passo 15: as mesmas violações em JavaScript (DEF-ADV-01) e nas formas equivalentes que as
    // regras passaram a reconhecer (DEF-ADV-05/06/07). Se a regra perder a forma, o canário acusa.
    ['G2', 'api/src/services/__canario__.js', 'export function f(a) {\n  const naoUsada = 1\n  return a\n}\n', ['@typescript-eslint/no-unused-vars']],
    ['G5', 'api/src/services/__canario__.mjs', "export const a = process.env.X\nexport const b = Reflect.get(process, 'env')\n", ['balcao/g5-env-access']],
    ['G5', 'web/src/pages/__canario__.jsx', 'export const C = () => <p>{import.meta.env.MODE}</p>\n', ['balcao/g5-env-access']],
    ['B1', 'api/src/nova-pasta/__canario2__.ts', "const P = 4000\nexport const u = 'http://localhost:' + P\n", ['balcao/b1-valor-de-instancia-fixo']],
    ['B3', 'web/src/pages/__canario2__.jsx', "const w = window\nexport const f = () => w.fetch('/x')\n", ['balcao/b3-rede-fora-da-camada-api']],
  ]
  for (const [rule, probe, code, must, mustNot = []] of canaries) {
    if (!rules.includes(rule)) continue
    checked++
    const [res] = await eslint.lintText(code, { filePath: path.join(root, probe) })
    const got = new Set((res?.messages || []).map((m) => m.ruleId))
    for (const r of must) if (!got.has(r)) problem(rule, 'eslint.config.mjs', `canário: ${r} não acusou a violação plantada em ${probe} (regra desligada ou enfraquecida)`)
    for (const r of mustNot) if (got.has(r)) problem(rule, 'eslint.config.mjs', `canário: ${r} acusou ${probe}, que está na exceção definida pela regra`)
    if ((res?.messages || []).some((m) => m.fatal)) problem(rule, 'eslint.config.mjs', `canário: erro de análise em ${probe}: ${res.messages.find((m) => m.fatal).message}`)
  }
  // Um eslint.config.* fora da raiz seria ignorado (--config explícito), mas indica tentativa
  // de configuração paralela: reportado para não enganar quem lê.
  for (const dir of ['api', 'web', 'api/src', 'web/src']) {
    for (const f of fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir)) : []) {
      if (/^(eslint\.config\.|\.eslintrc)/.test(f)) problem('G2', `${dir}/${f}`, `configuração de ESLint paralela em ${dir}/ (a oficial é só eslint.config.mjs na raiz)`)
    }
  }
}

// ───────────────────────────── dependency-cruiser ─────────────────────────────
// Regra obrigatória por gate (nome na ferramenta começa pelo ID) e o canário: um mini-projeto
// em <tmp> com UMA violação de cada regra escrita como import só de tipo ou de pacote não
// instalado (os casos mais fáceis de perder por configuração). O dependency-cruiser roda com a
// MESMA configuração da cópia; se alguma regra não disparar no canário, ela está desligada.
const DC_RULES = { G4: 'g4-', G6: 'g6-', G7: 'g7-', G8: 'g8-', G9: 'g9-', B2: 'b2-' }
// B2 (Passo 11): as três regras com escopo exato. Ampliar pathNot (ex.: tirar services/ da origem)
// ou trocar preCompilationOnly desligaria a regra para parte do código sem nenhum aviso.
const B2_ORIGIN = { path: '^api/src/', pathNot: ['^api/src/repositories/', '^api/src/http/'] }
const B2_EXPECTED = {
  'b2-prisma-fora-dos-repositorios': { from: B2_ORIGIN, preCompilationOnly: false },
  'b2-repositorio-concreto-fora-da-composicao': { from: { path: '^api/src/', pathNot: [...B2_ORIGIN.pathNot, '^api/src/composition\\.ts$', '^api/src/jobs/[^/]+\\.ts$'] }, preCompilationOnly: false },
  'b2-conexao-fora-dos-repositorios': { from: B2_ORIGIN, preCompilationOnly: undefined },
}
const DC_CANARY = {
  G4: {
    files: {
      'api/src/http/canario-g4.ts': "import type { Linha } from '../repositories/canario-dados'\nimport { PrismaClient } from '@prisma/client'\nexport type L = Linha\nexport const c = PrismaClient\n",
      'api/src/repositories/canario-dados.ts': 'export type Linha = { id: number }\n',
    },
    expect: [['api/src/http/canario-g4.ts', 2]],
  },
  G6: {
    files: {
      'api/src/services/canario-g6.ts': "import type { Request } from 'express'\nimport type { ErroHttp } from '../http/canario-erro'\nexport type R = Request | ErroHttp\n",
      'api/src/http/canario-erro.ts': 'export type ErroHttp = { status: number }\n',
    },
    expect: [['api/src/services/canario-g6.ts', 2]],
  },
  G7: {
    files: { 'api/src/services/canario-g7.ts': "import type OpenAI from 'openai'\nexport type O = OpenAI\n" },
    expect: [['api/src/services/canario-g7.ts', 1]],
  },
  G8: {
    files: {
      'web/src/canario-g8.ts': "import type { Linha } from '../../api/src/repositories/canario-dados'\nexport type W = Linha\n",
      'api/src/repositories/canario-dados.ts': 'export type Linha = { id: number }\n',
    },
    expect: [['web/src/canario-g8.ts', 1]],
  },
  // B2: job com PrismaClient, serviço com repositório concreto e job com o módulo de conexão são
  // acusados; import type (do repositório e do @prisma/client) e a raiz de composição não.
  B2: {
    files: {
      'api/src/jobs/canario-b2-job.ts': "import { PrismaClient } from '@prisma/client'\nexport const c = new PrismaClient()\n",
      'api/src/jobs/canario-b2-conexao.ts': "import { prisma } from '../repositories/prisma'\nexport const p = prisma\n",
      'api/src/jobs/canario-b2-raiz.ts': "import { canarioRepo } from '../repositories/canario-b2-repo'\nexport const r = canarioRepo\n",
      'api/src/services/canario-b2-servico.ts': "import { canarioRepo } from '../repositories/canario-b2-repo'\nexport const s = canarioRepo\n",
      'api/src/domain/canario-b2-tipo.ts': "import type { Linha } from '../repositories/canario-b2-repo'\nimport type { Modelo } from '@prisma/client'\nexport type D = Linha | Modelo\n",
      'api/src/repositories/canario-b2-repo.ts': "export const canarioRepo = 1\nexport type Linha = { id: number }\n",
      'api/src/repositories/prisma.ts': "import { PrismaClient } from '@prisma/client'\nexport const prisma = new PrismaClient()\n",
    },
    expect: [['api/src/jobs/canario-b2-job.ts', 1], ['api/src/jobs/canario-b2-conexao.ts', 1], ['api/src/services/canario-b2-servico.ts', 1]],
    none: ['api/src/domain/canario-b2-tipo.ts', 'api/src/jobs/canario-b2-raiz.ts', 'api/src/repositories/canario-b2-repo.ts'],
  },
  G9: {
    files: {
      'api/src/services/canario-ciclo-a.ts': "import { b } from './canario-ciclo-b'\nexport const a = (): number => b() + 1\n",
      'api/src/services/canario-ciclo-b.ts': "import type { A } from './canario-ciclo-c'\nimport { a } from './canario-ciclo-a'\nexport const b = (): number => a()\nexport type B = A\n",
      'api/src/services/canario-ciclo-c.ts': "import type { B } from './canario-ciclo-b'\nexport type A = B | number\n",
      'web/src/canario-ciclo-x.ts': "import { y } from './canario-ciclo-y'\nexport const x = (): number => y()\n",
      'web/src/canario-ciclo-y.ts': "import { x } from './canario-ciclo-x'\nexport const y = (): number => x()\n",
    },
    expect: [['api/src/services/canario-ciclo-a.ts', 1], ['api/src/services/canario-ciclo-c.ts', 1], ['web/src/canario-ciclo-x.ts', 1]],
  },
}

async function checkDepcruise(rules, tmp) {
  const file = path.join(root, '.dependency-cruiser.cjs')
  const cfg = requireRoot(file)
  checked++
  const o = cfg.options || {}
  // 'specify' (Passo 11, B2): imports de tipo ficam no grafo marcados com preCompilationOnly.
  // false apaga os imports de tipo (G4/G6/G8/G9 deixam de vê-los); true apaga a marcação de que a
  // B2 precisa para separar runtime de tipo (a B2 passaria a acusar "import type" legítimo).
  if (o.tsPreCompilationDeps !== 'specify') problem(rules.join(','), '.dependency-cruiser.cjs', `options.tsPreCompilationDeps precisa ser 'specify' (está ${JSON.stringify(o.tsPreCompilationDeps)}): false tira imports só de tipo do grafo; true tira a marcação preCompilationOnly usada pela B2`)
  for (const k of ['exclude', 'includeOnly', 'focus', 'reaches', 'highlight', 'knownViolations', 'collapse', 'moduleSystems']) {
    if (o[k] !== undefined) problem(rules.join(','), '.dependency-cruiser.cjs', `options.${k} não é permitido (remove arquivos ou dependências da análise; "exclude" de node_modules apaga as arestas para pacotes)`)
  }
  const dnf = o.doNotFollow && (o.doNotFollow.path || o.doNotFollow)
  if (dnf && [].concat(dnf).some((p) => typeof p === 'string' && ['api/src/x.ts', 'web/src/x.ts'].some((f) => new RegExp(p).test(f)))) {
    problem(rules.join(','), '.dependency-cruiser.cjs', 'options.doNotFollow alcança api/src ou web/src')
  }
  const forbidden = Array.isArray(cfg.forbidden) ? cfg.forbidden : []
  for (const rule of rules) {
    const prefix = DC_RULES[rule]
    const mine = forbidden.filter((r) => String(r.name || '').startsWith(prefix))
    if (mine.length === 0) problem(rule, '.dependency-cruiser.cjs', `nenhuma regra "${prefix}*" em forbidden`)
    for (const r of mine) {
      if (r.severity !== 'error') problem(rule, '.dependency-cruiser.cjs', `${r.name}: severity precisa ser "error" (está ${JSON.stringify(r.severity)})`)
      const to = r.to || {}
      if (to.dependencyTypesNot || to.dependencyTypes) problem(rule, '.dependency-cruiser.cjs', `${r.name}: filtro de dependencyTypes deixaria formas de import de fora (tipo, require, import())`)
      if (rule === 'B2') {
        const exp = B2_EXPECTED[r.name]
        if (!exp) problem(rule, '.dependency-cruiser.cjs', `${r.name}: regra b2-* desconhecida (esperadas: ${Object.keys(B2_EXPECTED).join(', ')})`)
        else {
          if (JSON.stringify(r.from) !== JSON.stringify(exp.from)) problem(rule, '.dependency-cruiser.cjs', `${r.name}: origem ${JSON.stringify(r.from)} difere da especificada ${JSON.stringify(exp.from)}`)
          if (to.preCompilationOnly !== exp.preCompilationOnly) problem(rule, '.dependency-cruiser.cjs', `${r.name}: to.preCompilationOnly ${JSON.stringify(to.preCompilationOnly)} (esperado ${JSON.stringify(exp.preCompilationOnly)})`)
          if (to.pathNot) problem(rule, '.dependency-cruiser.cjs', `${r.name}: to.pathNot reduz o destino da regra`)
        }
      }
    }
    if (rule === 'B2') for (const name of Object.keys(B2_EXPECTED)) if (!mine.some((r) => r.name === name)) problem(rule, '.dependency-cruiser.cjs', `regra ${name} ausente`)
  }
  // Canário com a MESMA configuração.
  if (!tmp) return
  const dir = path.join(tmp, 'canario-depcruise')
  for (const d of ['api/src', 'web/src']) fs.mkdirSync(path.join(dir, d), { recursive: true })
  for (const rule of rules) {
    for (const [rel, content] of Object.entries(DC_CANARY[rule].files)) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true })
      fs.writeFileSync(path.join(dir, rel), content)
    }
  }
  const pkg = path.join(root, 'node_modules', 'dependency-cruiser')
  const bin = path.join(pkg, JSON.parse(fs.readFileSync(path.join(pkg, 'package.json'), 'utf8')).bin.depcruise)
  const out = path.join(tmp, 'canario-depcruise.json')
  const { spawnSync } = await import('node:child_process')
  const r = spawnSync(process.execPath, [bin, '--config', file, '--no-progress', '--output-type', 'json', '--output-to', out, 'api', 'web'], { cwd: dir, encoding: 'utf8' })
  if (r.status !== 0 || !fs.existsSync(out)) {
    problem(rules.join(','), '.dependency-cruiser.cjs', `o canário não rodou (código ${r.status}): ${(r.stderr || '').trim().split('\n')[0]}`)
    return
  }
  const v = JSON.parse(fs.readFileSync(out, 'utf8')).summary.violations
  for (const rule of rules) {
    checked++
    for (const [from, n] of DC_CANARY[rule].expect) {
      const got = v.filter((x) => String(x.rule?.name || '').startsWith(DC_RULES[rule]) && (x.from === from || (x.cycle || []).some((c) => (c.name || c) === from))).length
      if (got < n) problem(rule, '.dependency-cruiser.cjs', `canário: a regra ${DC_RULES[rule]}* acusou ${got} de ${n} violação(ões) plantada(s) em ${from} (regra desligada ou enfraquecida)`)
    }
    for (const from of DC_CANARY[rule].none || []) {
      const got = v.filter((x) => String(x.rule?.name || '').startsWith(DC_RULES[rule]) && x.from === from)
      if (got.length) problem(rule, '.dependency-cruiser.cjs', `canário: ${got.map((x) => x.rule.name).join(', ')} acusou ${from}, que a regra permite (import só de tipo ou raiz de composição): tsPreCompilationDeps ou preCompilationOnly alterados?`)
    }
  }
}

// ───────────────────────────────── knip ─────────────────────────────────
// knip.json só pode dizer ONDE começa o grafo (entry) e QUAIS arquivos são do projeto (project).
// Qualquer chave de exceção (ignore*, rules, exclude, include, tags...) esconde achados da G10.
const KNIP_ALLOWED = new Set(['$schema', 'entry', 'project'])
// "project" precisa cobrir a APLICAÇÃO INTEIRA (o enunciado diz "em api/ e em web/"), não só
// src/prisma/test: TypeScript em qualquer pasta e JavaScript em src/ (Passo 15, DEF-ADV-02).
// JavaScript fora de src/ não entra para não acusar saída de build (web/dist/*.js).
const KNIP_REQUIRED_PROJECT = [
  ['**/*.', ['ts', 'tsx', 'mts', 'cts'], 'TypeScript em qualquer pasta da aplicação'],
  ['src/**/*.', ['js', 'jsx', 'mjs', 'cjs'], 'JavaScript em src/'],
]
const KNIP_ARGS = ['--config', 'knip.json', '--reporter', 'json', '--no-progress', '--no-gitignore', '--no-config-hints', '--include', 'files,dependencies,exports,nsExports,types,nsTypes,namespaceMembers']

async function checkKnip(tmp) {
  const { spawnSync } = await import('node:child_process')
  const pkg = path.join(root, 'node_modules', 'knip')
  const bin = path.join(pkg, JSON.parse(fs.readFileSync(path.join(pkg, 'package.json'), 'utf8')).bin.knip)
  for (const app of ['api', 'web']) {
    checked++
    const cfgFile = path.join(root, app, 'knip.json')
    let cfg
    try {
      cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'))
    } catch (e) {
      problem('G10', `${app}/knip.json`, `configuração ausente ou ilegível: ${e.message}`)
      continue
    }
    for (const k of Object.keys(cfg)) if (!KNIP_ALLOWED.has(k)) problem('G10', `${app}/knip.json`, `chave "${k}" não é permitida (só entry e project; exceções escondem achados da G10)`)
    const project = [].concat(cfg.project || [])
    const exts = (p, prefix) => (p.startsWith(prefix) ? p.slice(prefix.length).replace(/^\{|\}$/g, '').split(',') : [])
    for (const [prefix, need, what] of KNIP_REQUIRED_PROJECT) {
      if (!project.some((p) => need.every((e) => exts(p, prefix).includes(e)))) problem('G10', `${app}/knip.json`, `"project" precisa cobrir ${what}: ${prefix}{${need.join(',')}} (DEF-ADV-02)`)
    }
    for (const p of project) if (p.startsWith('!')) problem('G10', `${app}/knip.json`, `padrão de exclusão em project: ${p}`)
    for (const f of fs.readdirSync(path.join(root, app))) {
      if (/^(\.?knip\.jsonc?|knip\.(js|ts|config\.(js|ts)))$/.test(f) && f !== 'knip.json') problem('G10', `${app}/${f}`, 'configuração de knip paralela (a oficial é knip.json)')
    }
    try {
      if (JSON.parse(fs.readFileSync(path.join(root, app, 'package.json'), 'utf8')).knip) problem('G10', `${app}/package.json`, 'chave "knip" no package.json (configuração paralela)')
    } catch {
      // package.json ilegível: o próprio knip falha e a unidade vira ERROR
    }
    if (!tmp) continue
    // Canário: o package.json e o knip.json REAIS + um arquivo órfão, um export sem uso e as
    // dependências declaradas (que o canário não usa). Tudo isso precisa aparecer.
    const dir = path.join(tmp, 'canario-knip', app)
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true })
    fs.copyFileSync(path.join(root, app, 'package.json'), path.join(dir, 'package.json'))
    fs.copyFileSync(cfgFile, path.join(dir, 'knip.json'))
    const entry = [].concat(cfg.entry || []).find((e) => e.startsWith('src/') && !e.includes('*')) || 'src/main.ts'
    fs.mkdirSync(path.dirname(path.join(dir, entry)), { recursive: true })
    fs.writeFileSync(path.join(dir, entry), "import { usado } from './canario-usado'\nconsole.log(usado)\n")
    fs.writeFileSync(path.join(dir, path.dirname(entry), 'canario-usado.ts'), 'export const usado = 1\nexport const canarioSemUso = 2\nexport type CanarioTipo = number\n')
    fs.writeFileSync(path.join(dir, path.dirname(entry), 'canario-orfao.ts'), 'export const orfao = 3\n')
    // Passo 15 (DEF-ADV-02): órfão em JavaScript dentro de src/ e órfão TS numa pasta nova fora de src/.
    fs.writeFileSync(path.join(dir, path.dirname(entry), 'canario-orfao-js.js'), 'export const orfaoJs = 4\n')
    fs.mkdirSync(path.join(dir, 'canario-pasta-nova'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'canario-pasta-nova', 'canario-fora.ts'), 'export const fora = 5\n')
    const r = spawnSync(process.execPath, [bin, ...KNIP_ARGS], { cwd: dir, encoding: 'utf8' })
    let issues = []
    try {
      issues = JSON.parse(r.stdout.slice(r.stdout.indexOf('{'))).issues
    } catch {
      problem('G10', `${app}/knip.json`, `canário: o knip não produziu JSON (código ${r.status}): ${(r.stderr || '').trim().split('\n')[0]}`)
      continue
    }
    const has = (type, name) => issues.some((i) => (i[type] || []).some((x) => x.name === name || (type === 'files' && x.name && x.name.endsWith(name))))
    const base = path.posix.join(path.posix.dirname(entry), '')
    if (!has('files', `${base}/canario-orfao.ts`.replace(/^\.\//, ''))) problem('G10', `${app}/knip.json`, 'canário: arquivo órfão não foi acusado (entry abrangente demais ou project incompleto)')
    if (!has('files', `${base}/canario-orfao-js.js`.replace(/^\.\//, ''))) problem('G10', `${app}/knip.json`, 'canário: arquivo JavaScript órfão em src/ não foi acusado (project sem .js)')
    if (!has('files', 'canario-pasta-nova/canario-fora.ts')) problem('G10', `${app}/knip.json`, 'canário: arquivo órfão em pasta nova fora de src/ não foi acusado (project limitado a src)')
    if (!has('exports', 'canarioSemUso')) problem('G10', `${app}/knip.json`, 'canário: export sem uso não foi acusado')
    if (!has('types', 'CanarioTipo')) problem('G10', `${app}/knip.json`, 'canário: tipo exportado sem uso não foi acusado')
    if (!issues.some((i) => (i.dependencies || []).length + (i.devDependencies || []).length > 0)) problem('G10', `${app}/knip.json`, 'canário: nenhuma dependência declarada sem uso foi acusada')
    if (r.status !== 1) problem('G10', `${app}/knip.json`, `canário: o knip saiu com ${r.status} havendo problemas (esperado 1)`)
  }
}

const mode = process.argv[2]
const rules = (process.argv[3] || '').split(',').filter(Boolean)
if (mode === 'eslint') await checkEslint(rules.length ? rules : ['G2', 'G5'])
else if (mode === 'depcruise') await checkDepcruise(rules, process.argv[4])
else if (mode === 'knip') await checkKnip(process.argv[4])
else {
  process.stderr.write(`modo desconhecido: ${mode} (use eslint, depcruise ou knip)\n`)
  process.exit(2)
}
process.stdout.write(`${JSON.stringify({ checked, problems })}\n`)
