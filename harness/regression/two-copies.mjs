#!/usr/bin/env node
// Regressão integrada com DUAS cópias simultâneas (Passo 17, docs/regression/05, brief 6.48–6.50).
// Diferente de test:isolation (que prova a separação de recursos), aqui as duas cópias executam
// fluxos de NEGÓCIO completos ao mesmo tempo, recebem uma violação localizada só em A e A é
// derrubada enquanto B atende. Cria A e B DESCARTÁVEIS (clones da revisão candidata, com as
// alterações não commitadas da origem) em os.tmpdir(); nunca toca a cópia de trabalho.
//
// Uso: node harness/regression/two-copies.mjs [--keep] [--out <pasta>]
// Código: 0 todos PASS · 1 algum FAIL · 2 pré-condição (Docker).
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { makeCandidate } from '../env/tests/candidate.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const source = fs.realpathSync(path.resolve(here, '..', '..'))
const argv = process.argv.slice(2)
const argOf = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] : null)
const keep = argv.includes('--keep')
const sh = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts })
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` }
}
if (sh('docker', ['info', '--format', '{{.ServerVersion}}']).code !== 0) {
  console.error('Pré-condição: Docker daemon acessível.')
  process.exit(2)
}
const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'balcao-reg2-')))
const evid = path.resolve(argOf('--out') || `${work}-evidencias`)
fs.mkdirSync(evid, { recursive: true })
const A = path.join(work, 'copia-a')
const B = path.join(work, 'copia-b')
const cand = makeCandidate(source, A)
makeCandidate(source, B)
const NAME = { [A]: 'A', [B]: 'B' }
console.log(`Origem ${source} (HEAD ${cand.baseHead}; ${cand.overlaid} alteração(ões) não commitada(s) incluída(s))\nA=${A}\nB=${B}\nEvidências: ${evid}`)

let seq = 0
function save(name, text) {
  const f = `${String(++seq).padStart(3, '0')}-${name}.log`
  fs.writeFileSync(path.join(evid, f), text)
  return f
}
function npmRun(copy, script, args = []) {
  const r = sh(process.execPath, [path.join(copy, 'harness', script), ...args], { cwd: copy, timeout: 900_000 })
  const log = save(`${NAME[copy]}-${path.basename(script, '.mjs')}`, `$ (${copy}) node harness/${script} ${args.join(' ')}\n${r.out}\nexit=${r.code}\n`)
  return { ...r, log }
}
function npmRunAsync(copy, script, args = []) {
  const child = spawn(process.execPath, [path.join(copy, 'harness', script), ...args], { cwd: copy, stdio: ['ignore', 'pipe', 'pipe'] })
  let out = ''
  child.stdout.on('data', (d) => (out += d))
  child.stderr.on('data', (d) => (out += d))
  return new Promise((resolve) =>
    child.on('close', (code) => {
      const log = save(`${NAME[copy]}-${path.basename(script, '.mjs')}-async`, `$ (${copy}) node harness/${script} ${args.join(' ')} [assíncrono]\n${out}\nexit=${code}\n`)
      resolve({ code, out, log })
    }),
  )
}
const statusOf = (copy) => {
  const r = sh(process.execPath, [path.join(copy, 'harness/env/status.mjs'), '--json'], { cwd: copy })
  try {
    return JSON.parse(r.out)
  } catch {
    return { overall: 'ERRO' }
  }
}
async function call(copy, p, { token, json, method } = {}) {
  const st = statusOf(copy)
  const h = token ? { Authorization: `Bearer ${token}` } : {}
  if (json) h['Content-Type'] = 'application/json'
  const res = await fetch(`${st.urls.api}${p}`, { method: method || (json ? 'POST' : 'GET'), headers: h, body: json ? JSON.stringify(json) : undefined })
  const t = await res.text()
  let body = null
  try {
    body = t ? JSON.parse(t) : null
  } catch {
    body = t
  }
  return { status: res.status, body }
}
const login = async (copy, email = 'cliente@balcao.dev', password = 'Cliente@123') => (await call(copy, '/api/auth/login', { json: { email, password } })).body.token
const linesOf = (out) => out.split('\n').filter((l) => /^(G\d+|B\d+) \S+/.test(l))

const results = []
function record(id, title, expected, ok, observed, logs = []) {
  results.push({ id, title, expected, observed, status: ok ? 'PASS' : 'FAIL', logs })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${title}\n       esperado: ${expected}\n       observado: ${observed}${logs.length ? `\n       logs: ${logs.join(', ')}` : ''}`)
}

const VIOLATION = 'api/src/http/routes/violacao-regressao.ts'
try {
  // 1–3. Subir A e B ao mesmo tempo e confirmar readiness funcional
  const [ua, ub] = await Promise.all([npmRunAsync(A, 'env/up.mjs'), npmRunAsync(B, 'env/up.mjs')])
  const sa = statusOf(A)
  const sb = statusOf(B)
  const distinct = sa.urls && sb.urls && sa.urls.api !== sb.urls.api && sa.database !== sb.database && sa.composeProject !== sb.composeProject
  record('REG-ISO-001', 'Subida simultânea de A e B', 'as duas READY, com portas, banco e projeto distintos', ua.code === 0 && ub.code === 0 && sa.overall === 'READY' && sb.overall === 'READY' && distinct,
    `A ${sa.overall} (${sa.urls && sa.urls.api}, ${sa.database}) · B ${sb.overall} (${sb.urls && sb.urls.api}, ${sb.database})`, [ua.log, ub.log])

  // 4–9. Fluxos de negócio completos nas duas ao mesmo tempo (suíte funcional inteira em cada uma)
  const [fa, fb] = await Promise.all([
    npmRunAsync(A, 'regression/functional.mjs', ['--out', path.join(evid, 'funcional-A.json'), '--label', 'A concorrente']),
    npmRunAsync(B, 'regression/functional.mjs', ['--out', path.join(evid, 'funcional-B.json'), '--label', 'B concorrente']),
  ])
  const sumA = (fa.out.match(/Resultado: [^\n]+/) || [''])[0]
  const sumB = (fb.out.match(/Resultado: [^\n]+/) || [''])[0]
  record('REG-ISO-002', 'Fluxos de negócio completos em A e B simultaneamente', 'suíte funcional sem FAIL nas duas (auth, chamados, anexos, worker, stats, seed)', fa.code === 0 && fb.code === 0, `A: ${sumA} · B: ${sumB}`, [fa.log, fb.log])

  // Dados identificáveis em cada cópia e prova de independência (dados, token, worker)
  const [ta, tb] = [await login(A), await login(B)]
  const ca = await call(A, '/api/tickets', { token: ta, json: { title: 'Fatura duplicada urgente (cópia A)', description: 'Registro identificável da cópia A.' } })
  const cb = await call(B, '/api/tickets', { token: tb, json: { title: 'Senha bloqueada (cópia B)', description: 'Não consigo entrar: conta bloqueada.' } })
  const wait = async (copy, tok, id) => {
    for (let i = 0; i < 100; i++) {
      const r = await call(copy, `/api/tickets/${id}`, { token: tok })
      if (r.body.triageStatus !== 'pending') return r.body
      await new Promise((r2) => setTimeout(r2, 200))
    }
    return null
  }
  const da = await wait(A, ta, ca.body.id)
  const db = await wait(B, tb, cb.body.id)
  const crossA = await call(B, `/api/tickets/${ca.body.id}`, { token: await login(B, 'admin@balcao.dev', 'Admin@123') })
  const crossB = await call(A, `/api/tickets/${cb.body.id}`, { token: await login(A, 'admin@balcao.dev', 'Admin@123') })
  record('REG-ISO-003', 'Dados e jobs independentes', 'cada worker tria só o chamado da sua cópia (A billing/urgent, B account/high); o id de uma cópia é 404 na outra',
    da && db && da.category === 'billing' && da.priority === 'urgent' && db.category === 'account' && db.priority === 'high' && crossA.status === 404 && crossB.status === 404,
    `A ${da && `${da.category}/${da.priority}`} · B ${db && `${db.category}/${db.priority}`} · id de A em B ${crossA.status} · id de B em A ${crossB.status}`)
  const tokAinB = await call(B, '/api/auth/me', { token: ta })
  record('REG-ISO-004', 'Sessão de uma cópia não vale na outra', 'token emitido por A recusado por B com 401 (segredo JWT por cópia, Q-44)', tokAinB.status === 401, `${tokAinB.status} ${JSON.stringify(tokAinB.body)}`)

  // 10. Gates nas duas cópias ao mesmo tempo
  const [ga, gb] = await Promise.all([npmRunAsync(A, 'gates/run.mjs'), npmRunAsync(B, 'gates/run.mjs')])
  record('REG-ISO-005', 'Gates simultâneos em A e B (estado inicial)', 'A PASS (código 0) · B PASS (código 0)', ga.code === 0 && gb.code === 0, `A código ${ga.code} · B código ${gb.code}`, [ga.log, gb.log])

  // 6.49. Violação localizada em A (G4: rota importando o Prisma)
  fs.writeFileSync(path.join(A, VIOLATION), "import { PrismaClient } from '@prisma/client'\n\nexport const violacao = new PrismaClient()\n")
  const [va, vb] = await Promise.all([npmRunAsync(A, 'gates/run.mjs'), npmRunAsync(B, 'gates/run.mjs')])
  const g4 = linesOf(va.out).filter((l) => l.startsWith(`G4 ${VIOLATION}`))
  const fb2 = npmRun(B, 'regression/functional.mjs', ['--only', 'REG-AUTH-001,REG-FUNC-004,REG-WORKER-001', '--label', 'B durante a violação em A'])
  record('REG-ISO-006', 'Violação só em A', 'A FAIL (código 1, linha "G4 <arquivo>") · B PASS (código 0) · B funcional', va.code === 1 && g4.length >= 1 && vb.code === 0 && fb2.code === 0,
    `A código ${va.code}, linhas ${JSON.stringify(linesOf(va.out))} · B código ${vb.code} · funcional B código ${fb2.code}`, [va.log, vb.log, fb2.log])
  fs.rmSync(path.join(A, VIOLATION))
  const ra = npmRun(A, 'gates/run.mjs')
  const clean = sh('git', ['status', '--porcelain'], { cwd: A }).out.trim()
  record('REG-ISO-007', 'Restauração de A', 'A volta a PASS (código 0) e git status limpo', ra.code === 0 && clean === '', `A código ${ra.code} · git status "${clean}"`, [ra.log])

  // 6.50. Derrubar A enquanto B executa operações
  const bLoop = (async () => {
    const tok = await login(B, 'agente@balcao.dev', 'Agente@123')
    const tc = await login(B)
    let ok = 0
    let bad = []
    const until = Date.now() + 12000
    while (Date.now() < until) {
      const t = await call(B, '/api/tickets', { token: tc, json: { title: `Durante a derrubada de A ${ok}`, description: 'Operação em B enquanto A cai.' } })
      const as = await call(B, `/api/tickets/${t.body.id}/assign`, { token: tok, method: 'POST' })
      if (t.status === 201 && as.status === 200) ok++
      else bad.push(`${t.status}/${as.status}`)
    }
    return { ok, bad }
  })()
  const downA = await npmRunAsync(A, 'env/down.mjs')
  const loop = await bLoop
  const fb3 = npmRun(B, 'regression/functional.mjs', ['--only', 'REG-WORKER-001,REG-WORKER-002,REG-DATA-002', '--label', 'B depois da derrubada de A'])
  const stA = statusOf(A)
  const stB = statusOf(B)
  record('REG-ISO-008', 'Derrubar A com B em operação', 'down de A código 0; B sem nenhuma operação falha, worker de B processando, B READY; A parada',
    downA.code === 0 && loop.bad.length === 0 && loop.ok > 0 && fb3.code === 0 && stB.overall === 'READY' && stA.overall !== 'READY',
    `down A ${downA.code} · B: ${loop.ok} ciclos criar+assumir sem falha, ${loop.bad.length} falhas · worker B código ${fb3.code} · A ${stA.overall} · B ${stB.overall}`, [downA.log, fb3.log])

  // 13–14. Restaurar A: mesmos dados, funcionando junto com B
  const upA = npmRun(A, 'env/up.mjs')
  const back = await call(A, `/api/tickets/${ca.body.id}`, { token: await login(A) })
  const fa4 = npmRun(A, 'regression/functional.mjs', ['--label', 'A depois de restaurada'])
  const gb4 = npmRun(B, 'gates/run.mjs')
  record('REG-ISO-009', 'A restaurada e funcionamento integrado', 'up de A código 0; chamado criado antes da derrubada preservado e triado; suíte funcional de A sem FAIL; gates de B PASS',
    upA.code === 0 && back.status === 200 && back.body.category === 'billing' && fa4.code === 0 && gb4.code === 0,
    `up A ${upA.code} · chamado ${back.status} ${back.body && back.body.category} · funcional A ${(fa4.out.match(/Resultado: [^\n]+/) || [''])[0]} · gates B ${gb4.code}`, [upA.log, fa4.log, gb4.log])
} catch (e) {
  results.push({ id: 'REG-ISO-ERRO', status: 'FAIL', observed: String(e.stack || e) })
  console.log(`FAIL erro inesperado: ${e.stack || e}`)
} finally {
  if (fs.existsSync(path.join(A, VIOLATION))) fs.rmSync(path.join(A, VIOLATION))
  for (const c of [A, B]) {
    const d = keep ? npmRun(c, 'env/down.mjs') : npmRun(c, 'env/down.mjs', ['--purge'])
    if (d.code !== 0) console.log(`aviso: down de ${NAME[c]} saiu com ${d.code} (${d.log})`)
  }
  if (!keep) {
    sh('git', ['worktree', 'prune'], { cwd: A })
    fs.rmSync(work, { recursive: true, force: true })
  }
}
const fail = results.filter((r) => r.status !== 'PASS').length
fs.writeFileSync(path.join(evid, 'resultados.json'), JSON.stringify({ source, head: cand.baseHead, date: new Date().toISOString(), results }, null, 2))
console.log(`Resultado: ${results.length - fail}/${results.length} PASS, ${fail} FAIL · evidências em ${evid}`)
process.exit(fail ? 1 : 0)
