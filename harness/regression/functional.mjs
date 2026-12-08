#!/usr/bin/env node
// Regressão funcional do Balcão por HTTP (Passo 17, docs/regression/).
// Exercita a API de uma cópia JÁ NO AR (npm run up) com oráculos tirados dos requisitos e da
// engenharia reversa (docs/discovery/05-business-flows.md, docs/baseline/05-functional-baseline.md),
// não do código atual. Cobre o que a caixa-preta (blackbox/) não fixa: dados da seed, tabela de
// triagem do worker, ausência de efeito duplicado, paginação com população controlada, matriz de
// autorização completa, conteúdo e local dos anexos, CORS e expiração do token.
// Também roda contra a revisão ORIGINAL (sem harness) para a comparação de baseline: só HTTP.
//
// Uso: node harness/regression/functional.mjs [--api URL] [--front URL] [--upload-dir DIR]
//        [--jwt-secret S] [--only REG-X-001,...] [--out arquivo.json] [--label texto]
//   Sem --api/--front: lê `node harness/env/status.mjs --json` da cópia onde o script está.
//   Sem --upload-dir/--jwt-secret: lê do status e de api/.env da cópia (quando existirem).
// Código: 0 todos PASS ou XFAIL (falha preexistente registrada) · 1 algum FAIL ou XPASS · 2 pré-condição.
// Dados: cada execução cria registros próprios marcados com "reg-<execução>"; não altera os
// chamados da seed (só lê) e não apaga nada.
import { spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..', '..')
const argv = process.argv.slice(2)
const argOf = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] : null)
const only = argOf('--only') ? new Set(argOf('--only').split(',')) : null
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function fromStatus() {
  const r = spawnSync(process.execPath, [path.join(root, 'harness/env/status.mjs'), '--json'], { cwd: root, encoding: 'utf8' })
  try {
    return JSON.parse(r.stdout)
  } catch {
    return null
  }
}
function secretFromEnvFile() {
  try {
    const m = fs.readFileSync(path.join(root, 'api/.env'), 'utf8').match(/^JWT_SECRET=(.*)$/m)
    return m ? m[1].trim().replace(/^"(.*)"$/, '$1') : null
  } catch {
    return null
  }
}

let API = argOf('--api')
let FRONT = argOf('--front')
let UPLOAD_DIR = argOf('--upload-dir')
let JWT_SECRET = argOf('--jwt-secret')
if (!API) {
  const st = fromStatus()
  if (!st || st.overall !== 'READY') {
    console.error('Pré-condição: cópia no ar (npm run up) ou --api <URL>. Estado: ' + (st ? st.overall : 'status ilegível'))
    process.exit(2)
  }
  API = st.urls.api
  FRONT = FRONT || st.urls.web
  UPLOAD_DIR = UPLOAD_DIR || st.uploadDir
  JWT_SECRET = JWT_SECRET || secretFromEnvFile()
}
const RUN = `reg-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`
const SEED = {
  admin: { email: 'admin@balcao.dev', password: 'Admin@123', role: 'admin', name: 'Admin' },
  agent: { email: 'agente@balcao.dev', password: 'Agente@123', role: 'agent', name: 'Ana Atendente' },
  customer: { email: 'cliente@balcao.dev', password: 'Cliente@123', role: 'customer', name: 'Carlos Cliente' },
}

// ---------- HTTP ----------
async function req(p, { method = 'GET', token, json, form, headers = {}, raw } = {}) {
  const h = { ...headers }
  if (token) h.Authorization = `Bearer ${token}`
  let body
  if (json !== undefined) {
    h['Content-Type'] = 'application/json'
    body = JSON.stringify(json)
  } else if (form) body = form
  else if (raw !== undefined) body = raw
  const res = await fetch(`${API}${p}`, { method, headers: h, body })
  const buf = Buffer.from(await res.arrayBuffer())
  let data = null
  const text = buf.toString('utf8')
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  return { status: res.status, body: data, buf, headers: res.headers }
}
async function login(who) {
  const s = typeof who === 'string' ? SEED[who] : who
  const r = await req('/api/auth/login', { method: 'POST', json: { email: s.email, password: s.password } })
  if (r.status !== 200) throw new Error(`login de ${s.email}: ${r.status} ${JSON.stringify(r.body)}`)
  return r.body
}
async function registerCustomer(tag) {
  const cred = { name: `Cliente ${tag}`, email: `${RUN}-${tag}@exemplo.test`, password: 'Senha@123' }
  const r = await req('/api/auth/register', { method: 'POST', json: cred })
  if (r.status !== 201) throw new Error(`cadastro ${cred.email}: ${r.status}`)
  return { ...cred, ...(await login(cred)) }
}
async function createTicket(token, title, description) {
  const r = await req('/api/tickets', { method: 'POST', token, json: { title, description } })
  if (r.status !== 201) throw new Error(`abrir chamado "${title}": ${r.status} ${JSON.stringify(r.body)}`)
  return r.body
}
function fileForm(name, content, type) {
  const f = new FormData()
  f.append('file', new Blob([content], { type }), name)
  return f
}
function b64url(x) {
  return Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url')
}
function signHS256(payload, secret) {
  const head = b64url({ alg: 'HS256', typ: 'JWT' })
  const body = b64url(payload)
  const sig = crypto.createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url')
  return `${head}.${body}.${sig}`
}
async function waitTriage(token, id, timeoutMs = 20000) {
  const t0 = Date.now()
  for (;;) {
    const r = await req(`/api/tickets/${id}`, { token })
    if (r.status === 200 && r.body.triageStatus !== 'pending') return { ticket: r.body, ms: Date.now() - t0 }
    if (Date.now() - t0 > timeoutMs) return { ticket: r.body, ms: Date.now() - t0, timeout: true }
    await sleep(200)
  }
}

// ---------- asserções ----------
class Check {
  constructor() {
    this.fails = []
    this.notes = []
  }
  eq(what, got, exp) {
    const ok = JSON.stringify(got) === JSON.stringify(exp)
    if (!ok) this.fails.push(`${what}: esperado ${JSON.stringify(exp)}, observado ${JSON.stringify(got)}`)
    return ok
  }
  ok(what, cond, detail = '') {
    if (!cond) this.fails.push(`${what}${detail ? `: ${detail}` : ''}`)
    return cond
  }
  status(what, r, exp, code) {
    const okS = this.eq(`${what} (status)`, r.status, exp)
    if (code !== undefined) this.eq(`${what} (error)`, r.body && r.body.error, code)
    if (exp >= 400) this.ok(`${what} (formato {error,message})`, r.body && typeof r.body.error === 'string' && typeof r.body.message === 'string', JSON.stringify(r.body))
    return okS
  }
  note(t) {
    this.notes.push(t)
  }
}

const scenarios = []
const S = (id, title, ref, fn, opts = {}) => scenarios.push({ id, title, ref, fn, ...opts })

// ---------- cenários ----------
S('REG-API-001', 'Health com banco no ar', 'C-01, FB-01', async (c) => {
  const r = await req('/api/health')
  c.eq('GET /api/health', [r.status, r.body], [200, { status: 'ok', db: 'ok' }])
})

S('REG-API-002', 'Formato de erro comum e rotas inexistentes', 'C-15, RN-01, FB-20', async (c) => {
  const tk = (await login('agent')).token
  c.status('rota inexistente', await req('/api/nao-existe'), 404, 'not_found')
  c.status('JSON inválido', await req('/api/auth/login', { method: 'POST', raw: '{"email":', headers: { 'Content-Type': 'application/json' } }), 400, 'bad_request')
  c.status('chamado inexistente', await req(`/api/tickets/${crypto.randomUUID()}`, { token: tk }), 404, 'not_found')
  const h = await req('/api/health')
  c.ok('Content-Type JSON', /application\/json/.test(h.headers.get('content-type') || ''), h.headers.get('content-type'))
})

S('REG-API-003', 'CORS libera só a origem do front desta cópia', 'RO (CORS por cópia), FB-21/22', async (c) => {
  if (!FRONT) return c.note('sem URL do front (--front): só a origem estranha foi verificada')
  const ok = await req('/api/health', { headers: { Origin: FRONT } })
  c.eq('Access-Control-Allow-Origin para o front', ok.headers.get('access-control-allow-origin'), FRONT)
  const bad = await req('/api/health', { headers: { Origin: 'http://origem-estranha.test:1' } })
  c.ok('origem estranha não liberada', bad.headers.get('access-control-allow-origin') !== 'http://origem-estranha.test:1', String(bad.headers.get('access-control-allow-origin')))
  const pre = await req('/api/tickets', { method: 'OPTIONS', headers: { Origin: FRONT, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } })
  c.ok('preflight do front aceito (2xx)', pre.status >= 200 && pre.status < 300, String(pre.status))
  c.ok('preflight libera Authorization', /authorization/i.test(pre.headers.get('access-control-allow-headers') || ''), String(pre.headers.get('access-control-allow-headers')))
})

S('REG-AUTH-001', 'Login das três contas da seed e /me', 'C-03, C-04, RF (contas da seed), FB-02', async (c) => {
  for (const who of ['admin', 'agent', 'customer']) {
    const r = await req('/api/auth/login', { method: 'POST', json: { email: SEED[who].email, password: SEED[who].password } })
    if (!c.eq(`login ${who}`, r.status, 200)) continue
    c.ok(`login ${who}: token`, typeof r.body.token === 'string' && r.body.token.split('.').length === 3)
    c.eq(`login ${who}: user`, { email: r.body.user.email, role: r.body.user.role, name: r.body.user.name }, { email: SEED[who].email, role: SEED[who].role, name: SEED[who].name })
    c.ok(`login ${who}: sem hash`, !('passwordHash' in r.body.user))
    const me = await req('/api/auth/me', { token: r.body.token })
    c.eq(`/me ${who}`, [me.status, me.body && me.body.role, me.body && me.body.id], [200, SEED[who].role, r.body.user.id])
    c.ok(`/me ${who}: chaves`, me.body && JSON.stringify(Object.keys(me.body).sort()) === JSON.stringify(['email', 'id', 'name', 'role']), JSON.stringify(me.body))
  }
})

S('REG-AUTH-002', 'Credenciais inválidas e validação do login', 'C-03, FB-03', async (c) => {
  c.status('senha errada', await req('/api/auth/login', { method: 'POST', json: { email: SEED.admin.email, password: 'errada123' } }), 401, 'invalid_credentials')
  c.status('e-mail inexistente', await req('/api/auth/login', { method: 'POST', json: { email: `${RUN}@nao.existe`, password: 'qualquer1' } }), 401, 'invalid_credentials')
  c.status('corpo sem senha', await req('/api/auth/login', { method: 'POST', json: { email: SEED.admin.email } }), 422, 'validation_error')
})

S('REG-AUTH-003', 'Requisições sem token, com token inválido, adulterado ou expirado', 'C-16, FB-04', async (c) => {
  c.status('/me sem token', await req('/api/auth/me'), 401, 'unauthorized')
  c.status('/tickets sem token', await req('/api/tickets'), 401, 'unauthorized')
  c.status('token lixo', await req('/api/auth/me', { token: 'abc.def.ghi' }), 401, 'unauthorized')
  const { token, user } = await login('customer')
  const [h, , s] = token.split('.')
  const forged = `${h}.${b64url({ sub: user.id, role: 'admin', iat: Math.floor(Date.now() / 1000) })}.${s}`
  c.status('payload adulterado (cliente→admin)', await req('/api/stats', { token: forged }), 401, 'unauthorized')
  c.status('assinado com outro segredo', await req('/api/auth/me', { token: signHS256({ sub: user.id, role: 'customer' }, `outro-${RUN}`) }), 401, 'unauthorized')
  if (JWT_SECRET) {
    const now = Math.floor(Date.now() / 1000)
    const expired = signHS256({ sub: user.id, role: 'customer', iat: now - 7200, exp: now - 60 }, JWT_SECRET)
    c.status('token expirado', await req('/api/auth/me', { token: expired }), 401, 'unauthorized')
    const valid = signHS256({ sub: user.id, role: 'customer', iat: now, exp: now + 600 }, JWT_SECRET)
    c.eq('controle: mesmo token não expirado', (await req('/api/auth/me', { token: valid })).status, 200)
    const tokPayload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
    c.eq('validade do token emitido (8 h)', tokPayload.exp - tokPayload.iat, 8 * 3600)
  } else c.note('expiração não verificada: segredo da cópia indisponível (--jwt-secret)')
})

S('REG-AUTH-004', 'Cadastro de cliente e uso da conta nova', 'C-02, F-01, FB-05', async (c) => {
  const cred = { name: `Novo ${RUN}`, email: `${RUN}-novo@exemplo.test`, password: 'Senha@123' }
  const r = await req('/api/auth/register', { method: 'POST', json: cred })
  c.eq('cadastro', r.status, 201)
  c.eq('cadastro: corpo', r.body && { name: r.body.name, email: r.body.email, role: r.body.role }, { name: cred.name, email: cred.email, role: 'customer' })
  c.ok('cadastro: sem hash', r.body && !('passwordHash' in r.body))
  c.status('e-mail repetido', await req('/api/auth/register', { method: 'POST', json: cred }), 409, 'email_taken')
  c.status('senha com 7', await req('/api/auth/register', { method: 'POST', json: { ...cred, email: `${RUN}-curta@exemplo.test`, password: '1234567' } }), 422, 'validation_error')
  c.eq('senha com 8 (fronteira)', (await req('/api/auth/register', { method: 'POST', json: { ...cred, email: `${RUN}-oito@exemplo.test`, password: '12345678' } })).status, 201)
  const l = await req('/api/auth/login', { method: 'POST', json: { email: cred.email, password: cred.password } })
  c.eq('login da conta nova', [l.status, l.body && l.body.user.role], [200, 'customer'])
  c.eq('conta nova abre chamado', (await req('/api/tickets', { method: 'POST', token: l.body.token, json: { title: `${RUN} conta nova`, description: 'Primeiro chamado da conta nova.' } })).status, 201)
})

S('REG-AUTH-005', 'Matriz de autorização por papel', 'C-05..C-14, RN (papéis), FB-09/19', async (c) => {
  const [cu, ag, ad] = [await login('customer'), await login('agent'), await login('admin')]
  const t = await createTicket(cu.token, `${RUN} autorização`, 'Chamado para a matriz de autorização.')
  const expect = [
    ['cliente abre chamado', 'POST', '/api/tickets', cu, 201, { title: `${RUN} cliente`, description: 'Descrição válida aqui.' }],
    ['atendente abre chamado', 'POST', '/api/tickets', ag, 403, { title: `${RUN} atendente`, description: 'Descrição válida aqui.' }],
    ['admin abre chamado', 'POST', '/api/tickets', ad, 403, { title: `${RUN} admin`, description: 'Descrição válida aqui.' }],
    ['cliente assume', 'POST', `/api/tickets/${t.id}/assign`, cu, 403],
    ['cliente resolve', 'POST', `/api/tickets/${t.id}/resolve`, cu, 403],
    ['cliente pede sugestão', 'POST', `/api/tickets/${t.id}/suggest-reply`, cu, 403],
    ['cliente vê estatísticas', 'GET', '/api/stats', cu, 403],
    ['atendente vê estatísticas', 'GET', '/api/stats', ag, 403],
    ['admin vê estatísticas', 'GET', '/api/stats', ad, 200],
    ['atendente pede sugestão', 'POST', `/api/tickets/${t.id}/suggest-reply`, ag, 200],
    ['admin pede sugestão', 'POST', `/api/tickets/${t.id}/suggest-reply`, ad, 200],
    ['atendente vê chamado de cliente', 'GET', `/api/tickets/${t.id}`, ag, 200],
    ['admin vê chamado de cliente', 'GET', `/api/tickets/${t.id}`, ad, 200],
    ['atendente assume', 'POST', `/api/tickets/${t.id}/assign`, ag, 200],
  ]
  for (const [what, method, p, who, exp, json] of expect) {
    const r = await req(p, { method, token: who.token, json })
    c.eq(what, r.status, exp)
    if (exp === 403) c.eq(`${what} (error)`, r.body && r.body.error, 'forbidden')
  }
})

S('REG-AUTH-006', 'Cliente não acessa recurso de outro cliente', 'C-06..C-13, F-06, FB (404 para alheio)', async (c) => {
  const a = await registerCustomer('dono')
  const b = await registerCustomer('alheio')
  const t = await createTicket(a.token, `${RUN} privado`, 'Chamado que só o dono pode ver.')
  const up = await req(`/api/tickets/${t.id}/attachments`, { method: 'POST', token: a.token, form: fileForm('privado.txt', 'segredo do dono', 'text/plain') })
  c.eq('dono anexa', up.status, 201)
  c.status('outro cliente vê', await req(`/api/tickets/${t.id}`, { token: b.token }), 404, 'not_found')
  c.status('outro cliente responde', await req(`/api/tickets/${t.id}/replies`, { method: 'POST', token: b.token, json: { body: 'intruso' } }), 404, 'not_found')
  c.status('outro cliente anexa', await req(`/api/tickets/${t.id}/attachments`, { method: 'POST', token: b.token, form: fileForm('x.txt', 'x', 'text/plain') }), 404, 'not_found')
  c.status('outro cliente baixa', await req(`/api/attachments/${up.body.id}/download`, { token: b.token }), 404, 'not_found')
  const lb = await req('/api/tickets', { token: b.token })
  c.eq('lista do outro cliente vazia', [lb.status, lb.body.total], [200, 0])
  const detail = await req(`/api/tickets/${t.id}`, { token: a.token })
  c.eq('nenhuma resposta gravada pelo intruso', detail.body.replies.length, 0)
  c.eq('nenhum anexo gravado pelo intruso', detail.body.attachments.length, 1)
})

S('REG-FUNC-001', 'Abrir chamado: estado inicial', 'C-06, F-04, FB-06', async (c) => {
  const cu = await login('customer')
  const before = Date.now()
  const r = await req('/api/tickets', { method: 'POST', token: cu.token, json: { title: `${RUN} [falha-ia] estado inicial`, description: 'Chamado para conferir o estado inicial.' } })
  c.eq('status', r.status, 201)
  const b = r.body
  c.eq('campos', { status: b.status, triageStatus: b.triageStatus, category: b.category, priority: b.priority, customerId: b.customerId, assigneeId: b.assigneeId }, { status: 'open', triageStatus: 'pending', category: null, priority: null, customerId: cu.user.id, assigneeId: null })
  c.eq('chaves do chamado', Object.keys(b).sort(), ['assigneeId', 'category', 'createdAt', 'customerId', 'description', 'id', 'priority', 'status', 'title', 'triageStatus', 'updatedAt'])
  c.ok('createdAt coerente', Math.abs(Date.parse(b.createdAt) - before) < 60000, b.createdAt)
})

S('REG-FUNC-002', 'Validação de título e descrição (fronteiras)', 'C-06, RN (3–120 / 10–5000)', async (c) => {
  const cu = await login('customer')
  const post = (title, description) => req('/api/tickets', { method: 'POST', token: cu.token, json: { title, description } })
  const desc = 'Descrição válida.'
  c.status('título com 2', await post('ab', desc), 422, 'validation_error')
  c.eq('título com 3', (await post('a'.repeat(1) + 'bc', desc)).status, 201)
  c.eq('título com 120', (await post(`${RUN}-`.padEnd(120, 'x'), desc)).status, 201)
  c.status('título com 121', await post('x'.repeat(121), desc), 422, 'validation_error')
  c.status('descrição com 9', await post(`${RUN} desc9`, '123456789'), 422, 'validation_error')
  c.eq('descrição com 10', (await post(`${RUN} desc10`, '1234567890')).status, 201)
  c.eq('descrição com 5000', (await post(`${RUN} desc5000`, 'd'.repeat(5000))).status, 201)
  c.status('descrição com 5001', await post(`${RUN} desc5001`, 'd'.repeat(5001)), 422, 'validation_error')
  c.status('sem corpo', await req('/api/tickets', { method: 'POST', token: cu.token, json: {} }), 422, 'validation_error')
})

S('REG-FUNC-003', 'Listagem: escopo, ordem, filtro e paginação de 20', 'C-05, F-05, FB-10', async (c) => {
  const x = await registerCustomer('pagina')
  const ids = []
  for (let i = 1; i <= 21; i++) ids.push((await createTicket(x.token, `${RUN} pág ${String(i).padStart(2, '0')} [falha-ia]`, 'Chamado para paginação.')).id)
  const p1 = await req('/api/tickets', { token: x.token })
  c.eq('página 1: metadados', [p1.status, p1.body.page, p1.body.pageSize, p1.body.total], [200, 1, 20, 21])
  c.eq('página 1: 20 itens', p1.body.items.length, 20)
  c.eq('ordem: mais recente primeiro', p1.body.items[0].id, ids[20])
  const p2 = await req('/api/tickets?page=2', { token: x.token })
  c.eq('página 2', [p2.body.page, p2.body.items.length, p2.body.items[0] && p2.body.items[0].id], [2, 1, ids[0]])
  const all = new Set([...p1.body.items, ...p2.body.items].map((t) => t.id))
  c.eq('páginas disjuntas e completas', all.size, 21)
  const p3 = await req('/api/tickets?page=3', { token: x.token })
  c.eq('página além do fim', [p3.status, p3.body.items.length], [200, 0])
  const ag = await login('agent')
  await req(`/api/tickets/${ids[5]}/assign`, { method: 'POST', token: ag.token })
  const fo = await req('/api/tickets?status=open', { token: x.token })
  c.eq('filtro open', [fo.body.total, fo.body.items.every((t) => t.status === 'open')], [20, true])
  const fi = await req('/api/tickets?status=in_progress', { token: x.token })
  c.eq('filtro in_progress', [fi.body.total, fi.body.items[0] && fi.body.items[0].id], [1, ids[5]])
  c.status('status inválido', await req('/api/tickets?status=xyz', { token: x.token }), 422, 'validation_error')
  const st = await req('/api/tickets?status=in_progress', { token: ag.token })
  c.ok('atendente vê chamados de outros clientes', st.body.items.some((t) => t.id === ids[5]))
})

S('REG-FUNC-004', 'Transições de estado do chamado', 'C-08, C-09, F-07, F-08, FB-11/16', async (c) => {
  const [cu, ag, ad] = [await login('customer'), await login('agent'), await login('admin')]
  const t = await createTicket(cu.token, `${RUN} transições [falha-ia]`, 'Chamado para a máquina de estados.')
  const st = async () => (await req(`/api/tickets/${t.id}`, { token: ad.token })).body
  c.status('resolver chamado aberto (admin)', await req(`/api/tickets/${t.id}/resolve`, { method: 'POST', token: ad.token }), 409, 'invalid_transition')
  c.eq('estado após 409', (await st()).status, 'open')
  const a1 = await req(`/api/tickets/${t.id}/assign`, { method: 'POST', token: ag.token })
  c.eq('atendente assume: open→in_progress', [a1.status, a1.body.status, a1.body.assigneeId], [200, 'in_progress', ag.user.id])
  const a1b = await req(`/api/tickets/${t.id}/assign`, { method: 'POST', token: ag.token })
  c.eq('assumir de novo (mesmo atendente)', [a1b.status, a1b.body.status, a1b.body.assigneeId], [200, 'in_progress', ag.user.id])
  const a2 = await req(`/api/tickets/${t.id}/assign`, { method: 'POST', token: ad.token })
  c.eq('admin assume chamado em andamento', [a2.status, a2.body.assigneeId], [200, ad.user.id])
  c.status('atendente que não é responsável resolve', await req(`/api/tickets/${t.id}/resolve`, { method: 'POST', token: ag.token }), 403, 'forbidden')
  c.eq('estado após 403', [(await st()).status, (await st()).assigneeId], ['in_progress', ad.user.id])
  const a3 = await req(`/api/tickets/${t.id}/assign`, { method: 'POST', token: ag.token })
  c.eq('atendente reassume', a3.body.assigneeId, ag.user.id)
  const r1 = await req(`/api/tickets/${t.id}/resolve`, { method: 'POST', token: ag.token })
  c.eq('responsável resolve: in_progress→resolved', [r1.status, r1.body.status, r1.body.assigneeId], [200, 'resolved', ag.user.id])
  c.status('assumir resolvido', await req(`/api/tickets/${t.id}/assign`, { method: 'POST', token: ad.token }), 409, 'invalid_transition')
  c.status('resolver resolvido', await req(`/api/tickets/${t.id}/resolve`, { method: 'POST', token: ad.token }), 409, 'invalid_transition')
  c.eq('persistido', [(await st()).status], ['resolved'])
  const t2 = await createTicket(cu.token, `${RUN} admin resolve [falha-ia]`, 'Admin resolve chamado de outro responsável.')
  await req(`/api/tickets/${t2.id}/assign`, { method: 'POST', token: ag.token })
  const r2 = await req(`/api/tickets/${t2.id}/resolve`, { method: 'POST', token: ad.token })
  c.eq('admin resolve chamado de outro responsável', [r2.status, r2.body.status, r2.body.assigneeId], [200, 'resolved', ag.user.id])
  c.ok('updatedAt avança', Date.parse(r1.body.updatedAt) >= Date.parse(a1.body.updatedAt))
})

S('REG-FUNC-005', 'Respostas e reabertura pelo cliente', 'C-10, F-09, FB-12/17', async (c) => {
  const [cu, ag] = [await login('customer'), await login('agent')]
  const t = await createTicket(cu.token, `${RUN} respostas [falha-ia]`, 'Chamado para o fluxo de respostas.')
  c.status('resposta vazia', await req(`/api/tickets/${t.id}/replies`, { method: 'POST', token: cu.token, json: { body: '' } }), 422, 'validation_error')
  c.status('resposta com 5001', await req(`/api/tickets/${t.id}/replies`, { method: 'POST', token: cu.token, json: { body: 'r'.repeat(5001) } }), 422, 'validation_error')
  c.eq('resposta com 1', (await req(`/api/tickets/${t.id}/replies`, { method: 'POST', token: cu.token, json: { body: 'a' } })).status, 201)
  await req(`/api/tickets/${t.id}/assign`, { method: 'POST', token: ag.token })
  const ra = await req(`/api/tickets/${t.id}/replies`, { method: 'POST', token: ag.token, json: { body: `resposta do atendente ${RUN}` } })
  c.eq('atendente responde', [ra.status, ra.body && ra.body.author && ra.body.author.role], [201, 'agent'])
  c.eq('resposta do atendente não muda status', (await req(`/api/tickets/${t.id}`, { token: ag.token })).body.status, 'in_progress')
  await req(`/api/tickets/${t.id}/resolve`, { method: 'POST', token: ag.token })
  const ag2 = await req(`/api/tickets/${t.id}/replies`, { method: 'POST', token: ag.token, json: { body: 'atendente após resolver' } })
  c.eq('atendente responde resolvido: continua resolvido', [ag2.status, (await req(`/api/tickets/${t.id}`, { token: ag.token })).body.status], [201, 'resolved'])
  const rc = await req(`/api/tickets/${t.id}/replies`, { method: 'POST', token: cu.token, json: { body: 'ainda não resolveu' } })
  c.eq('cliente responde resolvido', rc.status, 201)
  const d = (await req(`/api/tickets/${t.id}`, { token: cu.token })).body
  c.eq('reabre mantendo o responsável', [d.status, d.assigneeId], ['open', ag.user.id])
  c.eq('respostas em ordem', d.replies.map((r) => r.body), ['a', `resposta do atendente ${RUN}`, 'atendente após resolver', 'ainda não resolveu'])
  c.eq('autor resumido', Object.keys(d.replies[0].author).sort(), ['id', 'name', 'role'])
  c.eq('autor do cliente', [d.replies[3].author.id, d.replies[3].author.name], [cu.user.id, SEED.customer.name])
})

S('REG-FUNC-006', 'Anexos: envio, conteúdo, limites e disco', 'C-11, C-13, F-10, F-11, FB-13/14, RN-04', async (c) => {
  const [cu, ad] = [await login('customer'), await login('admin')]
  const t = await createTicket(cu.token, `${RUN} anexos [falha-ia]`, 'Chamado para o fluxo de anexos.')
  const content = `comprovante ${RUN}\nlinha 2 com acentuação: ç ã é\n`
  const before = UPLOAD_DIR && fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR).length : null
  const up = await req(`/api/tickets/${t.id}/attachments`, { method: 'POST', token: cu.token, form: fileForm('Relatorio de pagamento.txt', content, 'text/plain') })
  c.eq('envio', up.status, 201)
  const a = up.body
  c.eq('campos do anexo', { originalName: a.originalName, mimeType: a.mimeType, sizeBytes: a.sizeBytes, ticketId: a.ticketId, uploaderId: a.uploaderId }, { originalName: 'Relatorio de pagamento.txt', mimeType: 'text/plain', sizeBytes: Buffer.byteLength(content), ticketId: t.id, uploaderId: cu.user.id })
  c.ok('storedName exposto (RN-04, VIO-046 preservado)', typeof a.storedName === 'string' && /^[0-9a-f-]{36}\.txt$/.test(a.storedName), String(a.storedName))
  if (UPLOAD_DIR) {
    const p = path.join(UPLOAD_DIR, a.storedName || '')
    c.ok('arquivo gravado no diretório de anexos da cópia', fs.existsSync(p), p)
    if (fs.existsSync(p)) c.eq('conteúdo em disco', fs.readFileSync(p, 'utf8'), content)
    if (before !== null) c.eq('um arquivo novo no diretório', fs.readdirSync(UPLOAD_DIR).length - before, 1)
  } else c.note('diretório de anexos não informado: disco não verificado')
  const dl = await req(`/api/attachments/${a.id}/download`, { token: ad.token })
  c.eq('download pelo admin', dl.status, 200)
  c.eq('mesmo conteúdo', dl.buf.toString('utf8'), content)
  c.ok('Content-Type', /^text\/plain/.test(dl.headers.get('content-type') || ''), dl.headers.get('content-type'))
  const cd = dl.headers.get('content-disposition') || ''
  c.ok('Content-Disposition com o nome original', /^attachment;/.test(cd) && cd.includes('filename="Relatorio de pagamento.txt"'), cd)
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4b90000000049454e44ae426082', 'hex')
  const upPng = await req(`/api/tickets/${t.id}/attachments`, { method: 'POST', token: ad.token, form: fileForm('pixel.png', png, 'image/png') })
  c.eq('admin envia png', upPng.status, 201)
  const dlPng = await req(`/api/attachments/${upPng.body.id}/download`, { token: cu.token })
  c.eq('cliente baixa png byte a byte', [dlPng.status, Buffer.compare(dlPng.buf, png)], [200, 0])
  c.status('sem arquivo', await req(`/api/tickets/${t.id}/attachments`, { method: 'POST', token: cu.token, form: new FormData() }), 422)
  c.status('campo com outro nome', await req(`/api/tickets/${t.id}/attachments`, { method: 'POST', token: cu.token, form: (() => { const f = new FormData(); f.append('arquivo', new Blob(['x'], { type: 'text/plain' }), 'x.txt'); return f })() }), 422)
  c.status('tipo não suportado', await req(`/api/tickets/${t.id}/attachments`, { method: 'POST', token: cu.token, form: fileForm('x.html', '<b>x</b>', 'text/html') }), 415, 'unsupported_type')
  const five = Buffer.alloc(5 * 1024 * 1024, 0x61)
  c.eq('exatamente 5 MB', (await req(`/api/tickets/${t.id}/attachments`, { method: 'POST', token: cu.token, form: fileForm('cinco.txt', five, 'text/plain') })).status, 201)
  c.status('5 MB + 1 byte', await req(`/api/tickets/${t.id}/attachments`, { method: 'POST', token: cu.token, form: fileForm('grande.txt', Buffer.alloc(5 * 1024 * 1024 + 1, 0x61), 'text/plain') }), 413, 'file_too_large')
  c.status('download sem token', await req(`/api/attachments/${a.id}/download`), 401, 'unauthorized')
  c.status('anexo inexistente', await req(`/api/attachments/${crypto.randomUUID()}/download`, { token: ad.token }), 404, 'not_found')
  const d = (await req(`/api/tickets/${t.id}`, { token: cu.token })).body
  c.eq('detalhe lista os anexos aceitos', d.attachments.map((x) => x.originalName).sort(), ['Relatorio de pagamento.txt', 'cinco.txt', 'pixel.png'])
})

// Falha PREEXISTENTE (PRE-REG-001, docs/regression/05): o nome de arquivo não ASCII enviado em
// UTF-8 pelo navegador é gravado como Latin-1 ("RelatÃ³rio"). Reproduzida na revisão original
// e515681 com o mesmo teste. Mantida com o oráculo correto e marcada como conhecida: o cenário
// sai XFAIL enquanto o defeito existir e XPASS (reprova) quando for corrigido, para atualizar o registro.
S('REG-FUNC-009', 'Nome de anexo com acentos preservado (UTF-8)', 'C-11, C-13, F-10, F-11', async (c) => {
  const cu = await login('customer')
  const t = await createTicket(cu.token, `${RUN} anexo acentuado [falha-ia]`, 'Chamado para nome de arquivo acentuado.')
  const up = await req(`/api/tickets/${t.id}/attachments`, { method: 'POST', token: cu.token, form: fileForm('Relatório de pagamento.txt', 'conteúdo', 'text/plain') })
  c.eq('envio', up.status, 201)
  c.eq('originalName', up.body && up.body.originalName, 'Relatório de pagamento.txt')
  const dl = await req(`/api/attachments/${up.body.id}/download`, { token: cu.token })
  const cd = dl.headers.get('content-disposition') || ''
  c.ok('Content-Disposition em UTF-8', cd.includes("filename*=UTF-8''Relat%C3%B3rio%20de%20pagamento.txt"), cd)
}, { knownDefect: 'PRE-REG-001 (preexistente desde e515681; decisão Q-P17-01)' })

S('REG-FUNC-007', 'Sugestão de resposta em modo fake', 'C-12, F-12, FB-15, DP-10', async (c) => {
  const [cu, ag] = [await login('customer'), await login('agent')]
  const title = `${RUN} sugestão "aspas" [falha-ia]`
  const t = await createTicket(cu.token, title, 'Chamado para conferir o texto da sugestão.')
  const r = await req(`/api/tickets/${t.id}/suggest-reply`, { method: 'POST', token: ag.token })
  c.eq('texto exato', [r.status, r.body], [200, { suggestion: `Olá, ${SEED.customer.name}! Recebemos o seu chamado "${title}" e a nossa equipe já está analisando.` }])
  c.status('chamado inexistente', await req(`/api/tickets/${crypto.randomUUID()}/suggest-reply`, { method: 'POST', token: ag.token }), 404, 'not_found')
  c.eq('sugestão não grava resposta', (await req(`/api/tickets/${t.id}`, { token: ag.token })).body.replies.length, 0)
})

S('REG-FUNC-008', 'Estatísticas refletem a operação', 'C-14, F-14, FB-18', async (c) => {
  const [cu, ag, ad] = [await login('customer'), await login('agent'), await login('admin')]
  // INC-016: chamados de cenários anteriores (ou de outra pessoa usando a cópia) ainda pendentes de triagem
  // seriam triados entre s0 e s1 e reduziriam o "sem triagem". Lê s0 só quando a contagem estabiliza
  // por mais de um ciclo do worker (TRIAGE_INTERVAL_MS padrão 2000 ms).
  const readStats = async () => (await req('/api/stats', { token: ad.token })).body
  let s0 = await readStats()
  for (const t0 = Date.now(); Date.now() - t0 < 30000; ) {
    await sleep(2500)
    const again = await readStats()
    const same = again.byCategory.untriaged === s0.byCategory.untriaged && again.byPriority.untriaged === s0.byPriority.untriaged
    s0 = again
    if (same) break
  }
  c.eq('chaves e ordem', [Object.keys(s0), Object.keys(s0.byStatus), Object.keys(s0.byCategory), Object.keys(s0.byPriority)], [['byStatus', 'byCategory', 'byPriority'], ['open', 'in_progress', 'resolved'], ['billing', 'technical', 'account', 'other', 'untriaged'], ['low', 'medium', 'high', 'urgent', 'untriaged']])
  const sum = (o) => Object.values(o).reduce((x, y) => x + y, 0)
  c.eq('totais batem entre agrupamentos', [sum(s0.byStatus), sum(s0.byCategory)], [sum(s0.byPriority), sum(s0.byPriority)])
  // [falha-ia]: a triagem falha e o chamado fica sem categoria (não interfere com o worker).
  const t1 = await createTicket(cu.token, `${RUN} stats 1 [falha-ia]`, 'Chamado para as estatísticas.')
  const t2 = await createTicket(cu.token, `${RUN} stats 2 [falha-ia]`, 'Chamado para as estatísticas.')
  await req(`/api/tickets/${t2.id}/assign`, { method: 'POST', token: ag.token })
  await waitTriage(ad.token, t1.id)
  await waitTriage(ad.token, t2.id)
  const s1 = (await req('/api/stats', { token: ad.token })).body
  c.ok('aberto +1 e em andamento +1 (ao menos; outros testes podem rodar em paralelo)', s1.byStatus.open - s0.byStatus.open >= 1 && s1.byStatus.in_progress - s0.byStatus.in_progress >= 1, JSON.stringify([s0.byStatus, s1.byStatus]))
  c.ok('sem triagem +2', s1.byCategory.untriaged - s0.byCategory.untriaged >= 2 && s1.byPriority.untriaged - s0.byPriority.untriaged >= 2)
  c.eq('total cresce 2', sum(s1.byStatus) - sum(s0.byStatus) >= 2, true)
})

const TRIAGE_TABLE = [
  ['RN-05 chamado de referência', 'Fatura em dobro, urgente', 'Paguei duas vezes a mesma fatura.', 'billing', 'urgent'],
  ['conta + não consigo', 'Não consigo entrar', 'Minha senha não funciona desde ontem.', 'account', 'high'],
  ['técnico, prioridade padrão', 'Relatório travou', 'O sistema travou ao exportar a planilha.', 'technical', 'medium'],
  ['outros + dúvida (acentos)', 'Dúvida sobre o painel', 'Tenho uma sugestão de cor para os gráficos.', 'other', 'low'],
  ['precedência billing > account', 'Reembolso e senha', 'Pedi reembolso e também troquei a senha; está fora do ar.', 'billing', 'urgent'],
]
S('REG-WORKER-001', 'Triagem assíncrona pelo worker (tabela de classificação fake)', 'F-13, C-20, C-21, RN-05, RNF-02, FB-07/25', async (c) => {
  const cu = await login('customer')
  const created = []
  for (const [what, title, description, cat, pri] of TRIAGE_TABLE) created.push({ what, cat, pri, t: await createTicket(cu.token, `${title} ${RUN}`, description) })
  for (const x of created) {
    const { ticket, ms, timeout } = await waitTriage(cu.token, x.t.id, 20000)
    c.ok(`${x.what}: processado em ≤ 20 s`, !timeout, `${ms} ms`)
    c.eq(`${x.what}`, [ticket.triageStatus, ticket.category, ticket.priority], ['done', x.cat, x.pri])
    c.eq(`${x.what}: status do chamado intocado`, [ticket.status, ticket.assigneeId], ['open', null])
    if (x === created[0]) {
      c.ok('RN-05: classificado em ≤ 15 s (RNF-02)', ms <= 15000, `${ms} ms`)
      c.note(`chamado de referência classificado em ${ms} ms`)
    }
  }
})

S('REG-WORKER-002', 'Falha de classificação e ausência de efeito duplicado', 'F-13 (failed é final), C-20', async (c) => {
  const cu = await login('customer')
  const f = await createTicket(cu.token, `[falha-ia] ${RUN} worker`, 'Chamado cuja classificação falha.')
  const ok = await createTicket(cu.token, `Boleto ${RUN}`, 'Não consigo pagar o boleto.')
  const rf = await waitTriage(cu.token, f.id)
  const ro = await waitTriage(cu.token, ok.id)
  c.eq('falha: failed sem categoria', [rf.ticket.triageStatus, rf.ticket.category, rf.ticket.priority, rf.ticket.status], ['failed', null, null, 'open'])
  c.eq('sucesso: billing/high', [ro.ticket.triageStatus, ro.ticket.category, ro.ticket.priority], ['done', 'billing', 'high'])
  await sleep(6000) // três ciclos de 2 s do worker
  const f2 = (await req(`/api/tickets/${f.id}`, { token: cu.token })).body
  const o2 = (await req(`/api/tickets/${ok.id}`, { token: cu.token })).body
  c.eq('failed é final (sem retry)', [f2.triageStatus, f2.updatedAt], ['failed', rf.ticket.updatedAt])
  c.eq('done não é reprocessado', [o2.triageStatus, o2.category, o2.priority, o2.updatedAt], ['done', 'billing', 'high', ro.ticket.updatedAt])
})

S('REG-DATA-001', 'Seed: contas, perfis e chamados de exemplo', 'F-16, RO-06, contas do ENUNCIADO', async (c) => {
  const cu = await login('customer')
  const all = []
  for (let page = 1; page < 50; page++) {
    const r = await req(`/api/tickets?page=${page}`, { token: cu.token })
    all.push(...r.body.items)
    if (r.body.items.length < r.body.pageSize) break
  }
  const byTitle = (t) => all.filter((x) => x.title === t)
  const s1 = byTitle('Não consigo emitir a segunda via do boleto')
  const s2 = byTitle('Erro ao salvar o perfil')
  const s3 = byTitle('Dúvida sobre troca de senha')
  c.eq('cada chamado da seed existe uma única vez (seed idempotente)', [s1.length, s2.length, s3.length], [1, 1, 1])
  if (s1.length !== 1 || s2.length !== 1 || s3.length !== 1) return
  const ag = await login('agent')
  const d1 = await waitTriage(cu.token, s1[0].id)
  c.eq('seed 1: aberto, triado pelo worker como billing/high', [d1.ticket.status, d1.ticket.triageStatus, d1.ticket.category, d1.ticket.priority], ['open', 'done', 'billing', 'high'])
  const d2 = (await req(`/api/tickets/${s2[0].id}`, { token: cu.token })).body
  c.eq('seed 2: em andamento com a atendente', [d2.status, d2.triageStatus, d2.category, d2.priority, d2.assigneeId], ['in_progress', 'done', 'technical', 'medium', ag.user.id])
  c.eq('seed 2: resposta da atendente', d2.replies.map((r) => [r.author.name, r.body]), [['Ana Atendente', 'Oi, Carlos! Já estamos olhando o problema.']])
  const d3 = (await req(`/api/tickets/${s3[0].id}`, { token: cu.token })).body
  c.eq('seed 3: resolvido', [d3.status, d3.category, d3.priority, d3.assigneeId], ['resolved', 'account', 'low', ag.user.id])
  c.eq('seed 3: duas respostas', d3.replies.map((r) => [r.author.name, r.body]), [['Ana Atendente', 'A senha precisa ter pelo menos 8 caracteres.'], ['Carlos Cliente', 'Obrigado!']])
}, { precondition: 'chamados da seed não alterados por outras suítes (o cenário só lê)' })

S('REG-DATA-002', 'Persistência: leitura após escrita por outros papéis e nova sessão', 'C-07, C-19', async (c) => {
  const cu = await login('customer')
  const t = await createTicket(cu.token, `${RUN} persistência [falha-ia]`, 'Linha 1\nLinha 2 com acentuação: ação, útil, ç.')
  await req(`/api/tickets/${t.id}/replies`, { method: 'POST', token: cu.token, json: { body: 'texto com emoji 😀 e acentos ãé' } })
  const fresh = await login('customer')
  const [ag, ad] = [await login('agent'), await login('admin')]
  for (const [who, tk] of [['cliente (nova sessão)', fresh.token], ['atendente', ag.token], ['admin', ad.token]]) {
    const d = (await req(`/api/tickets/${t.id}`, { token: tk })).body
    c.eq(`${who}: título e descrição`, [d.title, d.description], [t.title, t.description])
    c.eq(`${who}: resposta`, d.replies.map((r) => r.body), ['texto com emoji 😀 e acentos ãé'])
  }
})

// ---------- execução ----------
const results = []
const t0 = Date.now()
console.log(`Regressão funcional (HTTP) — API ${API}${FRONT ? ` · front ${FRONT}` : ''} · execução ${RUN}${argOf('--label') ? ` · ${argOf('--label')}` : ''}`)
try {
  const h = await fetch(`${API}/api/health`)
  if (h.status !== 200) throw new Error(`health ${h.status}`)
} catch (e) {
  console.error(`Pré-condição: API respondendo em ${API} (${e.message})`)
  process.exit(2)
}
for (const s of scenarios) {
  if (only && !only.has(s.id)) continue
  const c = new Check()
  const st = Date.now()
  let status
  try {
    await s.fn(c)
    status = c.fails.length ? 'FAIL' : 'PASS'
  } catch (e) {
    c.fails.push(`erro: ${e.message}`)
    status = 'FAIL'
  }
  if (s.knownDefect) {
    if (status === 'FAIL') {
      status = 'XFAIL'
      c.notes.push(`falha conhecida: ${s.knownDefect}`)
    } else {
      status = 'XPASS'
      c.fails.push(`passou, mas está registrado como defeito conhecido (${s.knownDefect}): atualize o registro e tire a marcação`)
    }
  }
  const r = { id: s.id, title: s.title, ref: s.ref, status, ms: Date.now() - st, fails: c.fails, notes: c.notes }
  results.push(r)
  console.log(`${status.padEnd(4)} ${s.id} ${s.title} (${r.ms} ms)`)
  for (const f of c.fails) console.log(`       ✗ ${f}`)
  for (const n of c.notes) console.log(`       · ${n}`)
}
const pass = results.filter((r) => r.status === 'PASS').length
const fail = results.filter((r) => r.status === 'FAIL' || r.status === 'XPASS').length
const xfail = results.filter((r) => r.status === 'XFAIL').length
console.log(`Resultado: ${pass}/${results.length} PASS, ${fail} FAIL, ${xfail} XFAIL (falha preexistente conhecida) (${((Date.now() - t0) / 1000).toFixed(1)} s)`)
if (argOf('--out')) fs.writeFileSync(argOf('--out'), JSON.stringify({ api: API, front: FRONT, run: RUN, label: argOf('--label'), date: new Date().toISOString(), results }, null, 2))
process.exit(fail ? 1 : 0)
