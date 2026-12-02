#!/usr/bin/env node
// npm run down — encerra o que a subida desta cópia iniciou (architecture/05 §6, 06 §1.2).
// Códigos: 0 encerrado ou nada a encerrar · 1 algum recurso não pôde ser encerrado · 2 uso incorreto.
// --purge: também remove o volume do banco (dados apagados). Nunca é o padrão.
import fs from 'node:fs'
import path from 'node:path'
import { paths, readInstance, resolveConfig, root, writeJsonAtomic } from './lib/context.mjs'
import { dbDown, projectResources } from './lib/compose.mjs'
import { capture } from './lib/exec.mjs'
import { EXIT, OpError, out, printError } from './lib/output.mjs'
import { SERVICES, stopService, unmanagedProcesses } from './lib/processes.mjs'

function parseArgs(argv) {
  const opts = { purge: false }
  for (const a of argv) {
    if (a === '--purge') opts.purge = true
    else if (a === '--help' || a === '-h') {
      out.line('Uso: npm run down [-- --purge]   (--purge apaga o volume do banco desta cópia)')
      process.exit(EXIT.OK)
    } else throw new OpError('uso', `argumento desconhecido: ${a}`, { code: EXIT.PREREQ, fix: 'Use "npm run down" ou "npm run down -- --purge".' })
  }
  return opts
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  // Configuração registrada pela subida; na ausência, a mesma resolução da subida.
  const resolved = resolveConfig()
  const inst = readInstance()
  const config = resolved.config
  if (inst) {
    config.composeProject = inst.composeProject
    config.ports = inst.ports
    config.db.name = inst.dbName
  } else if (resolved.errors.length) {
    throw new OpError('configuração', 'variáveis BALCAO_* inválidas', { code: EXIT.PREREQ, details: resolved.errors.join('\n') })
  }
  out.line(`Balcão — derrubada da cópia ${root}${opts.purge ? ' (com --purge)' : ''}`)
  let problems = 0

  // 1. Processos, na ordem inversa da subida (front, worker, API).
  for (const name of [...SERVICES].reverse()) {
    const r = await stopService(name, config.timeouts.stop)
    const msg = {
      stopped: `encerrado (PID ${r.record?.pid}, SIGTERM)`,
      killed: `encerrado à força após ${config.timeouts.stop} ms (PID ${r.record?.pid}, SIGKILL)`,
      'not-running': 'não estava em execução',
      'not-owned': `registro descartado: PID ${r.record?.pid} não pertence a esta cópia (não sinalizado)`,
      failed: `NÃO encerrado (PID ${r.record?.pid})`,
    }[r.result]
    out.step('DOWN', `${name}: ${msg}`)
    if (r.result === 'failed') problems++
  }
  const orphans = unmanagedProcesses()
  for (const p of orphans) out.warn(`processo desta cópia sem registro do harness, não encerrado: PID ${p.pid} ${p.args}`)

  // 2. Postgres do projeto Compose desta cópia (volume mantido sem --purge).
  const docker = capture('docker', ['info', '--format', '{{.ServerVersion}}'])
  if (docker.code !== 0) {
    out.step('DOWN', 'Docker indisponível: container do banco não verificado')
    problems++
  } else {
    const before = projectResources(config)
    if (before.containers.length || before.networks.length || (opts.purge && before.volumes.length)) {
      const r = await dbDown(config, { purge: opts.purge })
      if (r.code !== 0) problems++
    }
    const after = projectResources(config)
    out.step('DOWN', `banco: ${before.containers.length ? 'container removido' : 'nenhum container em execução'} (projeto ${config.composeProject})`)
    out.step('DOWN', opts.purge
      ? `dados: volume ${before.volumes.length ? 'removido' : 'inexistente'}`
      : `dados: volume ${after.volumes.length ? `${after.volumes.join(', ')} preservado` : 'inexistente'}`)
    if (after.containers.length || after.networks.length) {
      out.step('DOWN', `restam recursos do projeto: ${JSON.stringify(after)}`)
      problems++
    }
  }

  // 3. Estado final.
  const remaining = fs.existsSync(paths.run) ? fs.readdirSync(paths.run).filter((f) => f.endsWith('.json')) : []
  if (fs.existsSync(paths.state)) {
    writeJsonAtomic(paths.stateFile, {
      ...(JSON.parse(fs.existsSync(paths.stateFile) ? fs.readFileSync(paths.stateFile, 'utf8') : '{}')),
      status: problems ? 'failed' : 'stopped',
      updatedAt: new Date().toISOString(),
    })
  }
  if (remaining.length) out.step('DOWN', `registros restantes: ${remaining.map((f) => path.join('.balcao/run', f)).join(', ')}`)
  out.line(problems ? `Status: FAILED (${problems} problema(s))` : 'Status: STOPPED')
  return problems ? EXIT.FAILURE : EXIT.OK
}

main()
  .then((code) => process.exit(code))
  .catch((err) => process.exit(printError(err)))
