import { prisma } from './prisma'

// Encerramento da conexão compartilhada com o banco (usado pelo worker no desligamento gracioso).
// Fica em repositories/ porque só esta camada conhece o cliente do banco (regra própria B2).
export function disconnectDatabase(): Promise<void> {
  return prisma.$disconnect()
}
