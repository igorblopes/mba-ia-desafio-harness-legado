import { createApp } from './http/app'
import { createServices } from './composition'
import { serverConfig } from './config/runtime'

const port = serverConfig.port
const app = createApp(createServices())

const server = app.listen(port, () => {
  console.log(`API rodando em http://localhost:${port}`)
})

// Encerramento gracioso (VIO-044): para de aceitar conexões e sai com 0.
// O harness envia SIGTERM ao grupo de processos; Ctrl+C envia SIGINT.
let stopping = false
function shutdown(signal: string) {
  if (stopping) return
  stopping = true
  console.log(`API recebeu ${signal}, encerrando`)
  server.close(() => {
    console.log('API encerrada')
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 5000).unref()
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
