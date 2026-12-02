import { z } from 'zod'

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // Origem do front autorizada no CORS. Por cópia (o harness grava http://localhost:<porta do front>
  // em api/.env); o padrão é o valor fixo histórico, para quem sobe a API sem o harness.
  CORS_ORIGIN: z.string().url().default('http://localhost:5173'),
})

export const env = schema.parse(process.env)
