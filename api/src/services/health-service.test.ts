import { describe, expect, it } from 'vitest'
import { HealthService } from './health-service'

describe('HealthService', () => {
  it('resolve quando o banco responde', async () => {
    await expect(new HealthService({ ping: async () => {} }).checkDatabase()).resolves.toBeUndefined()
  })

  it('rejeita quando o banco não responde', async () => {
    const service = new HealthService({ ping: async () => Promise.reject(new Error('sem conexão')) })
    await expect(service.checkDatabase()).rejects.toThrow('sem conexão')
  })
})
