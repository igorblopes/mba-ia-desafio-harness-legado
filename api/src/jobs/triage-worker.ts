import { PrismaClient } from '@prisma/client'
import { classifyTicket } from '../integrations/ai-client'
import { workerConfig } from '../config/runtime'

const prisma = new PrismaClient({
  datasources: { db: { url: workerConfig.databaseUrl } },
})

const interval = workerConfig.triageIntervalMs

async function runOnce() {
  const tickets = await prisma.ticket.findMany({
    where: { triageStatus: 'pending' },
    orderBy: { createdAt: 'asc' },
    take: 10,
  })

  for (const ticket of tickets) {
    try {
      const result = await classifyTicket(ticket)
      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { category: result.category, priority: result.priority, triageStatus: 'done' },
      })
      console.log(`chamado ${ticket.id} triado: ${result.category}/${result.priority}`)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.log(`falha na triagem do chamado ${ticket.id}: ${message}`)
      await prisma.ticket.update({ where: { id: ticket.id }, data: { triageStatus: 'failed' } })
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
  await prisma.$disconnect()
  console.log('worker encerrado')
  process.exit(0)
}

process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('SIGINT', () => void shutdown('SIGINT'))

console.log(`worker de triagem rodando a cada ${interval}ms`)
loop()
