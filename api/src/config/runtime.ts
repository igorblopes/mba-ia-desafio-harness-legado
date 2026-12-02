// Configuração lida do ambiente que não depende do banco (G5: process.env só aparece em
// api/src/config/). Os padrões são os mesmos que cada consumidor usava antes do Passo 9.
//
// Separado de env.ts porque env.ts valida DATABASE_URL na carga do módulo: serviços e
// integrações também rodam nos testes unitários, que não têm banco nem .env.

// Lidos uma vez, na carga do módulo (como antes em main.ts, middlewares/auth.ts,
// services/attachment-service.ts e jobs/triage-worker.ts).
export const serverConfig = {
  port: process.env.PORT || 4000,
}

export const authConfig = {
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
}

export const uploadConfig = {
  dir: process.env.UPLOAD_DIR || '/tmp/balcao/uploads',
}

// A URL do banco do worker vem de config/env.ts (DATABASE_URL validada), usada por repositories/.
export const workerConfig = {
  triageIntervalMs: Number(process.env.TRIAGE_INTERVAL_MS || 2000),
}

// Lida a cada chamada (como antes em integrations/ai-client.ts e na rota de sugestão):
// a IA fica em modo fake sempre que AI_MODE não for exatamente "openai" (RN-03).
export function aiConfig() {
  return {
    mode: process.env.AI_MODE === 'openai' ? ('openai' as const) : ('fake' as const),
    openaiApiKey: process.env.OPENAI_API_KEY,
  }
}
