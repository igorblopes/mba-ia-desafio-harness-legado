#!/usr/bin/env node
// Regressão do front e fluxos End-to-End no NAVEGADOR (Passo 17, docs/regression/).
// Usa Playwright (Chromium) se estiver instalado na máquina; o Playwright NÃO é dependência do
// repositório (não altera manifests nem lockfiles). Sem Playwright: sai com código 2 e marca a
// camada como NOT RUN, nunca como aprovada.
// Os fluxos passam pela interface real (formulários, botões, polling da triagem) e conferem o
// efeito pela própria interface e pela API da mesma cópia.
//
// Uso: node harness/regression/frontend.mjs [--front URL --api URL] [--out arquivo.json]
//        [--shots pasta] [--label texto] [--only REG-E2E-001,...]
//   Sem --front/--api: lê `node harness/env/status.mjs --json` da cópia onde o script está.
// Código: 0 todos PASS · 1 algum FAIL · 2 pré-condição (cópia fora do ar ou sem Playwright).
import { spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..', '..')
const argv = process.argv.slice(2)
const argOf = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] : null)
const only = argOf('--only') ? new Set(argOf('--only').split(',')) : null

let chromium
for (const base of [root, process.cwd(), path.join(os.homedir(), 'x')]) {
  try {
    chromium = createRequire(path.join(base, 'index.js'))('playwright').chromium
    break
  } catch {
    /* tenta o próximo */
  }
}
if (!chromium) {
  try {
    chromium = (await import('playwright')).chromium
  } catch {
    console.error('NOT RUN: Playwright não encontrado nesta máquina (a camada de navegador fica pendente, não aprovada).')
    process.exit(2)
  }
}

let FRONT = argOf('--front')
let API = argOf('--api')
if (!FRONT || !API) {
  const r = spawnSync(process.execPath, [path.join(root, 'harness/env/status.mjs'), '--json'], { cwd: root, encoding: 'utf8' })
  let st = null
  try {
    st = JSON.parse(r.stdout)
  } catch {
    /* status ilegível */
  }
  if (!st || st.overall !== 'READY') {
    console.error('Pré-condição: cópia no ar (npm run up) ou --front/--api.')
    process.exit(2)
  }
  FRONT = FRONT || st.urls.web
  API = API || st.urls.api
}
const SHOTS = argOf('--shots')
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const RUN = `e2e-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`
const SEED = {
  admin: ['admin@balcao.dev', 'Admin@123'],
  agent: ['agente@balcao.dev', 'Agente@123'],
  customer: ['cliente@balcao.dev', 'Cliente@123'],
}

const browser = await chromium.launch()
const results = []
const scenarios = []
const S = (id, title, ref, fn) => scenarios.push({ id, title, ref, fn })
let shared = {}

async function newPage(c) {
  const ctx = await browser.newContext({ acceptDownloads: true, locale: 'pt-BR' })
  const page = await ctx.newPage()
  page.on('console', (m) => {
    if (m.type() === 'error') c.consoleErrors.push(m.text())
  })
  page.on('pageerror', (e) => c.consoleErrors.push(String(e)))
  page.on('request', (r) => {
    const u = r.url()
    if (/^https?:\/\//.test(u) && !u.startsWith(FRONT) && !u.startsWith(API)) c.foreign.push(u)
    if (u.startsWith(API)) c.apiCalls.push(`${r.method()} ${u.slice(API.length)}`)
  })
  return { ctx, page }
}
async function uiLogin(page, who) {
  await page.goto(`${FRONT}/login`)
  await page.getByLabel('E-mail').fill(SEED[who][0])
  await page.getByLabel('Senha').fill(SEED[who][1])
  await page.getByRole('button', { name: 'Entrar' }).click()
  await page.waitForURL(/\/tickets$/, { timeout: 10000 })
}
// Espera o elemento aparecer (a tela carrega os dados depois da navegação).
async function visible(locator, timeout = 10000) {
  try {
    await locator.first().waitFor({ state: 'visible', timeout })
    return true
  } catch {
    return false
  }
}
async function shot(page, name) {
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true })
}

class Check {
  constructor() {
    this.fails = []
    this.notes = []
    this.consoleErrors = []
    this.foreign = []
    this.apiCalls = []
  }
  ok(what, cond, detail = '') {
    if (!cond) this.fails.push(`${what}${detail ? `: ${detail}` : ''}`)
    return cond
  }
  eq(what, got, exp) {
    return this.ok(what, JSON.stringify(got) === JSON.stringify(exp), `esperado ${JSON.stringify(exp)}, observado ${JSON.stringify(got)}`)
  }
  note(t) {
    this.notes.push(t)
  }
}

S('REG-FRONT-001', 'Carregamento, rota protegida e login inválido', 'FB-23, F-02 (front), C-24', async (c) => {
  const { ctx, page } = await newPage(c)
  const r = await page.goto(`${FRONT}/tickets`)
  c.eq('front responde', r.status(), 200)
  await page.waitForURL(/\/login$/, { timeout: 10000 })
  c.ok('sem sessão vai para /login', page.url().endsWith('/login'), page.url())
  c.ok('título da tela de login', await visible(page.getByRole('heading', { name: 'Entrar no Balcão' })))
  await page.getByLabel('E-mail').fill(SEED.customer[0])
  await page.getByLabel('Senha').fill('senha-errada')
  await page.getByRole('button', { name: 'Entrar' }).click()
  const err = page.locator('p.error')
  await err.waitFor({ timeout: 10000 })
  c.ok('mensagem de erro exibida', (await err.textContent()).trim().length > 0)
  c.ok('continua em /login', page.url().endsWith('/login'))
  c.eq('nada gravado na sessão', await page.evaluate(() => localStorage.getItem('token')), null)
  // O 401 do login inválido é a resposta esperada; o Chromium sempre o registra como
  // "Failed to load resource". Só esse registro é aceito, e só neste cenário.
  const expected401 = c.consoleErrors.filter((e) => /Failed to load resource: .*401/.test(e))
  c.consoleErrors = c.consoleErrors.filter((e) => !expected401.includes(e))
  c.eq('um único 401 (o do login inválido)', expected401.length, 1)
  await shot(page, 'REG-FRONT-001-login-invalido')
  await ctx.close()
})

S('REG-E2E-001', 'Cliente: login, abrir chamado, triagem visível, anexo, resposta e saída', 'FB-24, FB-25, RN-05, RNF-02, F-04/F-09/F-10/F-13', async (c) => {
  const { ctx, page } = await newPage(c)
  await uiLogin(page, 'customer')
  c.ok('lista "Meus chamados"', await visible(page.getByRole('heading', { name: 'Meus chamados' })))
  // A lista da tela tem de coincidir com a página 1 da API para o mesmo cliente (a população
  // varia com o uso da cópia; os chamados da seed podem estar em outra página).
  await page.locator('tbody tr').first().waitFor({ timeout: 10000 }).catch(() => {})
  const tok = await page.evaluate(() => localStorage.getItem('token'))
  const p1 = await (await fetch(`${API}/api/tickets`, { headers: { Authorization: `Bearer ${tok}` } })).json()
  c.eq('lista da tela = página 1 da API', await page.locator('tbody tr td:first-child').allTextContents(), p1.items.map((t) => t.title))
  if (p1.total > p1.pageSize) c.ok('paginador exibido quando há mais de 20', await visible(page.getByText(`Página 1 de ${Math.ceil(p1.total / p1.pageSize)}`)))
  await page.getByRole('link', { name: 'Novo chamado' }).click()
  const title = `Fatura em dobro, urgente ${RUN}`
  await page.getByLabel('Título').fill(title)
  await page.getByLabel('Descrição').fill('Paguei duas vezes a mesma fatura.')
  const t0 = Date.now()
  await page.getByRole('button', { name: 'Abrir chamado' }).click()
  await page.waitForURL(/\/tickets\/[0-9a-f-]{36}$/, { timeout: 10000 })
  shared.ticketUrl = page.url()
  shared.ticketId = page.url().split('/').pop()
  shared.title = title
  c.ok('detalhe com o título', await visible(page.getByRole('heading', { name: title })))
  // O detalhe recarrega a cada 3 s enquanto a triagem está pendente (RNF-02: ≤ 15 s).
  const label = page.getByText('Financeiro / prioridade Urgente')
  try {
    await label.waitFor({ timeout: 15000 })
    c.note(`"Financeiro / prioridade Urgente" exibido ${Date.now() - t0} ms após o envio`)
  } catch {
    c.ok('RN-05: "Financeiro / prioridade Urgente" exibido em ≤ 15 s', false, (await page.locator('main p').first().textContent()) || '')
  }
  c.ok('badge Aberto', await page.locator('.badge-open').isVisible())
  await shot(page, 'REG-E2E-001-triagem')
  const tmp = path.join(os.tmpdir(), `${RUN}-comprovante.txt`)
  fs.writeFileSync(tmp, `comprovante ${RUN}\n`)
  await page.locator('input[type=file]').setInputFiles(tmp)
  await page.getByRole('button', { name: 'Enviar anexo' }).click()
  await page.getByText(`${RUN}-comprovante.txt`).waitFor({ timeout: 10000 })
  c.ok('anexo listado', true)
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.getByRole('button', { name: 'Baixar' }).click()])
  c.eq('download com o nome original', dl.suggestedFilename(), `${RUN}-comprovante.txt`)
  const dlPath = await dl.path()
  c.eq('download com o mesmo conteúdo', fs.readFileSync(dlPath, 'utf8'), `comprovante ${RUN}\n`)
  fs.rmSync(tmp, { force: true })
  await page.getByLabel('Responder').fill(`Mensagem do cliente ${RUN}`)
  await page.getByRole('button', { name: 'Enviar resposta' }).click()
  await page.getByText(`Mensagem do cliente ${RUN}`).waitFor({ timeout: 10000 })
  c.ok('resposta exibida na conversa', true)
  c.ok('cliente não vê Assumir/Sugerir', !(await page.getByRole('button', { name: 'Assumir' }).count()) && !(await page.getByRole('button', { name: 'Sugerir resposta' }).count()))
  await page.getByRole('button', { name: 'Sair' }).click()
  await page.waitForURL(/\/login$/, { timeout: 10000 })
  c.eq('saída limpa a sessão', await page.evaluate(() => [localStorage.getItem('token'), localStorage.getItem('user')]), [null, null])
  await ctx.close()
})

S('REG-E2E-002', 'Atendente: lista, filtro, assumir, sugerir, responder e resolver', 'F-05/F-07/F-08/F-09/F-12 no front, FB-11/12/15/16', async (c) => {
  if (!shared.ticketId) return c.ok('depende de REG-E2E-001', false, 'chamado do cliente não criado')
  const { ctx, page } = await newPage(c)
  await uiLogin(page, 'agent')
  c.ok('lista "Chamados" do atendente', await visible(page.getByRole('heading', { name: 'Chamados', exact: true })))
  await page.locator('tbody tr').first().waitFor({ timeout: 10000 })
  await page.getByLabel('Status:').selectOption('in_progress')
  await page.waitForFunction(() => [...document.querySelectorAll('tbody .badge')].every((b) => b.textContent === 'Em andamento'), null, { timeout: 10000 }).catch(() => {})
  const badges = await page.locator('tbody .badge').allTextContents()
  c.ok('filtro "Em andamento" só mostra em andamento', badges.length > 0 && badges.every((b) => b === 'Em andamento'), JSON.stringify(badges))
  await page.goto(shared.ticketUrl)
  await page.getByRole('button', { name: 'Assumir' }).click()
  await page.locator('.badge-in_progress').waitFor({ timeout: 10000 })
  c.ok('assumido: Em andamento', true)
  await page.getByRole('button', { name: 'Sugerir resposta' }).click()
  const expected = `Olá, Carlos Cliente! Recebemos o seu chamado "${shared.title}" e a nossa equipe já está analisando.`
  await page.waitForFunction((t) => document.querySelector('textarea')?.value === t, expected, { timeout: 10000 }).catch(() => {})
  c.eq('sugestão preenche a resposta', await page.locator('textarea').inputValue(), expected)
  await page.getByRole('button', { name: 'Enviar resposta' }).click()
  await page.locator('.reply').filter({ hasText: 'Ana Atendente' }).waitFor({ timeout: 10000 })
  c.ok('resposta da atendente exibida', true)
  await page.getByRole('button', { name: 'Resolver' }).click()
  await page.locator('.badge-resolved').waitFor({ timeout: 10000 })
  c.ok('resolvido: Resolvido', true)
  c.ok('sem Assumir em chamado resolvido', !(await page.getByRole('button', { name: 'Assumir' }).count()))
  await shot(page, 'REG-E2E-002-resolvido')
  await ctx.close()
  // Cliente responde o chamado resolvido pela interface: volta a Aberto (F-09).
  const cu = await newPage(c)
  await uiLogin(cu.page, 'customer')
  await cu.page.goto(shared.ticketUrl)
  await cu.page.locator('.badge-resolved').waitFor({ timeout: 10000 })
  await cu.page.getByLabel('Responder').fill(`Ainda com problema ${RUN}`)
  await cu.page.getByRole('button', { name: 'Enviar resposta' }).click()
  await cu.page.locator('.badge-open').waitFor({ timeout: 10000 })
  c.ok('resposta do cliente reabre (Aberto)', true)
  const api = await (await fetch(`${API}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: SEED.admin[0], password: SEED.admin[1] }) })).json()
  const t = await (await fetch(`${API}/api/tickets/${shared.ticketId}`, { headers: { Authorization: `Bearer ${api.token}` } })).json()
  c.eq('estado persistido coincide com a tela', [t.status, t.replies.length, t.attachments.length, t.category, t.priority], ['open', 3, 1, 'billing', 'urgent'])
  await cu.ctx.close()
})

S('REG-E2E-003', 'Admin: estatísticas e navegação por papel', 'F-14 no front, FB-18', async (c) => {
  const { ctx, page } = await newPage(c)
  await uiLogin(page, 'admin')
  c.ok('admin não vê "Novo chamado"', !(await page.getByRole('link', { name: 'Novo chamado' }).count()))
  await page.getByRole('link', { name: 'Estatísticas' }).click()
  await page.getByRole('heading', { name: 'Por status' }).waitFor({ timeout: 10000 })
  for (const h of ['Por status', 'Por categoria', 'Por prioridade']) c.ok(`tabela "${h}"`, await page.getByRole('heading', { name: h }).isVisible())
  c.ok('linha "Sem triagem"', (await page.getByText('Sem triagem').count()) >= 1)
  await shot(page, 'REG-E2E-003-estatisticas')
  await ctx.close()
  const ag = await newPage(c)
  await uiLogin(ag.page, 'agent')
  c.ok('atendente não vê "Estatísticas"', !(await ag.page.getByRole('link', { name: 'Estatísticas' }).count()))
  await ag.ctx.close()
})

S('REG-FRONT-002', 'Cadastro pela interface entra como cliente', 'F-01 no front, C-02', async (c) => {
  const { ctx, page } = await newPage(c)
  await page.goto(`${FRONT}/login`)
  await page.getByRole('link', { name: 'Cadastre-se' }).click()
  await page.getByRole('heading', { name: 'Criar conta' }).waitFor({ timeout: 10000 })
  const inputs = page.locator('form input')
  await inputs.nth(0).fill(`Cliente ${RUN}`)
  await inputs.nth(1).fill(`${RUN}@exemplo.test`)
  await inputs.nth(2).fill('Senha@123')
  await page.getByRole('button', { name: 'Cadastrar' }).click()
  await page.waitForURL(/\/tickets$/, { timeout: 10000 })
  c.ok('lista vazia do cliente novo', await visible(page.getByText('Nenhum chamado.')))
  c.ok('nome no topo', (await page.locator('.who').textContent()).includes(`Cliente ${RUN} (customer)`))
  await ctx.close()
})

// ---------- execução ----------
const t0 = Date.now()
console.log(`Regressão do front (navegador) — front ${FRONT} · API ${API} · execução ${RUN}${argOf('--label') ? ` · ${argOf('--label')}` : ''}`)
for (const s of scenarios) {
  if (only && !only.has(s.id)) continue
  const c = new Check()
  const st = Date.now()
  try {
    await s.fn(c)
  } catch (e) {
    c.fails.push(`erro: ${e.message.split('\n')[0]}`)
  }
  c.ok('sem erros no console do navegador', c.consoleErrors.length === 0, c.consoleErrors.slice(0, 3).join(' | '))
  c.ok('nenhuma requisição para fora desta cópia (front/API)', c.foreign.length === 0, c.foreign.slice(0, 3).join(' | '))
  const status = c.fails.length ? 'FAIL' : 'PASS'
  results.push({ id: s.id, title: s.title, ref: s.ref, status, ms: Date.now() - st, fails: c.fails, notes: c.notes, apiCalls: c.apiCalls.length })
  console.log(`${status.padEnd(4)} ${s.id} ${s.title} (${Date.now() - st} ms; ${c.apiCalls.length} chamadas à API desta cópia)`)
  for (const f of c.fails) console.log(`       ✗ ${f}`)
  for (const n of c.notes) console.log(`       · ${n}`)
}
await browser.close()
const fail = results.filter((r) => r.status === 'FAIL').length
console.log(`Resultado: ${results.length - fail}/${results.length} PASS, ${fail} FAIL (${((Date.now() - t0) / 1000).toFixed(1)} s)`)
if (argOf('--out')) fs.writeFileSync(argOf('--out'), JSON.stringify({ front: FRONT, api: API, run: RUN, label: argOf('--label'), date: new Date().toISOString(), results }, null, 2))
process.exit(fail ? 1 : 0)
