#!/usr/bin/env node
// npm run down — encerra o que a subida DESTA cópia iniciou (architecture/05 §6, 06 §1.2; docs/isolation/06).
// Códigos: 0 encerrado ou nada a encerrar · 1 algum recurso não pôde ser encerrado com segurança · 2 uso/trava.
// --purge: também remove o volume do banco e a pasta de anexos desta cópia (dados apagados). Nunca é o padrão.
// Só toca no que comprovadamente é desta cópia: processos validados (PID + grupo + linha de
// comando dentro da raiz) e projetos Compose cujos containers têm working_dir = esta raiz.
import fs from 'node:fs'
import path from 'node:path'
import { paths, resolveConfig, root, writeJsonAtomic } from './lib/context.mjs'
import { dbDown, ownedProjects, projectOwner, projectResources } from './lib/compose.mjs'
import { capture } from './lib/exec.mjs'
import { acquireLock } from './lib/lock.mjs'
import { EXIT, OpError, out, printError } from './lib/output.mjs'
import { SERVICES, stopService, unmanagedProcesses } from './lib/processes.mjs'

function parseArgs(argv) {
  const opts = { purge: false }
  for (const a of argv) {
    if (a === '--purge') opts.purge = true
    else if (a === '--help' || a === '-h') {
      out.line('Uso: npm run down [-- --purge]   (--purge apaga o volume do banco e os anexos desta cópia)')
      process.exit(EXIT.OK)
    } else throw new OpError('uso', `argumento desconhecido: ${a}`, { code: EXIT.PREREQ, fix: 'Use "npm run down" ou "npm run down -- --purge".' })
  }
  return opts
}

// Volume do projeto pode ser apagado? Só se o rótulo de instância for desta cópia
// (ou não existir: volume criado pelo Passo 5 a partir desta mesma raiz).
function volumeIsOurs(volume, instanceId) {
  const r = capture('docker', ['volume', 'inspect', '--format', '{{index .Labels "dev.balcao.instance"}}', volume])
  if (r.code !== 0) return false
  return r.stdout === instanceId || r.stdout === '' || r.stdout === '<no value>'
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const { config, identity, errors } = resolveConfig()
  if (identity.errors.length) {
    throw new OpError('configuração', 'BALCAO_INSTANCE inválido', { code: EXIT.PREREQ, details: identity.errors.join('\n') })
  }
  if (errors.length) out.warn(`variáveis BALCAO_* inválidas ignoradas na derrubada: ${errors.join('; ')}`)
  out.line(`Balcão — derrubada da instância ${identity.id}${opts.purge ? ' (com --purge)' : ''}`)
  out.line(`Cópia: ${root}`)
  fs.mkdirSync(paths.state, { recursive: true })
  acquireLock('down')
  let problems = 0

  // 1. Processos, na ordem inversa da subida (front, worker, API). Só os validados.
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

  // 2. Projetos Compose desta cópia: o atual e os anteriores criados a partir desta raiz.
  const docker = capture('docker', ['info', '--format', '{{.ServerVersion}}'])
  if (docker.code !== 0) {
    out.step('DOWN', 'Docker indisponível: container do banco não verificado')
    problems++
  } else {
    const projects = [...new Set([config.composeProject, ...ownedProjects()])]
    for (const project of projects) {
      const owner = projectOwner(project)
      if (owner.state === 'other') {
        out.step('DOWN', `projeto ${project}: pertence a outra cópia (${owner.roots.join(', ')}) — NÃO tocado`)
        problems++
        continue
      }
      const before = projectResources(config, project)
      const purgeThis = opts.purge && project === config.composeProject
      const purgeable = purgeThis ? before.volumes.filter((v) => volumeIsOurs(v, identity.id)) : []
      if (purgeThis && purgeable.length !== before.volumes.length) {
        out.step('DOWN', `volume(s) do projeto ${project} com rótulo de outra instância — NÃO apagados`)
        problems++
      }
      if (before.containers.length || before.networks.length || purgeable.length) {
        const r = await dbDown(config, { purge: purgeable.length > 0, project })
        if (r.code !== 0) problems++
      }
      const after = projectResources(config, project)
      const label = project === config.composeProject ? `projeto ${project}` : `projeto anterior desta cópia ${project}`
      out.step('DOWN', `banco: ${before.containers.length ? 'container removido' : 'nenhum container'}${before.networks.length ? ', rede removida' : ''} (${label})`)
      out.step('DOWN', purgeThis
        ? `dados: volume ${before.volumes.length ? (after.volumes.length ? 'NÃO removido' : 'removido') : 'inexistente'}`
        : `dados: volume ${after.volumes.length ? `${after.volumes.join(', ')} preservado` : 'inexistente'}`)
      if (after.containers.length || after.networks.length) {
        out.step('DOWN', `restam recursos do projeto: ${JSON.stringify(after)}`)
        problems++
      }
    }
  }

  // 3. Anexos (só com --purge; pasta gerenciada dentro desta cópia).
  if (opts.purge && fs.existsSync(paths.uploads)) {
    fs.rmSync(paths.uploads, { recursive: true, force: true })
    out.step('DOWN', `anexos: ${path.relative(root, paths.uploads)} removida`)
  }

  // 4. Estado final.
  const remaining = fs.existsSync(paths.run) ? fs.readdirSync(paths.run).filter((f) => f.endsWith('.json')) : []
  let prev = {}
  try {
    prev = JSON.parse(fs.readFileSync(paths.stateFile, 'utf8'))
  } catch {
    // sem estado anterior
  }
  writeJsonAtomic(paths.stateFile, { ...prev, instanceId: identity.id, status: problems ? 'failed' : 'stopped', updatedAt: new Date().toISOString() })
  if (remaining.length) out.step('DOWN', `registros restantes: ${remaining.map((f) => path.join('.balcao/run', f)).join(', ')}`)
  out.line(problems ? `Status: FAILED (${problems} problema(s))` : 'Status: STOPPED')
  return problems ? EXIT.FAILURE : EXIT.OK
}

main()
  .then((code) => process.exit(code))
  .catch((err) => process.exit(printError(err)))
