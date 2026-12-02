// Entrada do worker de triagem e sua raiz de composição: liga o repositório de triagem
// (repositories/) à integração de IA. O banco só é acessado por repositories/ (regra própria B2).
import { classifyTicket } from '../integrations/ai-client'
import { workerConfig } from '../config/runtime'
import { disconnectDatabase } from '../repositories/lifecycle'
import { triageRepository } from '../repositories/triage-repository'

const interval = workerConfig.triageIntervalMs

async function runOnce() {
  const tickets = await triageRepository.pending(10)

  for (const ticket of tickets) {
    try {
      const result = await classifyTicket(ticket)
      await triageRepository.markDone(ticket.id, result)
      console.log(`chamado ${ticket.id} triado: ${result.category}/${result.priority}`)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.log(`falha na triagem do chamado ${ticket.id}: ${message}`)
      await triageRepository.markFailed(ticket.id)
    }
  }
}

let stopping = false
let timer: NodeJS.Timeout | undefined
let current: Promise<void> = Promise.resolve()

async function cycle() {
  try {
    await runOnce()
  } catch (err) {
    console.log('erro no worker', err)
  }
}

async function loop() {
  current = cycle()
  await current
  if (!stopping) timer = setTimeout(loop, interval)
}

// Encerramento gracioso (VIO-044): termina o ciclo em andamento, fecha a conexão e sai com 0.
async function shutdown(signal: string) {
  if (stopping) return
  stopping = true
  console.log(`worker recebeu ${signal}, encerrando`)
  if (timer) clearTimeout(timer)
  await current
  await disconnectDatabase()
  console.log('worker encerrado')
  process.exit(0)
}

process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('SIGINT', () => void shutdown('SIGINT'))

console.log(`worker de triagem rodando a cada ${interval}ms`)
loop()
