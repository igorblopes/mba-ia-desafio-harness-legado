#!/usr/bin/env node
// npm run up — prepara e sobe o ambiente desta cópia (architecture/05 §2, 06 §1.1).
// Códigos: 0 disponível · 1 falha de execução · 2 pré-requisito/configuração/uso · 130 interrompido.
import fs from 'node:fs'
import path from 'node:path'
import { ensureStateDirs, paths, readInstance, resolveConfig, root, writeJsonAtomic } from './lib/context.mjs'
import { dbStatus, dbUp } from './lib/compose.mjs'
import { ensureTestDatabase, generateClient, migrate, seed } from './lib/database.mjs'
import { applyEnv, planEnv } from './lib/envfile.mjs'
import { installPackage, installState, packagesToInstall } from './lib/install.mjs'
import { EXIT, OpError, out, printError, setLogFile, tail } from './lib/output.mjs'
import { runPreflight } from './lib/preflight.mjs'
import {
  SERVICES, envHash, ownership, portInUse, readRecord, removeRecord, serviceSpec, startService, stopService,
  unmanagedProcesses, waitReady,
} from './lib/processes.mjs'

const startedThisRun = []
let config = null
let interrupted = false
let began = false // true depois que a subida começa a alterar o ambiente

function setState(status, extra = {}) {
  try {
    const prev = JSON.parse(fs.readFileSync(paths.stateFile, 'utf8'))
    writeJsonAtomic(paths.stateFile, { ...prev, status, updatedAt: new Date().toISOString(), ...extra })
  } catch {
    writeJsonAtomic(paths.stateFile, { status, updatedAt: new Date().toISOString(), ...extra })
  }
}

// Em falha/interrupção: encerra só o que esta execução iniciou. O container e os dados
// são mantidos; processos que já estavam no ar e não foram tocados continuam.
async function rollback() {
  for (const name of [...startedThisRun].reverse()) {
    const r = await stopService(name, config?.timeouts.stop ?? 10_000)
    out.step('ROLLBACK', `${name}: ${r.result}`)
  }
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
    out.line('Uso: npm run up   (sem argumentos). Veja docs/infrastructure/03-operational-lifecycle.md')
    process.exit(EXIT.OK)
  }
  if (argv.length) throw new OpError('uso', `argumento desconhecido: ${argv.join(' ')}`, { code: EXIT.PREREQ, fix: 'Rode "npm run up" sem argumentos.' })
}

async function ensurePortFree(port, what) {
  if (await portInUse(port)) {
    throw new OpError(what, `porta ${port} ocupada por um processo que não pertence a este ambiente`, {
      expected: `porta ${port} livre`,
      found: 'conexão aceita na porta',
      fix: `Descubra o dono ("ss -ltnp | grep :${port}" ou "lsof -i :${port}") e encerre-o você mesmo se for seguro, ou derrube a outra cópia com "npm run down" nela. O harness não encerra processos pela porta.`,
    })
  }
}

async function main() {
  parseArgs(process.argv.slice(2))
  const t0 = Date.now()
  out.line('========================================')
  out.line('Balcão — subida do ambiente de desenvolvimento')
  out.line(`Cópia: ${root}`)
  out.line('========================================')

  // 1–2. Contexto e pré-requisitos (nada é criado antes disso).
  const tools = runPreflight()
  const resolved = resolveConfig()
  if (resolved.errors.length) {
    throw new OpError('configuração', 'variáveis BALCAO_* inválidas', { code: EXIT.PREREQ, details: resolved.errors.join('\n'), fix: 'Corrija ou remova as variáveis indicadas.' })
  }
  config = resolved.config

  // Processos desta cópia fora do controle do harness impedem a subida (evita duplicação
  // e reinstalação de node_modules sob processos ativos).
  const orphans = unmanagedProcesses()
  if (orphans.length) {
    throw new OpError('processos', 'há processos desta cópia sem registro do harness (ex.: "npm run dev" manual ou .balcao/ apagado)', {
      details: orphans.map((p) => `PID ${p.pid}: ${p.args}`).join('\n'),
      fix: 'Encerre esses processos (Ctrl+C no terminal deles ou "kill <PID>") e rode a subida de novo. O harness não encerra processos que não registrou.',
    })
  }

  // 3. Configuração: valida api/.env (mesclado) antes de qualquer escrita.
  const envPlan = planEnv(config)

  ensureStateDirs()
  setLogFile(path.join(paths.logs, 'up.log'))
  fs.appendFileSync(path.join(paths.logs, 'up.log'), `\n=== ${new Date().toISOString()} npm run up ===\n`)
  const prevInstance = readInstance()
  if (prevInstance && JSON.stringify(prevInstance.ports) !== JSON.stringify(config.ports)) {
    out.warn(`portas mudaram desde a última subida (${JSON.stringify(prevInstance.ports)} -> ${JSON.stringify(config.ports)}); os serviços serão reiniciados.`)
  }
  began = true
  setState('initializing', { lastUp: { startedAt: new Date().toISOString(), pid: process.pid } })
  writeJsonAtomic(paths.instanceFile, {
    root,
    composeProject: config.composeProject,
    dbName: config.db.name,
    ports: config.ports,
    updatedAt: new Date().toISOString(),
  })
  applyEnv(envPlan)
  const triageInterval = Number(envPlan.values.TRIAGE_INTERVAL_MS)

  // 4. Dependências. Reinstalar apaga node_modules: antes, para os processos desta cópia (R-35).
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

  // 5–6. Postgres: reaproveita o container do projeto; porta ocupada por terceiros é erro.
  const db = dbStatus(config)
  if (!(db.running && db.publishedPort === config.ports.db)) await ensurePortFree(config.ports.db, 'banco de dados')
  await dbUp(config)
  const dbNow = dbStatus(config)
  out.step('DB', `Postgres saudável (container ${dbNow.container}, 127.0.0.1:${dbNow.publishedPort})`)

  // 7–8. Migrations, banco de testes e seed (idempotentes).
  await migrate(config)
  await ensureTestDatabase(config)
  await seed()

  // 9–11. Processos: reconcilia cada serviço (mantém se saudável; senão reinicia).
  const summary = {}
  for (const name of SERVICES) {
    if (interrupted) return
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
        // worker já em execução: o critério de log não se aplica a processos antigos.
        summary[name] = { pid: record.pid, action: 'mantido' }
        out.step('APP', `${name}: já em execução (PID ${record.pid}) — mantido`)
        continue
      }
      out.step('APP', `${name}: em execução mas não pronto (${ready.detail}) — reiniciando`)
      await stopService(name, config.timeouts.stop)
    } else if (own === 'owned') {
      out.step('APP', `${name}: em execução com configuração antiga (comando, porta ou api/.env mudou) — reiniciando`)
      await stopService(name, config.timeouts.stop)
    } else if (record) {
      out.step('APP', `${name}: registro antigo descartado (${own === 'dead' ? 'processo não existe' : 'PID pertence a outro processo; não sinalizado'})`)
      removeRecord(name)
    }
    if (spec.port) await ensurePortFree(spec.port, name)
    const started = startService(spec)
    startedThisRun.push(name)
    out.step('APP', `${name}: iniciado (PID ${started.record.pid}); aguardando readiness`)
    const ready = await waitReady(name, config, started, config.timeouts[name], triageInterval)
    if (!ready.ok) {
      throw new OpError(name, `${name} não ficou pronto: ${ready.detail}`, {
        details: tail(started.record.log, 12),
        log: started.record.log,
        fix: 'Leia o log, corrija a causa e rode "npm run up" de novo (o banco e os dados foram mantidos).',
      })
    }
    summary[name] = { pid: started.record.pid, action: 'iniciado' }
    out.step('APP', `${name}: READY`)
  }

  setState('ready', { lastUp: { startedAt: new Date(t0).toISOString(), finishedAt: new Date().toISOString(), result: 'ready' } })
  printReport(config, envPlan.values, summary, dbNow, Date.now() - t0)
  return EXIT.OK
}

function printReport(cfg, env, summary, db, ms) {
  const rel = (f) => path.relative(root, f)
  out.line('')
  out.line('========================================')
  out.line(`Balcão no ar — cópia "${path.basename(root)}"`)
  out.line('========================================')
  out.line('[OK] Pré-requisitos  [OK] Dependências  [OK] Banco de dados  [OK] Migrations  [OK] Seed')
  out.line(`[OK] API (${summary.api.action})  [OK] Worker (${summary.worker.action})  [OK] Front (${summary.web.action})`)
  out.line('')
  out.line(`  Front ...... http://localhost:${cfg.ports.web}`)
  out.line(`  API ........ http://localhost:${cfg.ports.api}        (health: http://localhost:${cfg.ports.api}/api/health)`)
  out.line(`  Banco ...... postgresql://${cfg.db.user}:${cfg.db.password}@127.0.0.1:${cfg.ports.db}/${cfg.db.name}`)
  out.line(`               (container ${db.container}, projeto Compose ${cfg.composeProject}, volume ${cfg.composeProject}_pgdata; testes: ${cfg.db.testName})`)
  out.line(`  Anexos ..... ${env.UPLOAD_DIR}`)
  out.line(`  Worker ..... PID ${summary.worker.pid} (triagem a cada ${env.TRIAGE_INTERVAL_MS} ms)`)
  out.line(`  IA ......... ${env.AI_MODE === 'openai' ? 'openai (chave definida em api/.env)' : 'fake (sem chave)'}`)
  out.line(`  PIDs ....... API ${summary.api.pid} · Worker ${summary.worker.pid} · Front ${summary.web.pid}`)
  out.line('  Contas da seed (credenciais públicas de desenvolvimento):')
  out.line('    admin@balcao.dev / Admin@123 · agente@balcao.dev / Agente@123 · cliente@balcao.dev / Cliente@123')
  out.line(`  Logs ....... ${rel(paths.logs)}/ (api.log, worker.log, web.log, up.log)`)
  out.line('  Derrubar ... npm run down        Estado ... npm run status')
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
