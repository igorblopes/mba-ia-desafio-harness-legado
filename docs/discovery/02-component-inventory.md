# 02 — Inventário de Componentes (Component Inventory)

> Commit analisado: `349a859`. Referências relativas à raiz. Classificação conforme [01 §2](01-repository-assessment.md#2-metodologia).
> Arquitetura e diagramas: [04](04-architecture-as-is.md). Grafo de imports: [06](06-dependency-analysis.md).

## 1. Aplicações e processos

| # | Aplicação | Localização | Responsabilidade | Tecnologia | Entrypoint | Evidência | Classif. |
|---|---|---|---|---|---|---|---|
| A1 | API HTTP | `api/src/` | Expor a API REST do Balcão em `/api/*` | Node + TypeScript (tsx) + Express 4 + Prisma 6 | `api/src/main.ts` via `npm run dev` (`tsx watch --env-file=.env`) ou `npm start` | `api/package.json:9-10`, `api/src/main.ts:1-7` | CONFIRMADO |
| A2 | Worker de triagem | `api/src/jobs/triage-worker.ts` | Classificar chamados `pending` em laço (a cada `TRIAGE_INTERVAL_MS`) | Node + tsx + Prisma + `ai-client` | `npm run worker` (`tsx --env-file=.env src/jobs/triage-worker.ts`) | `api/package.json:11`, `api/src/jobs/triage-worker.ts:1-42` | CONFIRMADO |
| A3 | Front (SPA) | `web/` | Telas de login, cadastro, chamados, detalhe e estatísticas | React 19 + React Router 7 + Vite 8 | `web/index.html:10` → `web/src/main.tsx` via `npm run dev` (`vite`) | `web/package.json:9-12`, `web/src/main.tsx:13-29` | CONFIRMADO |
| A4 | Suíte caixa-preta | `blackbox/` | Contrato HTTP da API, testado de fora via `API_URL` | Vitest 5 (sem tsconfig) | `npm test` (`vitest run --no-file-parallelism`) | `blackbox/package.json:9-11`, `blackbox/tests/helpers.ts:1` | CONFIRMADO |
| A5 | Banco | `docker-compose.yml` | PostgreSQL 16, banco `balcao` | Docker Compose | `docker compose up -d` | `docker-compose.yml:1-14` | CONFIRMADO |
| A6 | Kit dos gates | `kit-gates/` | Plantar violações G1–G10 e conferir o comando de gates | Bash + Git + npm | `bash kit-gates/verificar.sh <repo> "<gates>" [regra]` | `kit-gates/verificar.sh:1-277` | CONFIRMADO |
| A7 | Seed | `api/prisma/seed.ts` | Criar 3 contas e 3 chamados de exemplo | tsx + Prisma + bcryptjs | `npm run seed` | `api/package.json:12`, `api/prisma/seed.ts:1-85` | CONFIRMADO |

Total: **3 aplicações de runtime** (API, worker, front), **1 serviço de infraestrutura** (Postgres), **1 suíte de contrato** (blackbox), **1 ferramenta de verificação** (kit-gates) e **1 script operacional** (seed).

## 2. Componentes da API (`api/src/`)

| Componente | Localização | Responsabilidade | Tecnologia | Entrypoint / exporta | Depende de | Consumidores | Evidência |
|---|---|---|---|---|---|---|---|
| Bootstrap | `api/src/main.ts` | Lê `PORT` e chama `app.listen` | Node | — | `http/app` | (processo) | `api/src/main.ts:1-7` |
| Configuração | `api/src/config/env.ts` | Valida **só** `DATABASE_URL` e `NODE_ENV` com zod | zod 4 | `env` | `zod` | `repositories/prisma.ts` | `api/src/config/env.ts:1-8` |
| Domínio | `api/src/domain/ticket.ts` | Tipos (`Role`, `TicketStatus`, `TicketCategory`, `TicketPriority`, `TriageStatus`, `Ticket`, `CurrentUser`) e listas de valores | TS puro | 10 exports | — | services, repositories, integrations, **web** (G8) | `api/src/domain/ticket.ts:1-32` |
| App HTTP | `api/src/http/app.ts` | Monta Express, CORS fixo, JSON, 5 routers, 404 e handler de erro | Express, cors | `app` | routes, errors | `main.ts` | `api/src/http/app.ts:1-22` |
| Erros HTTP | `api/src/http/errors.ts` | `HttpError`, `asyncHandler`, `notFoundHandler`, `errorHandler` (formato `{error, message}`) | Express | 4 exports | `express` | routes, app, **services** (G6) | `api/src/http/errors.ts:1-35` |
| Autenticação | `api/src/http/middlewares/auth.ts` | Emite/verifica JWT (8 h), `requireAuth`, `requireRole`; lê `JWT_SECRET` direto | jsonwebtoken | `signToken`, `requireAuth`, `requireRole` | `express`, `jsonwebtoken` | routes | `api/src/http/middlewares/auth.ts:1-32` |
| Rota health | `api/src/http/routes/health.ts` | `GET /api/health` com `SELECT 1` direto no Prisma | Express + Prisma | router | `repositories/prisma` (G4) | app | `api/src/http/routes/health.ts:1-16` |
| Rota auth | `api/src/http/routes/auth.ts` | register, login, me; validação zod na rota; mapeia erros de domínio para HTTP | Express | router | `auth-service`, `user-repository` (G4) | app | `api/src/http/routes/auth.ts:1-54` |
| Rota tickets | `api/src/http/routes/tickets.ts` | CRUD de chamado, assign, resolve, replies, upload (multer), **suggest-reply com OpenAI na rota**; serialização | Express, multer, openai | router, `toTicketJson` | services, 4 repositórios (G4), `openai` (G7) | app | `api/src/http/routes/tickets.ts:1-139` |
| Rota attachments | `api/src/http/routes/attachments.ts` | Download de anexo com `Content-Disposition` | Express | router | services, 3 repositórios (G4) | app | `api/src/http/routes/attachments.ts:1-28` |
| Rota stats | `api/src/http/routes/stats.ts` | Agregações `groupBy` direto no Prisma | Express + Prisma | router | `repositories/prisma` (G4) | app | `api/src/http/routes/stats.ts:1-36` |
| Serviço de chamados | `api/src/services/ticket-service.ts` | Regras de criação, listagem, permissão, transições, respostas e reabertura; também `formatTicketRef`, `calculateSlaDeadline` (morto) | zod | `TicketService` + 3 exports | `http/errors` (G6), domain, interfaces de repositório, `notification-service` (ciclo G9) | routes, `notification-service`, testes | `api/src/services/ticket-service.ts:1-117` |
| Serviço de anexos | `api/src/services/attachment-service.ts` | Upload (tamanho, MIME, gravação em disco) e download; recebe `Request` do Express | fs, crypto | `AttachmentService` | `express` (tipo, G6), `http/errors` (G6), `ticket-service`, repo | routes | `api/src/services/attachment-service.ts:1-62` |
| Serviço de auth | `api/src/services/auth-service.ts` | Cadastro (hash bcrypt), login, schemas zod, `serializeUser` | bcryptjs, zod | `AuthService` + 5 exports | `user-repository` (interface) | `routes/auth`, testes | `api/src/services/auth-service.ts:1-41` |
| Notificação | `api/src/services/notification-service.ts` | `console.log` ao atribuir chamado | — | `notifyAssignee` | `ticket-service` (ciclo G9) | `ticket-service` | `api/src/services/notification-service.ts:1-5` |
| Cliente Prisma | `api/src/repositories/prisma.ts` | Singleton `PrismaClient` com URL de `env` | Prisma | `prisma` | `config/env` | repositórios, `routes/health`, `routes/stats`, testes de integração | `api/src/repositories/prisma.ts:1-7` |
| Repositórios | `api/src/repositories/{ticket,reply,attachment,user}-repository.ts` | Interface + implementação Prisma + instância singleton | Prisma | `XRepository`, `PrismaXRepository`, `xRepository` | `prisma.ts` | services (interfaces), routes (instâncias) | `ticket-repository.ts:1-62`, `reply-repository.ts:1-16`, `attachment-repository.ts:1-28`, `user-repository.ts:1-31` |
| Integração de IA | `api/src/integrations/ai-client.ts` | Classificação fake (palavras-chave) e OpenAI; sugestão fake/OpenAI (`suggestReply` não usada) | openai | 5 exports | `openai`, domain | worker, testes | `api/src/integrations/ai-client.ts:1-94` |
| Worker | `api/src/jobs/triage-worker.ts` | Polling de `pending`, classificação, update `done/failed` | Prisma (cliente próprio) | — | `@prisma/client`, `ai-client` | (processo) | `api/src/jobs/triage-worker.ts:1-42` |
| Utilitário SLA | `api/src/utils/legacy-sla.ts` | Cálculo de SLA em horas úteis — **não importado por ninguém** | TS puro | 4 exports | — | **nenhum** | `api/src/utils/legacy-sla.ts:1-31` |
| Testes unitários | `api/src/**/*.test.ts` (4) | Ver [13](13-test-strategy-assessment.md) | Vitest | — | services, integrations, `http/errors` | `npm test` | `api/vitest.config.mts:3-7` |

### 2.1 Persistência e testes de integração

| Componente | Localização | Responsabilidade | Evidência |
|---|---|---|---|
| Schema Prisma | `api/prisma/schema.prisma` | 4 modelos (`User`, `Ticket`, `Reply`, `Attachment`), 5 enums, `url = env("DATABASE_URL")` | `api/prisma/schema.prisma:1-95` |
| Migrations | `api/prisma/migrations/2026100316*` (4) + `migration_lock.toml` | Criação incremental do schema | ver [05 §4](05-business-flows.md#4-persistência) |
| Seed | `api/prisma/seed.ts` | 3 usuários + 3 chamados, com `create` (não idempotente) | `api/prisma/seed.ts:7-75` |
| Testes de integração | `api/test/integration/` | Repositórios contra banco real; `cleanDatabase()` apaga tudo | `api/test/integration/helpers.ts:3-8` |
| Configs Vitest | `api/vitest.config.mts`, `api/vitest.integration.config.mts` | Unitário (`src/**/*.test.ts`) e integração (`test/integration/**`, carrega `.env`, usa `DATABASE_URL_TEST`) | `api/vitest.integration.config.mts:3-15` |

## 3. Componentes do front (`web/src/`)

| Componente | Localização | Responsabilidade | Depende de | Consumidores | Evidência |
|---|---|---|---|---|---|
| Entrada | `web/src/main.tsx` | Router com 6 rotas; `Layout` protege as autenticadas | pages, `Layout`, `styles.css` | `index.html` | `web/src/main.tsx:13-29` |
| Cliente HTTP | `web/src/api/client.ts` | `apiFetch` (fetch + Bearer + JSON + `ApiError`; limpa sessão em 401); URL base fixa com fallback | `import.meta.env` (G5) | `api/auth`, `api/stats`, `api/tickets`, `TicketDetailPage` | `web/src/api/client.ts:1-35` |
| API de auth | `web/src/api/auth.ts` | login/register/logout; sessão em `localStorage` (`token`, `user`) | `client` | pages, `Layout` | `web/src/api/auth.ts:1-35` |
| API de chamados | `web/src/api/tickets.ts` | Tipos do front e chamadas; `uploadAttachment` reimplementa fetch e URL base | `client`, **`api/src/domain/ticket`** (G8), `import.meta.env` (G5) | pages | `web/src/api/tickets.ts:1-87` |
| API de stats | `web/src/api/stats.ts` | `getStats` | `client` | `StatsPage` | `web/src/api/stats.ts:1-11` |
| Layout | `web/src/components/Layout.tsx` | Barra superior; redireciona para login sem usuário | `api/auth` | `main.tsx` | `web/src/components/Layout.tsx:4-33` |
| StatusBadge | `web/src/components/StatusBadge.tsx` | Rótulo de status | `utils/format` | pages | `web/src/components/StatusBadge.tsx:1-5` |
| Páginas | `web/src/pages/*.tsx` (6) | Login, Register, Tickets, NewTicket, TicketDetail (polling de triagem a cada 3 s, upload, download, sugestão), Stats | api/*, components, utils | `main.tsx` | `web/src/pages/TicketDetailPage.tsx:44-48` |
| Formatação | `web/src/utils/format.ts` | Datas, bytes, rótulos; `formatCurrency` morto | — | pages, `StatusBadge` | `web/src/utils/format.ts:1-33` |
| Estilos | `web/src/styles.css` | CSS global | — | `main.tsx` | `web/src/styles.css` |
| Config Vite | `web/vite.config.ts` | Plugin React, `port: 5173`, `strictPort: true` | — | `vite` | `web/vite.config.ts:4-10` |

Não existe `web/src/config/` (exigida implicitamente por G5) nem gerenciador de estado global (a "store" citada no `CLAUDE.md:28` não existe). **CONFIRMADO.**

## 4. Infraestrutura, ferramentas e documentação

| Componente | Localização | Responsabilidade | Evidência |
|---|---|---|---|
| Compose | `docker-compose.yml` | Serviço `db` (postgres:16), porta `5432:5432`, volume nomeado `pgdata`, sem `name:` de projeto, sem healthcheck | `docker-compose.yml:1-14` |
| Exemplo de ambiente | `api/.env.example` | 8 variáveis com valores fixos de máquina única | `api/.env.example:1-8` |
| Manifests/lockfiles | `api/`, `web/`, `blackbox/` | Três projetos npm independentes, lockfile v3 cada | ver [03](03-technology-stack.md) |
| Violações-modelo | `kit-gates/violacoes/*` (19 pastas) | Arquivos `.modelo` + `manifesto` (`regra`, `cita`, `dependencia`) | ver [09](09-quality-and-kit-gates-assessment.md) |
| README | `README.md` | Subida manual em 6 passos/3 terminais | `README.md:14-54` |
| CLAUDE.md | `CLAUDE.md` | Instruções aos agentes (com erros) | ver [12](12-agent-governance-assessment.md) |
| Brief | `ENUNCIADO.md` | Fonte dos requisitos | — |
| Requisitos | `docs/requirements/` | Passo 1 | ver [01 §3](01-repository-assessment.md#3-verificação-das-entradas-do-passo-1) |

## 5. Arquivos sem responsabilidade clara ou com responsabilidade excessiva

| Arquivo | Achado | Classif. | Evidência |
|---|---|---|---|
| `api/src/utils/legacy-sla.ts` | Sem consumidor; duplica a ideia de SLA de `ticket-service.ts:27-32` com outra regra (horas úteis × corridas) | CONFIRMADO | sem importadores ([06](06-dependency-analysis.md)) |
| `api/src/http/routes/tickets.ts` | Concentra rotas, serialização (`toTicketJson`, `toReplyJson`), composição de dependências (instancia serviços com repositórios), upload multer, regra de permissão de sugestão e integração OpenAI | CONFIRMADO | `api/src/http/routes/tickets.ts:13-16,18-43,108-137` |
| `api/src/http/errors.ts` | Mistura tipo de erro de aplicação (`HttpError`, usado por serviços) com adaptadores Express | CONFIRMADO | `api/src/http/errors.ts:3-11,13-35` |
| `api/src/services/notification-service.ts` | Só faz `console.log` e cria ciclo com `ticket-service` | CONFIRMADO | `notification-service.ts:1-5` |
| `api/src/jobs/triage-worker.ts` | Faz acesso a dados, configuração e orquestração no mesmo arquivo, fora das camadas | CONFIRMADO | `triage-worker.ts:4-8,10-30` |
| `api/src/domain/ticket.ts` | Contém também `Role` e `CurrentUser` (domínio de usuário) — nome do arquivo não reflete o conteúdo | CONFIRMADO | `domain/ticket.ts:1,29-32` |
| Composição das dependências | Não existe "composition root": cada router instancia os próprios serviços (`tickets.ts:14-15`, `attachments.ts:11`, `auth.ts:8`), criando dois `TicketService` independentes | CONFIRMADO | idem |

Nenhuma reorganização é proposta nesta etapa.
