#!/usr/bin/env node
// npm run status — estado OBSERVADO (não o registrado) da instância desta cópia (architecture/06 §1.3).
// Códigos: 0 READY · 1 DEGRADED/FAILED · 3 STOPPED · 2 uso incorreto. Somente leitura.
import fs from 'node:fs'
import path from 'node:path'
import { paths, resolveConfig, root } from './lib/context.mjs'
import { dbStatus, orphanInstances, ownedProjects, projectOwner } from './lib/compose.mjs'
import { capture } from './lib/exec.mjs'
import { readInstanceState } from './lib/instance.mjs'
import { EXIT, OpError, out, printError } from './lib/output.mjs'
import { SERVICES, ownership, portListener, probes, readRecord, unmanagedProcesses } from './lib/processes.mjs'

async function main() {
  const argv = process.argv.slice(2)
  const json = argv.includes('--json')
  const unknown = argv.filter((a) => a !== '--json')
  if (unknown.length) throw new OpError('uso', `argumento desconhecido: ${unknown.join(' ')}`, { code: EXIT.PREREQ, fix: 'Use "npm run status" ou "npm run status -- --json".' })

  const { config, identity } = resolveConfig()
  const st = readInstanceState(identity)
  const recorded = (() => {
    try {
      return JSON.parse(fs.readFileSync(paths.stateFile, 'utf8'))
    } catch {
      return null
    }
  })()
  const warnings = []
  if (st.kind === 'foreign') warnings.push(`.balcao/instance.json veio de outra cópia (${st.detail}: ${st.data.root}); será regenerado pela próxima subida`)
  if (st.kind === 'corrupt') warnings.push('.balcao/instance.json ilegível; será regenerado pela próxima subida')
  if (st.kind === 'legacy' || st.kind === 'renamed') warnings.push(`registro de instância anterior (${st.data.composeProject}); a próxima subida migra para ${config.composeProject}`)

  const components = {}
  const dockerOk = capture('docker', ['info', '--format', '{{.ServerVersion}}']).code === 0
  let previousProjects = []
  let orphans = []
  if (!dockerOk) components.db = { state: 'FAILED', detail: 'Docker indisponível' }
  else {
    const owner = projectOwner(config.composeProject)
    const db = dbStatus(config)
    components.db = owner.state === 'other'
      ? { state: 'FAILED', detail: `projeto ${config.composeProject} pertence a outra cópia (${owner.roots.join(', ')})` }
      : !db.exists
        ? { state: 'STOPPED' }
        : db.running && db.health === 'healthy'
          ? { state: 'READY', container: db.container, port: db.publishedPort }
          : db.running
            ? { state: 'STARTING', container: db.container, detail: `health=${db.health}` }
            : { state: 'FAILED', container: db.container, detail: 'container parado' }
    previousProjects = ownedProjects().filter((p) => p !== config.composeProject)
    for (const p of previousProjects) warnings.push(`projeto anterior desta cópia ainda existe: ${p} (a próxima subida ou "npm run down" encerra o container; o volume é mantido)`)
    orphans = orphanInstances()
    for (const o of orphans) warnings.push(`instância órfã de pasta inexistente: ${o.project} (${o.dir}, ${o.state})`)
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
      const p = await probes[name]({ ...config, ports: { ...(config.ports || {}), [name]: rec.port } })
      // resposta de outro processo na porta não conta como esta cópia pronta (DEF-ISO-01)
      const who = p.ok ? portListener(rec.port, rec.pid) : null
      components[name] = p.ok && who !== 'other'
        ? { state: 'READY', ...base }
        : p.ok
          ? { state: 'FAILED', ...base, detail: `porta ${rec.port} respondida por outro processo` }
          : { state: 'RUNNING', ...base, detail: p.detail }
    }
  }
  const states = Object.values(components).map((c) => c.state)
  const overall = states.every((s) => s === 'READY') ? 'READY' : states.every((s) => s === 'STOPPED') ? 'STOPPED' : 'DEGRADED'
  const unmanaged = unmanagedProcesses()
  const ports = config.ports
  const env = (() => {
    try {
      return fs.readFileSync(paths.envFile, 'utf8')
    } catch {
      return ''
    }
  })()
  const uploadDir = (env.match(/^UPLOAD_DIR=(.*)$/m) || [])[1]?.trim() || null
  const result = {
    root,
    instance: { id: identity.id, source: identity.source, recordedState: st.kind },
    overall,
    recorded: recorded ? { status: recorded.status, updatedAt: recorded.updatedAt, lastUp: recorded.lastUp } : null,
    urls: ports ? { api: `http://localhost:${ports.api}`, web: `http://localhost:${ports.web}` } : null,
    ports,
    composeProject: config.composeProject,
    resources: { container: components.db?.container || null, network: `${config.composeProject}_default`, volume: `${config.composeProject}_pgdata` },
    database: config.db.name,
    testDatabase: config.db.testName,
    uploadDir,
    logs: rel(paths.logs),
    components,
    unmanagedProcesses: unmanaged,
    previousProjects,
    orphanInstances: orphans,
    warnings,
  }
  if (json) process.stdout.write(JSON.stringify(result, null, 2) + '\n')
  else {
    out.line(`Balcão — instância ${identity.id}`)
    out.line(`  Cópia ${root}`)
    for (const [name, c] of Object.entries(components)) {
      const extra = [c.pid && `PID ${c.pid}`, c.port && `porta ${c.port}`, c.container, c.detail, c.log && `log ${c.log}`].filter(Boolean).join(' · ')
      out.line(`  ${name.padEnd(7)} ${c.state.padEnd(9)} ${extra}`)
    }
    if (result.urls) out.line(`  Front ${result.urls.web} · API ${result.urls.api}`)
    else out.line('  Portas: nenhuma registrada para esta cópia (rode npm run up)')
    out.line(`  Banco ${config.db.name} · projeto ${config.composeProject} · anexos ${uploadDir || '(api/.env ausente)'}`)
    if (recorded) out.line(`  Último registro: ${recorded.status} em ${recorded.updatedAt}${recorded.lastUp?.step ? ` (etapa: ${recorded.lastUp.step})` : ''}`)
    for (const w of warnings) out.warn(w)
    for (const p of unmanaged) out.warn(`processo desta cópia sem registro: PID ${p.pid} ${p.args}`)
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
