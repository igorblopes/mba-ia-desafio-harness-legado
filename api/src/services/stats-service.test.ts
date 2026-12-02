import { describe, expect, it } from 'vitest'
import { StatsService } from './stats-service'
import { StatsRepository } from '../repositories/stats-repository'

function repo(counts: Awaited<ReturnType<StatsRepository['countTickets']>>): StatsRepository {
  return { countTickets: async () => counts }
}

describe('StatsService', () => {
  it('preenche com zero as chaves sem chamados', async () => {
    const service = new StatsService(repo({ byStatus: [], byCategory: [], byPriority: [] }))
    expect(await service.summary()).toEqual({
      byStatus: { open: 0, in_progress: 0, resolved: 0 },
      byCategory: { billing: 0, technical: 0, account: 0, other: 0, untriaged: 0 },
      byPriority: { low: 0, medium: 0, high: 0, urgent: 0, untriaged: 0 },
    })
  })

  it('conta chamados sem triagem como untriaged e mantém a ordem das chaves', async () => {
    const service = new StatsService(
      repo({
        byStatus: [
          { status: 'resolved', count: 2 },
          { status: 'open', count: 5 },
        ],
        byCategory: [
          { category: null, count: 3 },
          { category: 'billing', count: 4 },
        ],
        byPriority: [
          { priority: 'urgent', count: 1 },
          { priority: null, count: 6 },
        ],
      }),
    )
    const summary = await service.summary()
    expect(summary).toEqual({
      byStatus: { open: 5, in_progress: 0, resolved: 2 },
      byCategory: { billing: 4, technical: 0, account: 0, other: 0, untriaged: 3 },
      byPriority: { low: 0, medium: 0, high: 0, urgent: 1, untriaged: 6 },
    })
    expect(JSON.stringify(summary)).toBe(
      '{"byStatus":{"open":5,"in_progress":0,"resolved":2},' +
        '"byCategory":{"billing":4,"technical":0,"account":0,"other":0,"untriaged":3},' +
        '"byPriority":{"low":0,"medium":0,"high":0,"urgent":1,"untriaged":6}}',
    )
  })
})
