#!/usr/bin/env node
// npm run status — estado observado (não o registrado) da cópia (architecture/06 §1.3).
// Códigos: 0 READY · 1 DEGRADED/FAILED · 3 STOPPED · 2 uso incorreto. Somente leitura.
import fs from 'node:fs'
import path from 'node:path'
import { paths, readInstance, resolveConfig, root } from './lib/context.mjs'
import { dbStatus } from './lib/compose.mjs'
import { capture } from './lib/exec.mjs'
import { EXIT, OpError, out, printError } from './lib/output.mjs'
import { SERVICES, ownership, probes, readRecord, unmanagedProcesses } from './lib/processes.mjs'

async function main() {
  const argv = process.argv.slice(2)
  const json = argv.includes('--json')
  const unknown = argv.filter((a) => a !== '--json')
  if (unknown.length) throw new OpError('uso', `argumento desconhecido: ${unknown.join(' ')}`, { code: EXIT.PREREQ, fix: 'Use "npm run status" ou "npm run status -- --json".' })

  const { config } = resolveConfig()
  const inst = readInstance()
  if (inst) {
    config.composeProject = inst.composeProject
    config.ports = inst.ports
    config.db.name = inst.dbName
  }
  const recorded = (() => {
    try {
      return JSON.parse(fs.readFileSync(paths.stateFile, 'utf8'))
    } catch {
      return null
    }
  })()

  const components = {}
  const dockerOk = capture('docker', ['info', '--format', '{{.ServerVersion}}']).code === 0
  if (!dockerOk) components.db = { state: 'FAILED', detail: 'Docker indisponível' }
  else {
    const db = dbStatus(config)
    components.db = !db.exists
      ? { state: 'STOPPED' }
      : db.running && db.health === 'healthy'
        ? { state: 'READY', container: db.container, port: db.publishedPort }
        : db.running
          ? { state: 'STARTING', container: db.container, detail: `health=${db.health}` }
          : { state: 'FAILED', container: db.container, detail: 'container parado' }
  }
  for (const name of SERVICES) {
    const rec = readRecord(name)
    const own = ownership(rec)
    if (own === 'none') {
      components[name] = { state: 'STOPPED' }
      continue
    }
    if (own !== 'owned') {
      components[name] = { state: 'FAILED', detail: own === 'dead' ? `PID ${rec.pid} registrado não existe` : `PID ${rec.pid} não pertence a esta cópia`, log: rel(rec.log) }
      continue
    }
    const base = { pid: rec.pid, port: rec.port, log: rel(rec.log) }
    if (name === 'worker') components[name] = { state: 'READY', ...base, detail: 'processo vivo' }
    else {
      const p = await probes[name](config)
      components[name] = p.ok ? { state: 'READY', ...base } : { state: 'RUNNING', ...base, detail: p.detail }
    }
  }
  const states = Object.values(components).map((c) => c.state)
  const overall = states.every((s) => s === 'READY') ? 'READY' : states.every((s) => s === 'STOPPED') ? 'STOPPED' : 'DEGRADED'
  const orphans = unmanagedProcesses()
  const result = {
    root,
    overall,
    recorded: recorded ? { status: recorded.status, updatedAt: recorded.updatedAt, lastUp: recorded.lastUp } : null,
    urls: { api: `http://localhost:${config.ports.api}`, web: `http://localhost:${config.ports.web}` },
    composeProject: config.composeProject,
    database: config.db.name,
    components,
    unmanagedProcesses: orphans,
  }
  if (json) process.stdout.write(JSON.stringify(result, null, 2) + '\n')
  else {
    out.line(`Balcão — estado da cópia ${root}`)
    for (const [name, c] of Object.entries(components)) {
      const extra = [c.pid && `PID ${c.pid}`, c.port && `porta ${c.port}`, c.container, c.detail, c.log && `log ${c.log}`].filter(Boolean).join(' · ')
      out.line(`  ${name.padEnd(7)} ${c.state.padEnd(9)} ${extra}`)
    }
    out.line(`  Front ${result.urls.web} · API ${result.urls.api} · banco ${config.db.name} (projeto ${config.composeProject})`)
    if (recorded) out.line(`  Último registro: ${recorded.status} em ${recorded.updatedAt}${recorded.lastUp?.step ? ` (etapa: ${recorded.lastUp.step})` : ''}`)
    for (const p of orphans) out.warn(`processo desta cópia sem registro: PID ${p.pid} ${p.args}`)
    out.line(`Status: ${overall}${overall === 'DEGRADED' ? ' — rode "npm run up" para reconciliar' : ''}`)
  }
  return overall === 'READY' ? EXIT.OK : overall === 'STOPPED' ? EXIT.STOPPED : EXIT.FAILURE
}

function rel(f) {
  return f ? path.relative(root, f) : undefined
}

main()
  .then((code) => process.exit(code))
  .catch((err) => process.exit(printError(err)))
