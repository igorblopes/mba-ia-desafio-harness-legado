import { describe, expect, it } from 'vitest'
import { ReplySuggestionService } from './reply-suggestion-service'
import { TicketService } from './ticket-service'
import { DomainError } from '../domain/errors'
import { CurrentUser } from '../domain/ticket'
import { UserRepository } from '../repositories/user-repository'

const ticket = { id: 't1', customerId: 'c1', title: 'Erro no login', description: 'Não consigo entrar' }

const tickets = {
  getById: async (_user: CurrentUser, id: string) => {
    if (id !== ticket.id) throw new DomainError('not_found', 'Chamado não encontrado')
    return ticket
  },
} as unknown as TicketService

function users(name: string | null): UserRepository {
  const user = name && { id: 'c1', name, email: 'c@x.com', passwordHash: 'h', role: 'customer' as const, createdAt: new Date() }
  return { findById: async () => user || null, findByEmail: async () => null, create: async () => Promise.reject(new Error('não usado')) }
}

const agent: CurrentUser = { id: 'a1', role: 'agent' }

describe('ReplySuggestionService', () => {
  it('sugere a resposta padrão do modo fake com o nome do cliente', async () => {
    const service = new ReplySuggestionService(tickets, users('Maria'))
    expect(await service.suggest(agent, 't1')).toBe(
      'Olá, Maria! Recebemos o seu chamado "Erro no login" e a nossa equipe já está analisando.',
    )
  })

  it('usa "cliente" quando a conta do cliente não existe', async () => {
    const service = new ReplySuggestionService(tickets, users(null))
    expect(await service.suggest(agent, 't1')).toContain('Olá, cliente!')
  })

  it('recusa cliente antes de consultar o chamado', async () => {
    const service = new ReplySuggestionService(tickets, users('Maria'))
    await expect(service.suggest({ id: 'c1', role: 'customer' }, 'inexistente')).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('propaga chamado inexistente', async () => {
    const service = new ReplySuggestionService(tickets, users('Maria'))
    await expect(service.suggest(agent, 'inexistente')).rejects.toMatchObject({ code: 'not_found' })
  })
})
