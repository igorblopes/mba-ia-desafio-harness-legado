# 06 — Arquitetura Após a Remediação

> Arquitetura **efetivamente implementada** no fim do Passo 9. A AS-IS ([discovery/04](../discovery/04-architecture-as-is.md)) e a TO-BE ([architecture/03](../architecture/03-architecture-to-be.md)) não foram reescritas; este documento registra a terceira referência.

## 1. API

```mermaid
flowchart LR
    main[main.ts] --> comp[composition.ts]
    main --> app[http/app.ts<br/>createApp]
    comp --> svc
    comp --> repo
    app --> routes[http/routes/*<br/>fábricas]
    routes --> svc[services/*]
    routes --> mw[http/middlewares/auth]
    app --> herr[http/errors<br/>DomainError → status]
    svc --> dom[domain/<br/>ticket, errors]
    svc --> repoi[repositories/*<br/>interfaces]
    svc --> integ[integrations/ai-client]
    svc --> cfg[config/runtime]
    repo[repositories/*<br/>Prisma] --> prisma[(Prisma / Postgres)]
    integ --> openai[[openai SDK]]
    integ --> cfg
    herr --> dom
    mw --> cfg
    worker[jobs/triage-worker.ts] --> integ
    worker --> cfg
    worker --> prisma
    classDef novo fill:#e6f4ea,stroke:#2e7d32
    class comp,dom,cfg novo
```

Setas que **deixaram de existir**: `http → repositories` (G4), `http/routes → openai` (G7), `services → http` e `services → express` (G6), `ticket-service ↔ notification-service` (G9), `web → api` (G8), leituras de ambiente fora de `config/` (G5).

## 2. Matriz

| Aspecto | Arquitetura anterior (AS-IS) | Arquitetura resultante | Regra |
|---|---|---|---|
| Composição | Cada rota instanciava serviços com repositórios no topo do módulo | `composition.ts` (chamado por `main.ts`) monta os serviços; `createApp(services)`; rotas são fábricas | G4 |
| Health | Rota fazia `prisma.$queryRaw` | `HealthService.checkDatabase()` → `HealthRepository.ping()` | G4 |
| Stats | Rota fazia três `groupBy` e montava o JSON | `StatsRepository.countTickets()` (Prisma) + `StatsService.summary()` (zeros, `untriaged`, ordem das chaves) | G4 |
| `/me` | Rota lia `userRepository` | `AuthService.getProfile()` | G4 |
| Sugestão de resposta | Rota com SDK `openai`, `process.env` e prompt próprio; integração com outro prompt, sem uso | `ReplySuggestionService` → `integrations/ai-client.suggestReply` (prompt da rota) | G7, G5, G10 |
| Erros de negócio | Serviços lançavam `HttpError(status, …)` | Serviços lançam `DomainError(code, …)`; `http/errors.ts` mapeia código → status | G6 |
| Upload | Serviço recebia `Request` (express) e lia `req.file` (multer) | Serviço recebe `(user, ticketId, file)`; a rota converte o arquivo do multer | G6 |
| Configuração | `process.env` em 6 arquivos, `import.meta.env` em 3 | `config/env.ts` (banco, CORS) + `config/runtime.ts` (porta, JWT, anexos, IA, worker); `web/src/config/env.ts` (`API_URL`) | G5 |
| Referência do chamado | `formatTicketRef` em `ticket-service` (ciclo) | `domain/ticket.ts` | G9 |
| Tipos do front | Importados de `api/src/domain/ticket` | Declarados em `web/src/api/tickets.ts` | G8 |
| Usuário autenticado | `(req as any).user` | `requireAuth` anexa; `currentUser(req)` lê tipado | G2 |
| Código morto | `legacy-sla.ts`, `calculateSlaDeadline`, `formatCurrency`, `lodash`, `axios` | Removidos | G10 |

## 3. Contratos introduzidos ou modificados (internos)

| Contrato | Onde | Consumidores |
|---|---|---|
| `DomainError`, `DomainErrorCode` | `api/src/domain/errors.ts` | serviços, `http/errors.ts`, testes |
| `createApp(services: AppServices)` | `api/src/http/app.ts` | `main.ts`, `composition.ts` (tipo) |
| `createServices()` | `api/src/composition.ts` | `main.ts` |
| `healthRoutes`, `authRoutes`, `ticketRoutes`, `attachmentRoutes`, `statsRoutes` (antes `export default router`) | `api/src/http/routes/*` | `http/app.ts` |
| `HealthService`, `StatsService`, `ReplySuggestionService`, `AuthService.getProfile` | `api/src/services/` | rotas, composição |
| `HealthRepository`, `StatsRepository` (+ singletons) | `api/src/repositories/` | serviços, composição |
| `AttachmentService.upload(user, ticketId, file)` (antes `upload(req, ticketId)`) | serviço | rota de chamados, testes |
| `TicketService.list(user, { status?: unknown; page?: unknown })` | serviço | rota |
| `ReplyWithAuthor`; `findByIdWithDetails` tipado | `repositories/` | serviço, testes |
| `serverConfig`, `authConfig`, `uploadConfig`, `workerConfig`, `aiConfig()` | `api/src/config/runtime.ts` | main, auth, upload, worker, IA |
| `API_URL` | `web/src/config/env.ts` | cliente, upload, download |
| `currentUser(req)` | `api/src/http/middlewares/auth.ts` | rotas |
| `errorMessage(err)` | `web/src/utils/errors.ts` | 4 páginas |

**Contrato externo (API HTTP): inalterado** — caixa-preta 51/51 e comparação de 69 requisições antigo × novo sem diferença ([07](07-functional-regression-results.md)).

## 4. Limitações remanescentes

- O worker continua com `PrismaClient` próprio (VIO-041): nenhuma regra G1–G10 o cobre; oportunidade no doc 11.
- `HttpError` continua existindo em `http/` (rotas de auth usam para 401/409/422 de validação) — correto pela G6, que só olha `services/`.
- A G4 é direta: a composição fora de `http/` é a forma permitida de ligar rotas e repositórios; uma regra própria poderia exigir que só `main.ts`/`composition.ts` importem repositórios (doc 11).
