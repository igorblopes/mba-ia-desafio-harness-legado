// Raiz de composição da API: o único lugar que liga serviços às implementações Prisma dos
// repositórios. As rotas (http/) recebem os serviços prontos e não conhecem repositórios nem
// o Prisma (G4). O worker (jobs/triage-worker.ts) continua um processo separado.
import { AppServices } from './http/app'
import { attachmentRepository } from './repositories/attachment-repository'
import { healthRepository } from './repositories/health-repository'
import { replyRepository } from './repositories/reply-repository'
import { statsRepository } from './repositories/stats-repository'
import { ticketRepository } from './repositories/ticket-repository'
import { userRepository } from './repositories/user-repository'
import { AttachmentService } from './services/attachment-service'
import { AuthService } from './services/auth-service'
import { HealthService } from './services/health-service'
import { ReplySuggestionService } from './services/reply-suggestion-service'
import { StatsService } from './services/stats-service'
import { TicketService } from './services/ticket-service'

export function createServices(): AppServices {
  const tickets = new TicketService(ticketRepository, replyRepository)
  return {
    health: new HealthService(healthRepository),
    auth: new AuthService(userRepository),
    tickets,
    attachments: new AttachmentService(attachmentRepository, tickets),
    suggestions: new ReplySuggestionService(tickets, userRepository),
    stats: new StatsService(statsRepository),
  }
}
