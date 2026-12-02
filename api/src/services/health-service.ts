import { HealthRepository } from '../repositories/health-repository'

export class HealthService {
  constructor(private db: HealthRepository) {}

  // Rejeita quando o banco não responde; a rota traduz isso no 503 de /api/health.
  checkDatabase() {
    return this.db.ping()
  }
}
