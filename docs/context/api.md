# Contexto da API e do worker (`api/`)

> Nível 2. Para rota, serviço, repositório, Prisma, seed, worker e IA. Mapa geral e matriz de fronteiras: [arquitetura.md](arquitetura.md). Exemplos de código: [padroes.md](padroes.md). Decisão das camadas: [ADR-015](../architecture/adr/ADR-015-camadas-da-api-composicao-e-erros-de-dominio.md).

## 1. O que não pode mudar

- **A API HTTP**: rotas, corpos, status e códigos de erro. A suíte `blackbox/` é o contrato e o avaliador roda a cópia dela do repositório base. Refatorar pode; mudar resposta não, mesmo que pareça bug.
- As contas da seed, a IA em modo fake por padrão (sem chave), o worker como processo separado e as pastas fixas ([arquitetura.md §2](arquitetura.md#2-mapa-do-repositório)).
- Formato de erro: `{"error": "<código>", "message": "<texto>"}`, montado só em `api/src/http/errors.ts`.

## 2. Camadas e caminho de uma requisição

`main.ts` → `createServices()` (`composition.ts`) → `createApp(services)` (`http/app.ts`) → rota (`http/routes/<recurso>.ts`, fábrica que recebe serviços) → serviço (`services/`) → repositório (`repositories/`, interface que o serviço recebe pelo construtor) → Prisma.

| Camada | Faz | Não faz (gate) |
|---|---|---|
| `http/routes/` | Lê `req` (params, query, body, arquivo do multer), chama `requireAuth`/`requireRole`/`currentUser` de `http/middlewares/auth.ts`, chama o serviço, converte para JSON (ex.: `toTicketJson`), repassa erros com `next(err)` ou `asyncHandler` | Importar repositório ou Prisma (G4); `process.env` (G5) |
| `services/` | Valida entrada com zod, aplica papel/posse, lança `DomainError`, orquestra repositórios e IA | Conhecer `express`/`multer`/`http` (G6); instanciar repositório (B2) |
| `repositories/` | Uma interface + uma classe Prisma + `export const <nome>Repository = new …` por arquivo; usa `prisma` de `./prisma` | Regras de negócio |
| `domain/` | Tipos (`Ticket`, `CurrentUser`, `TICKET_STATUSES`…) e `DomainError` | Importar outras camadas (convenção) |
| `integrations/ai-client.ts` | `classifyTicket`, `suggestReply` (fake ou openai conforme `aiConfig()`) | — |
| `config/` | `env.ts` (zod: `DATABASE_URL`, `NODE_ENV`, `CORS_ORIGIN`; exige banco), `runtime.ts` (porta, JWT, pasta de anexos, intervalo do worker, IA; não exige banco) | — |

Códigos de `DomainError` e status (em `http/errors.ts`): `forbidden` 403, `not_found` 404, `validation_error` 422, `invalid_transition` 409, `file_too_large` 413, `unsupported_type` 415. Um código novo é mudança de contrato: só com pedido explícito. `ticket-service.ts` lança `Error` genérico (500) de propósito para inconsistência interna (GAP-008); não "corrija" isso.

## 3. Receitas

**Endpoint novo (com pedido explícito, porque muda a API):** serviço com o método e o teste ao lado → se precisar de dado, método no repositório → rota na fábrica do recurso (ou fábrica nova registrada em `app.ts` e ligada em `AppServices`/`composition.ts`) → `npm test`, `npm run gates`, caixa-preta. Referências: `http/routes/stats.ts` + `services/stats-service.ts` + `repositories/stats-repository.ts`.

**Dado novo do banco:** método na interface e na classe Prisma do repositório (ou repositório novo, ligado em `composition.ts` ou na entrada do job). Nunca `new PrismaClient()` fora de `repositories/prisma.ts` (B2).

**Configuração nova:** chave em `config/runtime.ts` (lida do ambiente, com o padrão antigo) e, se a cópia precisa de valor próprio, entrada em `api/.env.example`. O `.env` de cada cópia é gerado por `npm run up` (chaves gerenciadas: [isolation/03](../isolation/03-resource-isolation-matrix.md)); não edite as chaves gerenciadas à mão.

**Mudança no worker:** a lógica de triagem fica em `jobs/triage-worker.ts` com `triageRepository` (`repositories/triage-repository.ts`) e `classifyTicket`. Mantenha o encerramento gracioso (SIGTERM/SIGINT → termina o ciclo → `disconnectDatabase()`), que o `npm run down` usa. Para provocar falha de triagem no modo fake, ponha `[falha-ia]` no título do chamado (`integrations/ai-client.ts`).

**Schema do banco:** muda o contrato de dados; precisa de pedido explícito. Nunca edite migration já aplicada (convenção; o Prisma confere o checksum). `npm run db:migrate` (em `api/`) só aplica migrations existentes (`prisma migrate deploy`); `npm run up` faz isso sozinho. Criar migration nova não tem script no projeto e não foi verificado no Passo 12.

**Seed (`api/prisma/seed.ts`):** idempotente (pode rodar várias vezes; `npm run up` roda). Não mude as contas.

## 4. Testes

| Tipo | Onde | Comando (em `api/`) | Precisa do ambiente? |
|---|---|---|---|
| Unitário (G3) | `api/src/**/*.test.ts`, ao lado do código | `npm test` | Não |
| Integração | `api/test/integration/` (banco `<banco>_test`) | `npm run test:integration` | Sim (`npm run up` cria o banco de teste) |
| Caixa-preta | `blackbox/tests/` | ver [operacao.md §2](operacao.md#2-comandos) | Sim |

Teste de serviço usa um repositório falso escrito no próprio teste (ex.: `services/stats-service.test.ts`), sem banco. Teste novo em pasta de teste fora de `api/src` não conta para a G3. Rode a caixa-preta só de dentro de `blackbox/` (rodar `npx vitest` na raiz da cópia executou também os testes de integração e apagou a seed: OC-P11-04).

## 5. Gates que mais pegam aqui

G1, G2 (`any`, variável sem uso), G4, G5, G6, G7, G9, G10 (export sem consumidor, arquivo sem uso), B1, B2. Matriz completa: [gates.md](gates.md).
