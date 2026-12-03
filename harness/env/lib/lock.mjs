// Trava LOCAL da cópia (.balcao/lock): impede up/up e up/down simultâneos na MESMA cópia.
// Não existe trava global: cópias diferentes nunca esperam umas pelas outras.
// Criação atômica (O_EXCL). Trava de processo que já morreu (ou cujo PID foi reutilizado
// por outro programa) é considerada abandonada e substituída — com no máximo 2 tentativas.
import fs from 'node:fs'
import path from 'node:path'
import { paths } from './context.mjs'
import { capture } from './exec.mjs'
import { EXIT, OpError } from './output.mjs'

const lockFile = () => `${paths.state}/lock`

function holderAlive(info) {
  if (!info || !Number.isInteger(info.pid)) return false
  try {
    process.kill(info.pid, 0)
  } catch (err) {
    if (err.code !== 'EPERM') return false
  }
  // PID vivo só conta se ainda for um comando do harness desta cópia (PID reutilizado = abandonada)
  const ps = capture('ps', ['-o', 'args=', '-p', String(info.pid)])
  if (ps.code !== 0) return process.platform === 'win32'
  if (!ps.stdout.includes('harness/env/')) return false
  // "<raiz>/" e não só "<raiz>": senão /x/copia tomaria como sua a trava de um comando de
  // /x/copia-2 (prefixo comum) — mesma regra de processes.mjs (OC-P6-02, DEF-ISO-02)
  if (ps.stdout.includes(paths.root + path.sep)) return true
  // "npm run up" chama "node harness/env/up.mjs" (caminho relativo): confere o diretório do processo
  try {
    return fs.realpathSync(`/proc/${info.pid}/cwd`) === paths.root
  } catch {
    return true // sem /proc (macOS): comando do harness vivo, tratado como ocupado
  }
}

export function acquireLock(command) {
  fs.mkdirSync(paths.state, { recursive: true })
  const me = { pid: process.pid, command, startedAt: new Date().toISOString() }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = fs.openSync(lockFile(), 'wx')
      fs.writeSync(fd, JSON.stringify(me) + '\n')
      fs.closeSync(fd)
      const release = () => {
        try {
          const cur = JSON.parse(fs.readFileSync(lockFile(), 'utf8'))
          if (cur.pid === process.pid) fs.rmSync(lockFile(), { force: true })
        } catch {
          // já removida
        }
      }
      process.on('exit', release)
      return { release, replaced: attempt > 0 }
    } catch (err) {
      if (err.code !== 'EEXIST') throw err
      let info = null
      try {
        info = JSON.parse(fs.readFileSync(lockFile(), 'utf8'))
      } catch {
        // trava sendo escrita ou corrompida: tratada como abandonada na 2ª tentativa
      }
      if (info && holderAlive(info)) {
        throw new OpError('trava', `outra operação ("npm run ${info.command}", PID ${info.pid}) está em andamento nesta cópia desde ${info.startedAt}`, {
          code: EXIT.PREREQ,
          fix: `Aguarde ela terminar ou interrompa-a (Ctrl+C no terminal dela). Outras cópias não são afetadas. Trava: .balcao/lock`,
        })
      }
      if (!info && attempt === 0) {
        // pode ser uma escrita em andamento; uma única releitura curta
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200)
        continue
      }
      fs.rmSync(lockFile(), { force: true })
    }
  }
  throw new OpError('trava', 'não foi possível obter a trava da cópia (.balcao/lock)', { code: EXIT.PREREQ, fix: 'Confira se há outra operação em andamento; se não houver, apague .balcao/lock.' })
}
