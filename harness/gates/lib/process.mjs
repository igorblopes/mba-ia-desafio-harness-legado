// Execução controlada de uma ferramenta (Process Runner).
//
// - executável e argumentos separados (spawn sem shell): nada de concatenação nem eval;
// - stdin fechado (o gate nunca espera interação);
// - stdout e stderr capturados separadamente e também na ordem de chegada, com limite de
//   tamanho (saída truncada não é interpretável: o executor classifica como ERROR);
// - timeout e interrupção encerram o GRUPO de processos da ferramenta (POSIX: o filho é
//   líder do próprio grupo; netos também recebem o sinal), SIGTERM e depois SIGKILL;
//   nunca toca em processos que não foram iniciados por esta execução;
// - o código de saída e o sinal originais são devolvidos sem reinterpretação.
import { spawn } from 'node:child_process'

export const MAX_OUTPUT_BYTES = 16 * 1024 * 1024
export const KILL_GRACE_MS = 3_000
const POSIX = process.platform !== 'win32'

function killTree(child, sig) {
  if (child.exitCode !== null || child.signalCode !== null) return
  try {
    if (POSIX) process.kill(-child.pid, sig)
    else child.kill(sig)
  } catch {
    // o grupo já terminou
  }
}

// Resultado: { code, signal, stdout, stderr, combined, durationMs, timedOut, aborted,
//              truncated, spawnError, pid }
export function runProcess({ file, args = [], cwd, env, timeoutMs, signal, onStart }) {
  return new Promise((resolve) => {
    const started = Date.now()
    const out = { stdout: [], stderr: [], combined: [], bytes: 0 }
    let timedOut = false
    let aborted = false
    let truncated = false
    let spawnError = null
    let timer = null
    let graceTimer = null
    let child
    try {
      child = spawn(file, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], detached: POSIX, windowsHide: true })
    } catch (e) {
      resolve({ code: null, signal: null, stdout: '', stderr: '', combined: '', durationMs: 0, timedOut, aborted, truncated, spawnError: e, pid: null })
      return
    }

    const stop = () => {
      killTree(child, 'SIGTERM')
      graceTimer = setTimeout(() => killTree(child, 'SIGKILL'), KILL_GRACE_MS)
      graceTimer.unref()
    }
    const collect = (stream, name) => {
      stream.on('data', (buf) => {
        if (truncated) return
        out.bytes += buf.length
        if (out.bytes > MAX_OUTPUT_BYTES) {
          truncated = true
          stop()
          return
        }
        out[name].push(buf)
        out.combined.push(buf)
      })
    }
    collect(child.stdout, 'stdout')
    collect(child.stderr, 'stderr')

    if (timeoutMs) {
      timer = setTimeout(() => {
        timedOut = true
        stop()
      }, timeoutMs)
    }
    const onAbort = () => {
      aborted = true
      stop()
    }
    if (signal) {
      if (signal.aborted) onAbort()
      else signal.addEventListener('abort', onAbort, { once: true })
    }

    child.on('spawn', () => onStart && onStart(child.pid))
    child.on('error', (e) => {
      spawnError = e
    })
    child.on('close', (code, sig) => {
      clearTimeout(timer)
      clearTimeout(graceTimer)
      if (signal) signal.removeEventListener('abort', onAbort)
      // Garante que nenhum neto do grupo fique para trás depois que o líder saiu.
      if (POSIX && child.pid) {
        try {
          process.kill(-child.pid, 'SIGKILL')
        } catch {
          // grupo vazio: nada a encerrar
        }
      }
      const text = (parts) => Buffer.concat(parts).toString('utf8')
      resolve({
        code: spawnError ? null : code,
        signal: spawnError ? null : sig,
        stdout: text(out.stdout),
        stderr: text(out.stderr),
        combined: text(out.combined),
        durationMs: Date.now() - started,
        timedOut,
        aborted,
        truncated,
        spawnError,
        pid: child.pid ?? null,
      })
    })
  })
}
