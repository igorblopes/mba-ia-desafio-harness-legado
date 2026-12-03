#!/usr/bin/env node
// npm run up — prepara e sobe o ambiente DESTA cópia (architecture/05 §2, 06 §1.1; isolamento: docs/isolation/06).
// Códigos: 0 disponível · 1 falha de execução · 2 pré-requisito/configuração/uso/trava · 130 interrompido.
import fs from 'node:fs'
import path from 'node:path'
import { ensureStateDirs, paths, resolveConfig, root, writeJsonAtomic } from './lib/context.mjs'
import { dbStatus, dbDown, dbUp, ownedProjects, orphanInstances, projectOwner } from './lib/compose.mjs'
import { ensureTestDatabase, generateClient, migrate, seed } from './lib/database.mjs'
import { activateHooks } from './lib/hooks.mjs'
import { applyEnv, planEnv } from './lib/envfile.mjs'
import { installPackage, installState, packagesToInstall } from './lib/install.mjs'
import { INSTANCE_SCHEMA, readInstanceState } from './lib/instance.mjs'
import { acquireLock } from './lib/lock.mjs'
import { EXIT, OpError, out, printError, setLogFile, tail } from './lib/output.mjs'
import { allocatePorts, isPortFree, nextFreePort } from './lib/ports.mjs'
import { runPreflight } from './lib/preflight.mjs'
import {
  SERVICES, envHash, ownership, readRecord, removeRecord, serviceSpec, startService, stopService,
  unmanagedProcesses, waitReady,
} from './lib/processes.mjs'

const MAX_PORT_ATTEMPTS = 3 // tentativas por serviço quando a porta é tomada entre a alocação e o uso
const startedThisRun = []
let config = null
let identity = null
let explicitPorts = {}
let portSource = {}
let createdAt = null
let interrupted = false
let began = false // true depois que a subida começa a alterar o ambiente

function setState(status, extra = {}) {
  let prev = {}
  try {
    prev = JSON.parse(fs.readFileSync(paths.stateFile, 'utf8'))
  } catch {
    // sem estado anterior (ou corrompido): recriado
  }
  writeJsonAtomic(paths.stateFile, { ...prev, instanceId: identity?.id, status, updatedAt: new Date().toISOString(), ...extra })
}

function writeInstance() {
  writeJsonAtomic(paths.instanceFile, {
    schema: INSTANCE_SCHEMA,
    id: identity.id,
    slug: identity.slug,
    hash: identity.hash,
    idSource: identity.source,
    root,
    rootKey: identity.rootKey,
    composeProject: config.composeProject,
    dbName: config.db.name,
    ports: config.ports,
    portSource,
    uploadDir: config.uploadDir,
    createdAt,
    updatedAt: new Date().toISOString(),
  })
}

// Em falha/interrupção: encerra só o que esta execução iniciou. O container e os dados
// são mantidos; processos que já estavam no ar e não foram tocados continuam.
async function rollback() {
  for (const name of [...startedThisRun].reverse()) {
    const r = await stopService(name, config?.timeouts.stop ?? 10_000)
    out.step('ROLLBACK', `${name}: ${r.result}`)
  }
  startedThisRun.length = 0
}

function onSignal(signal) {
  if (interrupted) return
  interrupted = true
  out.line('')
  out.step('UP', `interrompido (${signal}); encerrando o que esta execução iniciou`)
  rollback().finally(() => {
    if (began) setState('failed', { lastUp: { finishedAt: new Date().toISOString(), result: 'interrupted' } })
    process.exit(EXIT.INTERRUPTED)
  })
}

function parseArgs(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    out.line('Uso: npm run up   (sem argumentos). Veja docs/isolation/06-instance-lifecycle.md')
    process.exit(EXIT.OK)
  }
  if (argv.length) throw new OpError('uso', `argumento desconhecido: ${argv.join(' ')}`, { code: EXIT.PREREQ, fix: 'Rode "npm run up" sem argumentos.' })
}

// Porta de um serviço já está com o próprio serviço desta cópia?
async function ownedPort(svc, port) {
  if (svc === 'db') {
    const db = dbStatus({ ...config, ports: { db: port } })
    return db.running && db.publishedPort === port
  }
  const rec = readRecord(svc)
  return ownership(rec) === 'owned' && rec.port === port
}

// Troca a porta de um serviço (colisão detectada no uso) e regrava instance.json e api/.env.
async function reallocate(svc, reason) {
  if (explicitPorts[svc] !== undefined) {
    throw new OpError(svc, `porta ${config.ports[svc]} (definida em BALCAO_${svc.toUpperCase()}_PORT) ocupada por um processo que não pertence a esta cópia`, {
      expected: `porta ${config.ports[svc]} livre`,
      found: reason,
      fix: `Escolha outra porta ou remova BALCAO_${svc.toUpperCase()}_PORT para a subida alocar uma livre. O harness não encerra processos pela porta.`,
    })
  }
  const taken = new Set(Object.values(config.ports))
  const p = await nextFreePort(identity.id, svc, taken)
  if (p === null) throw new OpError(svc, `nenhuma porta livre disponível para ${svc}`, { fix: 'Libere portas na faixa 20000–32767 ou defina BALCAO_*_PORT.' })
  out.step('PORTAS', `${svc}: ${config.ports[svc]} -> ${p} (${reason}); nada foi encerrado`)
  config.ports[svc] = p
  portSource[svc] = 'realocada'
  writeInstance()
  applyEnv(planEnv(config))
}

async function ensureDb() {
  for (let attempt = 1; ; attempt++) {
    const db = dbStatus(config)
    if (!(db.running && db.publishedPort === config.ports.db) && !(await isPortFree(config.ports.db))) {
      if (attempt > MAX_PORT_ATTEMPTS) throw new OpError('banco de dados', `porta do Postgres ocupada após ${MAX_PORT_ATTEMPTS} tentativas`)
      await reallocate('db', 'porta ocupada por outro processo')
      continue
    }
    try {
      await dbUp(config)
      return dbStatus(config)
    } catch (err) {
      if (err.portConflict !== 'db' || attempt >= MAX_PORT_ATTEMPTS) throw err
      await reallocate('db', 'tomada entre a alocação e o uso (corrida)')
    }
  }
}

// Injeção de falha SÓ para testes (docs/isolation/08): BALCAO_TEST_RACE=<serviço>:<ms> alarga a
// janela entre a verificação da porta e o uso, para o teste ocupar a porta e provar a realocação.
async function raceWindow(name) {
  const [svc, ms] = String(process.env.BALCAO_TEST_RACE || '').split(':')
  if (svc !== name || !(Number(ms) > 0)) return
  out.step('TESTE', `janela de corrida de ${ms} ms antes de iniciar ${name} (BALCAO_TEST_RACE)`)
  await new Promise((r) => setTimeout(r, Math.min(Number(ms), 30_000)))
}

// Reconcilia um serviço: mantém se está no ar com a mesma configuração; senão (re)inicia.
async function reconcile(name, triageInterval) {
  const spec = serviceSpec(name, config)
  const record = readRecord(name)
  const own = ownership(record)
  const sameConfig = own === 'owned' &&
    JSON.stringify(record.args) === JSON.stringify([process.execPath, ...spec.args]) &&
    record.port === spec.port &&
    (!spec.usesEnv || record.envHash === envHash())
  if (sameConfig) {
    const ready = await waitReady(name, config, { record, offset: 0 }, Math.min(5_000, config.timeouts[name]), triageInterval)
    if (ready.ok || name === 'worker') {
      out.step('APP', `${name}: já em execução (PID ${record.pid}) — mantido`)
      return { pid: record.pid, action: 'mantido' }
    }
    out.step('APP', `${name}: em execução mas não pronto (${ready.detail}) — reiniciando`)
    await stopService(name, config.timeouts.stop)
  } else if (own === 'owned') {
    out.step('APP', `${name}: em execução com configuração antiga (comando, porta ou api/.env mudou) — reiniciando`)
    await stopService(name, config.timeouts.stop)
  } else if (record) {
    out.step('APP', `${name}: registro antigo descartado (${own === 'dead' ? 'processo não existe' : 'PID não pertence a esta cópia; não sinalizado'})`)
    removeRecord(name)
  }
  if (spec.port && !(await isPortFree(spec.port))) return { portConflict: true, detail: 'porta ocupada por outro processo' }
  await raceWindow(name)
  const started = startService(spec)
  startedThisRun.push(name)
  out.step('APP', `${name}: iniciado (PID ${started.record.pid}, ${spec.port ? `porta ${spec.port}` : 'sem porta'}); aguardando readiness`)
  const ready = await waitReady(name, config, started, config.timeouts[name], triageInterval)
  if (ready.portConflict) {
    // o processo desta execução pode ainda estar vivo (a porta foi respondida por outro antes de
    // ele falhar): encerra o grupo dele, validado pelo registro, antes de realocar (DEF-ISO-01)
    await stopService(name, config.timeouts.stop)
    removeRecord(name)
    startedThisRun.splice(startedThisRun.indexOf(name), 1)
    return { portConflict: true, detail: ready.detail.includes('respondida por outro') ? 'respondida por outro processo: tomada entre a alocação e o uso (corrida)' : 'tomada entre a alocação e o uso (corrida)' }
  }
  if (!ready.ok) {
    throw new OpError(name, `${name} não ficou pronto: ${ready.detail}`, {
      details: tail(started.record.log, 12),
      log: started.record.log,
      fix: 'Leia o log, corrija a causa e rode "npm run up" de novo (o banco e os dados foram mantidos).',
    })
  }
  out.step('APP', `${name}: READY`)
  return { pid: started.record.pid, action: 'iniciado' }
}

// Ligação front -> API desta cópia: a API precisa autorizar (CORS) exatamente a origem do front.
async function checkFrontLink() {
  const origin = `http://localhost:${config.ports.web}`
  const res = await fetch(`http://127.0.0.1:${config.ports.api}/api/health`, { headers: { Origin: origin }, signal: AbortSignal.timeout(3000) })
  const allowed = res.headers.get('access-control-allow-origin')
  if (allowed !== origin) {
    throw new OpError('ligação front–API', 'a API desta cópia não autoriza a origem do front desta cópia (CORS)', {
      expected: origin,
      found: allowed || '(sem cabeçalho)',
      fix: 'Não edite CORS_ORIGIN em api/.env (chave gerenciada); rode "npm run up" de novo.',
    })
  }
  return origin
}

async function main() {
  parseArgs(process.argv.slice(2))
  const t0 = Date.now()
  out.line('========================================')
  out.line('Balcão — subida do ambiente de desenvolvimento')
  out.line(`Cópia: ${root}`)
  out.line('========================================')

  // 1–2. Raiz, identidade e pré-requisitos (nada é criado antes disso).
  const tools = runPreflight()
  const resolved = resolveConfig()
  if (resolved.errors.length) {
    throw new OpError('configuração', 'variáveis BALCAO_* inválidas', { code: EXIT.PREREQ, details: resolved.errors.join('\n'), fix: 'Corrija ou remova as variáveis indicadas.' })
  }
  config = resolved.config
  identity = resolved.identity
  explicitPorts = resolved.explicitPorts
  out.step('INSTÂNCIA', `${identity.id} (origem: ${identity.source}; projeto ${config.composeProject}; banco ${config.db.name})`)

  // Uma operação por vez NESTA cópia (outras cópias não são bloqueadas).
  acquireLock('up')

  // Processos desta cópia fora do controle do harness impedem a subida.
  const orphans = unmanagedProcesses()
  if (orphans.length) {
    throw new OpError('processos', 'há processos desta cópia sem registro do harness (ex.: "npm run dev" manual ou .balcao/ apagado)', {
      details: orphans.map((p) => `PID ${p.pid}: ${p.args}`).join('\n'),
      fix: 'Encerre esses processos (Ctrl+C no terminal deles ou "kill <PID>") e rode a subida de novo. O harness não encerra processos que não registrou.',
    })
  }

  // 3–5. Recursos existentes e colisões: estado gravado, projeto Compose e órfãos.
  const st = readInstanceState(identity)
  createdAt = st.kind === 'current' ? st.data.createdAt : new Date().toISOString()
  if (st.kind === 'corrupt') {
    const bak = `${paths.instanceFile}.corrompido-${Date.now()}`
    fs.renameSync(paths.instanceFile, bak)
    out.warn(`.balcao/instance.json ilegível (${st.detail}); guardado em ${path.relative(root, bak)} e regenerado.`)
  } else if (st.kind === 'foreign') {
    out.warn(`.balcao/ veio de outra cópia (${st.detail}: ${st.data.root}). O estado dela foi descartado — nada dela é reutilizado nem encerrado.`)
    if (st.detail === 'movida' && st.data.composeProject) {
      out.warn(`se a cópia antiga não existe mais, o projeto "${st.data.composeProject}" pode ter ficado para trás: "docker compose -p ${st.data.composeProject} down" (acrescente -v para apagar os dados dele).`)
    }
  }
  const collision = projectOwner(config.composeProject)
  if (collision.state === 'other') {
    throw new OpError('identidade', `o projeto Compose "${config.composeProject}" pertence a outra cópia (${collision.roots.join(', ')})`, {
      code: EXIT.PREREQ,
      fix: 'Duas cópias com o mesmo BALCAO_INSTANCE (ou colisão de hash): defina outro BALCAO_INSTANCE nesta cópia. Nada foi alterado.',
    })
  }
  for (const o of orphanInstances()) out.warn(`instância órfã de pasta inexistente: projeto ${o.project} (${o.dir}, ${o.state}). Remova com "docker compose -p ${o.project} down".`)

  // 6–7. Portas: variável > gravada (se livre ou desta cópia) > sequência determinística da cópia.
  const alloc = await allocatePorts({
    id: identity.id,
    previous: st.kind === 'current' ? st.data.ports || {} : {},
    previousSource: st.kind === 'current' ? st.data.portSource || {} : {},
    explicit: explicitPorts,
    owned: ownedPort,
  })
  if (alloc.error) throw new OpError('portas', alloc.error, { fix: 'Libere portas na faixa 20000–32767 ou defina BALCAO_API_PORT/BALCAO_WEB_PORT/BALCAO_DB_PORT.' })
  config.ports = alloc.ports
  portSource = alloc.source
  for (const c of alloc.changes) out.step('PORTAS', `${c.svc}: ${c.from} -> ${c.to} (${c.reason}); nada foi encerrado`)
  out.step('PORTAS', `API ${config.ports.api} (${portSource.api}) · front ${config.ports.web} (${portSource.web}) · Postgres ${config.ports.db} (${portSource.db})`)

  // Configuração: valida api/.env (mesclado) antes de qualquer escrita.
  const envPlan = planEnv(config)

  ensureStateDirs()
  setLogFile(path.join(paths.logs, 'up.log'))
  fs.appendFileSync(path.join(paths.logs, 'up.log'), `\n=== ${new Date().toISOString()} npm run up (${identity.id}) ===\n`)
  began = true
  setState('initializing', { lastUp: { startedAt: new Date().toISOString(), pid: process.pid } })
  writeInstance()
  applyEnv(envPlan)
  const triageInterval = Number(envPlan.values.TRIAGE_INTERVAL_MS)

  // 8. Dependências. Reinstalar apaga node_modules: antes, para os processos desta cópia (R-35).
  const pkgs = packagesToInstall().map((p) => ({ ...p, state: installState(p, tools.npm) }))
  const stale = pkgs.filter((p) => !p.state.valid)
  if (stale.length) {
    for (const name of [...SERVICES].reverse()) {
      if (ownership(readRecord(name)) === 'owned') {
        const r = await stopService(name, config.timeouts.stop)
        out.step('DEPS', `${name} parado antes da reinstalação (${r.result})`)
      }
    }
  }
  for (const p of pkgs) {
    if (p.state.valid) out.step('DEPS', `${p.name}: instalação válida (carimbo confere com o lockfile)`)
    else {
      out.step('DEPS', `${p.name}: instalar — ${p.state.reason}`)
      await installPackage(p, tools.npm, p.state.want)
    }
  }
  const prismaClient = path.join(paths.api, 'node_modules', '.prisma', 'client', 'index.js')
  if (stale.some((p) => p.name === 'api') || !fs.existsSync(prismaClient)) await generateClient()

  // Hook de pre-commit (ADR-011): ativo depois da subida, sem passo extra (tipo, lint e fronteiras).
  const hook = activateHooks(root)
  out.step('HOOK', `pre-commit ativo (core.hooksPath=.githooks${hook.changed ? `; antes: ${hook.previous || 'padrão .git/hooks'}` : '; já estava'}) — roda G1 (tipo), G2 (lint), G4–G9 e B1–B3`)
  if (!hook.executable) out.warn('.githooks/pre-commit sem permissão de execução: o Git vai ignorá-lo. Rode "git update-index --chmod=+x .githooks/pre-commit && chmod +x .githooks/pre-commit".')

  // Projetos Compose anteriores DESTA raiz (Passo 5 ou outro BALCAO_INSTANCE): containers
  // encerrados para não ficarem esquecidos; volumes mantidos (dados nunca são apagados aqui).
  for (const old of ownedProjects().filter((p) => p !== config.composeProject)) {
    const r = await dbDown(config, { project: old })
    out.step('DB', `projeto anterior desta cópia "${old}": container ${r.code === 0 ? 'encerrado' : 'NÃO encerrado'}; volume mantido ("docker volume ls --filter label=com.docker.compose.project=${old}")`)
  }

  // 9. Postgres da cópia (projeto próprio); colisão de porta realoca com limite.
  const dbNow = await ensureDb()
  out.step('DB', `Postgres saudável (container ${dbNow.container}, 127.0.0.1:${dbNow.publishedPort})`)

  // 10–11. Migrations, banco de testes e seed (idempotentes) — no banco desta cópia.
  await migrate(config)
  await ensureTestDatabase(config)
  await seed()

  // 12–13. API, worker e front (ordem fixa). Colisão de porta: realoca e refaz a passada
  // (a passada é idempotente: o que já está no ar com a mesma configuração é mantido).
  const summary = {}
  const attempts = { api: 0, web: 0 }
  pass: for (;;) {
    for (const name of SERVICES) {
      if (interrupted) return
      const r = await reconcile(name, triageInterval)
      if (r.portConflict) {
        if (++attempts[name] >= MAX_PORT_ATTEMPTS) throw new OpError(name, `porta de ${name} ocupada após ${MAX_PORT_ATTEMPTS} tentativas`)
        await reallocate(name, r.detail)
        continue pass
      }
      summary[name] = r
    }
    break
  }

  // 14. Readiness da ligação front -> API desta cópia.
  const origin = await checkFrontLink()
  out.step('APP', `front ${origin} -> API http://localhost:${config.ports.api}: CORS confere`)

  setState('ready', { lastUp: { startedAt: new Date(t0).toISOString(), finishedAt: new Date().toISOString(), result: 'ready' } })
  printReport(envPlan.values, summary, dbNow, Date.now() - t0)
  return EXIT.OK
}

// 15. Resumo operacional: só valores efetivamente em uso (nada estimado; sem segredos).
function printReport(env, summary, db, ms) {
  const rel = (f) => path.relative(root, f)
  const project = config.composeProject
  const uploadDir = env.UPLOAD_DIR
  out.line('')
  out.line('========================================')
  out.line('Balcão — ambiente desta cópia no ar')
  out.line('========================================')
  out.line(`Instância ... ${identity.id}`)
  out.line(`Cópia ....... ${root}`)
  out.line('[OK] Pré-requisitos  [OK] Dependências  [OK] Banco de dados  [OK] Migrations  [OK] Seed')
  out.line(`[OK] API (${summary.api.action})  [OK] Worker (${summary.worker.action})  [OK] Front (${summary.web.action})  [OK] Front→API (CORS)`)
  out.line('')
  out.line(`  Front ...... http://localhost:${config.ports.web}`)
  out.line(`  API ........ http://localhost:${config.ports.api}        (health: http://localhost:${config.ports.api}/api/health)`)
  out.line(`  Banco ...... ${config.db.name} em 127.0.0.1:${config.ports.db}   (testes: ${config.db.testName})`)
  out.line(`               postgresql://${config.db.user}:${config.db.password}@127.0.0.1:${config.ports.db}/${config.db.name}  (credencial pública de dev)`)
  out.line(`  Anexos ..... ${uploadDir}`)
  out.line(`  Worker ..... PID ${summary.worker.pid} (triagem a cada ${env.TRIAGE_INTERVAL_MS} ms, só no banco ${config.db.name})`)
  out.line(`  IA ......... ${env.AI_MODE === 'openai' ? 'openai (chave definida em api/.env)' : 'fake (sem chave)'}`)
  out.line('  Recursos Docker:')
  out.line(`    projeto ${project} · container ${db.container} · rede ${project}_default · volume ${project}_pgdata`)
  out.line(`  Processos .. API ${summary.api.pid} · Worker ${summary.worker.pid} · Front ${summary.web.pid}`)
  out.line('  Contas da seed (credenciais públicas de desenvolvimento):')
  out.line('    admin@balcao.dev / Admin@123 · agente@balcao.dev / Agente@123 · cliente@balcao.dev / Cliente@123')
  out.line(`  Estado ..... ${rel(paths.instanceFile)} · logs em ${rel(paths.logs)}/ (api.log, worker.log, web.log, up.log)`)
  out.line('  Derrubar ... npm run down (só esta cópia)        Estado ... npm run status')
  out.line('')
  out.line(`Status: READY (${(ms / 1000).toFixed(1)} s)`)
  out.line('========================================')
}

process.on('SIGINT', () => onSignal('SIGINT'))
process.on('SIGTERM', () => onSignal('SIGTERM'))

main()
  .then((code) => process.exit(code ?? EXIT.OK))
  .catch(async (err) => {
    if (interrupted) return
    const code = printError(err)
    if (began) {
      await rollback()
      setState('failed', { lastUp: { finishedAt: new Date().toISOString(), result: 'failed', step: err.step || 'interno' } })
      out.line('Estado: FAILED. Diagnóstico: npm run status · Recuperação: corrija a causa e rode npm run up (ou npm run down).')
    }
    process.exit(code)
  })
