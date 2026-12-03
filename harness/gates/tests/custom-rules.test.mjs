// Testes de unidade das regras próprias (Passo 11) e do mapeamento de IDs nos adaptadores.
// `npm run test:custom` (junto com custom-gates.test.mjs, que usa o comando oficial).
//
// Aqui as regras do plugin ESLint (B1, B3) rodam com o RuleTester do próprio ESLint, o parser do
// typescript-eslint e as MESMAS opções de eslint.config.mjs (lidas da configuração, não copiadas):
// é a prova rápida de precisão (válidos aceitos) e detecção (inválidos acusados, com a mensagem
// certa). A prova com o executor, a lista final e o código de saída fica em custom-gates.test.mjs.
import assert from 'node:assert/strict'
import path from 'node:path'
import { describe, test } from 'node:test'
import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'
import { ruleOfDepcruise } from '../adapters/depcruise.mjs'
import { ruleOf } from '../adapters/eslint.mjs'
import config from '../../../eslint.config.mjs'
import balcao from '../eslint-plugin-balcao/index.mjs'

const optionsOf = (ruleName) => {
  const block = config.find((c) => c.rules && c.rules[ruleName])
  assert.ok(block, `${ruleName} não está em eslint.config.mjs`)
  return block.rules[ruleName].slice(1)
}

// O RuleTester usa process.cwd() como cwd; o nome do arquivo precisa ser relativo a ele.
const at = (rel) => path.join(process.cwd(), rel)
const tester = new RuleTester({
  languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } }, ecmaVersion: 'latest', sourceType: 'module' },
})

describe('adaptadores: ID da regra a partir do nome na ferramenta', () => {
  test('ESLint: balcao/g5-* → G5, balcao/b<n>-* → B<n>, core e null → G2', () => {
    assert.equal(ruleOf('balcao/g5-env-access'), 'G5')
    assert.equal(ruleOf('balcao/b1-valor-de-instancia-fixo'), 'B1')
    assert.equal(ruleOf('balcao/b3-rede-fora-da-camada-api'), 'B3')
    assert.equal(ruleOf('balcao/b12-futura'), 'B12')
    assert.equal(ruleOf('@typescript-eslint/no-explicit-any'), 'G2')
    assert.equal(ruleOf('no-restricted-syntax'), 'G2')
    assert.equal(ruleOf(null), 'G2')
  })
  test('ESLint: regra do plugin sem prefixo de gate (ou com ID obrigatório errado) é erro, nunca G2 por adivinhação', () => {
    assert.throws(() => ruleOf('balcao/sem-prefixo'), /sem prefixo de gate/)
    assert.throws(() => ruleOf('balcao/g4-algo'), /inesperado/)
  })
  test('dependency-cruiser: g<n>- → G<n>, b<n>- → B<n>, sem prefixo → erro', () => {
    assert.equal(ruleOfDepcruise('g4-http-sem-dados'), 'G4')
    assert.equal(ruleOfDepcruise('b2-prisma-fora-dos-repositorios'), 'B2')
    assert.throws(() => ruleOfDepcruise('prisma-fora'), /sem prefixo de gate/)
    assert.throws(() => ruleOfDepcruise('B2-maiusculo'), /sem prefixo de gate/)
  })
})

describe('B1 — balcao/b1-valor-de-instancia-fixo (opções reais de eslint.config.mjs)', () => {
  const options = optionsOf('balcao/b1-valor-de-instancia-fixo')
  const ok = (rel, code) => ({ filename: at(rel), code, options })
  const bad = (rel, code, n = 1) => ({ filename: at(rel), code, options, errors: Array.from({ length: n }, () => ({ messageId: 'fixed' })) })
  test('RuleTester', () => {
    tester.run('b1-valor-de-instancia-fixo', balcao.rules['b1-valor-de-instancia-fixo'], {
      valid: [
        // Como em api/src/main.ts: a porta vem da configuração. (Até o Passo 14 este caso usava
        // `const port = 1`, a forma de L-B1-02; desde o Passo 15 ela é violação: ver o inválido abaixo.)
        ok('api/src/main.ts', 'const port = serverConfig.port\nconsole.log(`API rodando em http://localhost:${port}`)\n'),
        ok('web/src/api/tickets.ts', "apiFetch('/tickets')\nconst u = '/api/tickets/1'\n"),
        ok('api/src/services/x.ts', "export const exemplo = 'servidor sem porta: localhost'\n"),
        ok('api/src/config/novo.ts', "export const a = 'http://localhost:9999'\nexport const d = '/tmp/balcao/uploads'\n"),
        ok('web/src/config/env.ts', "export const API_URL = 'http://localhost:4000'\n"),
        ok('api/src/services/y.ts', '// http://localhost:4000 e postgres://u@h/db só em comentário\nexport const n = 4000\n'),
        ok('api/src/services/z.ts', "export const v = '1.2.3'\nexport const t = '12:30'\nexport const r = 'tmp/arquivo'\nexport const h = 'https://exemplo.com/x'\n"),
        ok('api/src/http/app.ts', 'server.listen(serverConfig.port)\nconst o = { port: serverConfig.port }\n'),
        ok('api/prisma/seed.ts', "const u = 'postgres://fora/do/escopo'\n"),
        ok('web/vite.config.ts', 'export default { server: { port: 5173 } }\n'),
      ],
      invalid: [
        bad('web/src/api/relatorio-url.ts', "export const RELATORIO_URL = 'http://localhost:4000/api/stats'\n"),
        bad('api/src/http/cors-extra.ts', "cors({ origin: 'http://localhost:5173' })\n"),
        bad('api/src/servidor-extra.ts', 'app.listen(4000)\n'),
        bad('api/src/services/espelho-anexos.ts', "path.join('/tmp/balcao/espelho', nome)\n"),
        bad('api/src/repositories/x.ts', "const u = 'postgresql://u:p@localhost:5432/db'\n"),
        bad('api/src/repositories/y.ts', "const u = 'postgres://u@banco/db'\n"),
        bad('web/src/novo/x.ts', "export const a = 'http://127.0.0.1:4000'\n"),
        bad('web/src/novo/y.ts', "export const a = 'ws://[::1]:4001'\nexport const b = '0.0.0.0:8080'\n", 2),
        bad('web/src/novo/z.ts', "export const a = 'http://api:4000/x'\n"),
        bad('web/src/novo/t.ts', 'export const u = (p: string) => `http://localhost:4000/${p}`\n'),
        bad('web/src/novo/n.ts', 'export const u = `http://localhost:${5173}`\n'),
        bad('web/src/pages/Tela.tsx', "export const T = () => <a href=\"http://localhost:4000/x\">x</a>\n"),
        bad('api/src/services/a.test.ts', "const base = 'localhost:4000'\n"),
        bad('web/src/x.ts', 'export const o = { port: 5173 }\nexport const p = { PORT: "4000" }\n', 2),
        bad('api/src/x.ts', 'opcoes.port = 4000\n'),
        bad('api/src/var.ts', "export const d = '/var/lib/balcao'\n"),
        bad('api/src/main-fixo.ts', 'const port = 1\nconsole.log(`API rodando em http://localhost:${port}`)\n'),
      ],
    })
  })
})

describe('B3 — balcao/b3-rede-fora-da-camada-api (opções reais de eslint.config.mjs)', () => {
  const options = optionsOf('balcao/b3-rede-fora-da-camada-api')
  const ok = (rel, code) => ({ filename: at(rel), code, options })
  const bad = (rel, code, n = 1) => ({ filename: at(rel), code, options, errors: Array.from({ length: n }, () => ({ messageId: 'outside' })) })
  test('RuleTester', () => {
    tester.run('b3-rede-fora-da-camada-api', balcao.rules['b3-rede-fora-da-camada-api'], {
      valid: [
        ok('web/src/pages/TicketsPage.tsx', "import { listTickets } from '../api/tickets'\nexport const f = () => listTickets({})\n"),
        ok('web/src/api/novo.ts', "import { API_URL } from '../config/env'\nexport const f = () => fetch(`${API_URL}/x`).then((r) => r.json())\nexport const t = () => localStorage.getItem('token')\n"),
        ok('web/src/config/outra.ts', "export const s = () => sessionStorage.getItem('x')\n"),
        ok('web/src/pages/P.tsx', "export function baixar(b: Blob) { const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; window.location.href = '/'; return a }\n"),
        ok('web/src/utils/u.ts', 'export function f(fetch: (u: string) => Promise<unknown>) { return fetch("/x") }\n'),
        ok('web/src/utils/tipos.ts', 'export type Conexao = WebSocket | null\nexport let s: Storage | undefined\n'),
        ok('web/src/pages/Q.tsx', "import { formatDate } from '../utils/format'\n// fetch('/api') em comentário\nexport const t = 'localStorage'\nexport const d = formatDate\n"),
        ok('web/src/pages/R.tsx', "import { outro } from '../config/env'\nexport const o = outro\n"),
        ok('api/src/services/fora.ts', "export const f = () => fetch('http://exemplo')\n"),
      ],
      invalid: [
        bad('web/src/pages/ExportarPage.tsx', "import { API_URL } from '../config/env'\nexport async function exportar() { const res = await fetch(`${API_URL}/api/tickets`); return res.json() }\n", 2),
        bad('web/src/components/Sessao.tsx', "export const token = () => window.localStorage.getItem('token')\n"),
        bad('web/src/pages/A.tsx', "export const a = () => globalThis.fetch('/x')\nexport const b = () => self['fetch']('/y')\n", 2),
        bad('web/src/pages/B.tsx', "export const x = new XMLHttpRequest()\nexport const w = () => new WebSocket('ws://x')\nexport const e = () => new EventSource('/s')\n", 3),
        bad('web/src/utils/novo.ts', "export const s = () => sessionStorage.getItem('x')\n"),
        bad('web/src/components/C.tsx', "import * as env from '../config/env'\nexport const c = env\n"),
        bad('web/src/features/x.tsx', "export const f = () => fetch('/x')\n"),
        bad('web/src/pages/D.tsx', "const { fetch: f } = window\nexport const d = () => f('/x')\n"),
        bad('web/src/pages/E.tsx', "import axios from 'axios'\nexport const e = () => axios.get('/x')\n"),
        bad('web/src/pages/F.tsx', "export const f = () => import('ky')\n"),
        bad('web/src/pages/G.ts', "export { API_URL } from '../config/env'\n"),
        bad('web/src/pages/H.ts', "export * from '../config/env'\n"),
      ],
    })
  })
})
