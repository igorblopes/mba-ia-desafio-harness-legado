import { prisma } from './prisma'
import { Ticket, TicketCategory, TicketPriority } from '../domain/ticket'

// Acesso ao banco do worker de triagem (jobs/triage-worker.ts). Antes do Passo 11 o worker abria
// o próprio PrismaClient (VIO-041); a regra própria B2 exige que só repositories/ fale com o banco.
// As consultas são as mesmas que o worker fazia.
interface TriageRepository {
  pending(limit: number): Promise<Ticket[]>
  markDone(id: string, result: { category: TicketCategory; priority: TicketPriority }): Promise<void>
  markFailed(id: string): Promise<void>
}

class PrismaTriageRepository implements TriageRepository {
  pending(limit: number) {
    return prisma.ticket.findMany({
      where: { triageStatus: 'pending' },
      orderBy: { createdAt: 'asc' },
      take: limit,
    })
  }

  async markDone(id: string, result: { category: TicketCategory; priority: TicketPriority }) {
    await prisma.ticket.update({
      where: { id },
      data: { category: result.category, priority: result.priority, triageStatus: 'done' },
    })
  }

  async markFailed(id: string) {
    await prisma.ticket.update({ where: { id }, data: { triageStatus: 'failed' } })
  }
}

export const triageRepository: TriageRepository = new PrismaTriageRepository()
