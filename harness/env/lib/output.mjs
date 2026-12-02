// Saída operacional e códigos de saída comuns a up, down e status.
import fs from 'node:fs'

export const EXIT = Object.freeze({
  OK: 0,
  FAILURE: 1, // falha de execução (etapa indicada)
  PREREQ: 2, // pré-requisito ausente, configuração inválida ou uso incorreto
  STOPPED: 3, // somente status: ambiente parado
  INTERRUPTED: 130,
})

// Falha operacional com contexto acionável. O chamador decide o código.
export class OpError extends Error {
  constructor(step, message, { code = EXIT.FAILURE, expected, found, fix, log, details } = {}) {
    super(message)
    this.step = step
    this.code = code
    this.expected = expected
    this.found = found
    this.fix = fix
    this.log = log
    this.details = details
  }
}

let logFile = null
export function setLogFile(file) {
  logFile = file
}

function write(line) {
  process.stdout.write(line + '\n')
  if (logFile) {
    try {
      fs.appendFileSync(logFile, line + '\n')
    } catch {
      // o log de arquivo é auxiliar; a saída no terminal continua
    }
  }
}

export const out = {
  line: (text = '') => write(text),
  step: (tag, text) => write(`[${tag}] ${text}`),
  warn: (text) => write(`AVISO: ${text}`),
}

export function printError(err) {
  if (err instanceof OpError) {
    write('')
    write(`ERRO [${err.step}]: ${err.message}`)
    if (err.expected) write(`  Esperado ....... ${err.expected}`)
    if (err.found) write(`  Encontrado ..... ${err.found}`)
    if (err.details) for (const l of String(err.details).split('\n')) write(`  | ${l}`)
    if (err.log) write(`  Log ............ ${err.log}`)
    if (err.fix) write(`  Como resolver .. ${err.fix}`)
    return err.code
  }
  write('')
  write(`ERRO [interno]: ${err && err.stack ? err.stack : String(err)}`)
  return EXIT.FAILURE
}

// Últimas linhas de um log, para mensagens de falha.
export function tail(file, lines = 15) {
  try {
    const content = fs.readFileSync(file, 'utf8').trimEnd().split('\n')
    return content.slice(-lines).join('\n')
  } catch {
    return '(log indisponível)'
  }
}

// Mascara a senha de URLs de conexão antes de imprimir.
export function maskUrl(value) {
  return String(value).replace(/(\/\/[^:/@]+:)[^@]*@/, '$1***@')
}
