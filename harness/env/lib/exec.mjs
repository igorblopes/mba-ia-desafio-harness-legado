// Execução de subprocessos com propagação de código de saída.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'

// Executa e captura stdout/stderr (comandos curtos: docker, git, ps).
export function capture(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts })
  return {
    code: r.error ? null : r.status,
    error: r.error || null,
    stdout: (r.stdout || '').trim(),
    stderr: (r.stderr || '').trim(),
  }
}

// Executa redirecionando a saída para um arquivo de log (comandos longos: npm ci,
// prisma, compose up). Resolve com o código de saída; nunca o mascara.
export function runToLog(cmd, args, { cwd, env, logFile, header }) {
  return new Promise((resolve) => {
    fs.appendFileSync(logFile, `\n=== ${new Date().toISOString()} ${header || [cmd, ...args].join(' ')} ===\n`)
    const fd = fs.openSync(logFile, 'a')
    const child = spawn(cmd, args, { cwd, env, stdio: ['ignore', fd, fd] })
    child.on('error', (err) => {
      fs.closeSync(fd)
      fs.appendFileSync(logFile, `falha ao executar ${cmd}: ${err.message}\n`)
      resolve({ code: null, error: err })
    })
    child.on('close', (code, signal) => {
      fs.closeSync(fd)
      resolve({ code: code ?? (signal ? 128 : 1), signal })
    })
  })
}
