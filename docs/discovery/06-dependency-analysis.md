# 06 — Análise de Dependências (Dependency Analysis)

> Commit `349a859`. Grafo extraído por script de leitura (regex sobre `import … from`, `export … from`, `import()` e `import '…'`), com resolução de caminhos relativos. O repositório não tem aliases de caminho (`api/tsconfig.json`, `web/tsconfig.json` sem `paths`; `web/vite.config.ts` sem `resolve.alias`) nem arquivos `index.ts` de reexport — **CONFIRMADO**. Nenhuma ferramenta foi instalada.

## 1. Grafo interno — API

| Origem | Destinos internos | Externos | Observação |
|---|---|---|---|
| `main.ts` | `http/app` | — | — |
| `config/env.ts` | — | zod | Lê `process.env` (exceção da G5) |
| `domain/ticket.ts` | — | — | Sem dependências (folha) |
| `http/app.ts` | 5 routes, `errors` | express, cors | — |
| `http/errors.ts` | — | express | — |
| `http/middlewares/auth.ts` | — | express, jsonwebtoken | `process.env` (G5) |
| `http/routes/health.ts` | **`repositories/prisma`** | express | G4 |
| `http/routes/stats.ts` | **`repositories/prisma`**, `middlewares/auth` | express | G4 |
| `http/routes/auth.ts` | `errors`, `middlewares/auth`, `services/auth-service`, **`repositories/user-repository`** | express | G4 |
| `http/routes/tickets.ts` | `errors`, `middlewares/auth`, `services/ticket-service`, `services/attachment-service`, **4 repositórios** | express, multer, **openai** | G4, G5, G7 |
| `http/routes/attachments.ts` | `errors`, `middlewares/auth`, 2 services, **3 repositórios** | express | G4 |
| `services/ticket-service.ts` | **`http/errors`**, `domain`, repos (só tipos), **`notification-service`** | zod | G6, G9 |
| `services/notification-service.ts` | **`ticket-service`** | — | G9 |
| `services/attachment-service.ts` | **`http/errors`**, `domain`, `attachment-repository` (tipo), `ticket-service` | fs, path, crypto, **express (`import type`)** | G6, G5 |
| `services/auth-service.ts` | `user-repository` (tipo) | bcryptjs, zod | — |
| `repositories/prisma.ts` | `config/env` | @prisma/client | — |
| `repositories/*-repository.ts` | `prisma`, `domain` (ticket) | @prisma/client (tipos em attachment/user) | — |
| `integrations/ai-client.ts` | `domain` | openai | `process.env` (G5) |
| `jobs/triage-worker.ts` | `integrations/ai-client` | **@prisma/client** | G5; fora das camadas |
| `utils/legacy-sla.ts` | — | — | **Ninguém importa** |
| `services/ticket-service.test.ts` | `ticket-service`, **`http/errors`**, `domain`, repos (tipos) | vitest | G6 (teste dentro de `services/`) |
| `services/attachment-service.test.ts` | `attachment-service`, `ticket-service`, **`import('../http/errors')`** (dinâmico) | vitest | G6 (import dinâmico) |
| `services/auth-service.test.ts` | `auth-service`, `user-repository` (tipos) | vitest | — |
| `integrations/ai-client.test.ts` | `ai-client` | vitest | — |

Fora de `api/src`: `prisma/seed.ts` (→ @prisma/client, bcryptjs), `test/integration/*` (→ `src/repositories/*`), `vitest*.mts` (→ vitest/config).

## 2. Grafo interno — front

| Origem | Destinos | Externos | Observação |
|---|---|---|---|
| `main.tsx` | `components/Layout`, 6 pages, `styles.css` | react, react-dom/client, react-router-dom | — |
| `api/client.ts` | — | — | `import.meta.env` (G5) |
| `api/auth.ts`, `api/stats.ts` | `client` | — | — |
| `api/tickets.ts` | `client`, **`../../../api/src/domain/ticket` (tipo)** | — | G8, G5 |
| `components/Layout.tsx` | `api/auth` | react-router-dom | — |
| `components/StatusBadge.tsx` | `utils/format` | — | — |
| `pages/TicketDetailPage.tsx` | `api/auth`, `api/client`, `api/tickets`, `StatusBadge`, `utils/format`, **`../../../api/src/domain/ticket` (tipo)** | react, react-router-dom | G8, G5 |
| Demais pages | `api/*`, `components`, `utils/format` | react, react-router-dom | — |
| `utils/format.ts` | — | — | `formatCurrency` sem uso |

Não há dependências do front para o worker nem da API para o front. Dependência do front para a API: **só** os dois imports de tipo acima (CONFIRMADO).

## 3. Ciclos

| Ciclo | Tipo | Evidência | Classif. |
|---|---|---|---|
| `api/src/services/ticket-service.ts` → `notification-service.ts` → `ticket-service.ts` | Import de valor nos dois sentidos (`notifyAssignee`, `formatTicketRef`) | `ticket-service.ts:6`, `notification-service.ts:1` | CONFIRMADO |

Nenhum ciclo no front (`web/src`). Nenhum ciclo formado só por tipos. Limitação: o script não analisa ciclos com `require` (não usados) — CONFIRMADO que não há `require(` em `api/src`/`web/src`.

## 4. Arquivos, exports e dependências sem uso (insumo para G10)

Entradas consideradas: `api/src/main.ts`, `api/src/jobs/triage-worker.ts`, `api/prisma/seed.ts`, `web/src/main.tsx` (via `web/index.html`), arquivos de teste (`*.test.ts`, `test/integration/**`) e configs (`vite.config.ts`, `vitest*.mts`). A premissa de que **testes contam como uso** vem do kit `G10-c` (o export usado só pelo teste não é a violação; a violação é `truncar`) — ver [Q-06](../requirements/06-open-questions.md#q-06).

### 4.1 Confirmados (sem nenhum uso em lugar algum)

| Item | Tipo | Evidência |
|---|---|---|
| `api/src/utils/legacy-sla.ts` | Arquivo sem uso | Nenhum importador; não é entrada |
| `calculateSlaDeadline` (`api/src/services/ticket-service.ts:29-32`) | Export sem uso | Nenhuma referência fora da declaração |
| `suggestReply` (`api/src/integrations/ai-client.ts:82-94`) | Export sem uso | A rota reimplementa a lógica |
| `formatCurrency` (`web/src/utils/format.ts:5-7`) | Export sem uso | Nenhuma referência |
| `lodash` (`api/package.json:22`) | Dependência sem uso | `git grep lodash -- api` só acha `package.json`/lock |
| `axios` (`web/package.json:15`) | Dependência sem uso | `git grep axios -- web` só acha `package.json`/lock |

### 4.2 Potenciais (dependem da semântica da ferramenta escolhida)

| Item | Situação | Evidência |
|---|---|---|
| `toTicketJson` (`routes/tickets.ts:18`), `PAGE_SIZE` (`ticket-service.ts:8`), `Classification` (`ai-client.ts:4`), `NewAttachment` (`attachment-repository.ts:4`), `PrismaTicketRepository`/`PrismaReplyRepository`/`PrismaAttachmentRepository`/`PrismaUserRepository`, `Role` (`domain/ticket.ts:1`), `ApiError` (`web/src/api/client.ts:3`), `User` (`web/src/api/auth.ts:3`), `Ticket`/`Reply` (`web/src/api/tickets.ts:4,18`) | Exportados mas usados **só no próprio arquivo** | grafo (§1, §2) |
| `TriageStatus` (`domain/ticket.ts:9`) | Usado no front (G8) e dentro do próprio arquivo; ficará sem uso externo quando o G8 for corrigido | `web/src/api/tickets.ts:2` |
| `classifyFake`, `suggestReplyFake`, `TicketFilter`, `TicketUpdate`, `NewUser` | Usados só por testes | Conformes se testes contarem como uso |
| `prisma` (CLI, devDependency) | Nenhum script npm o chama; só `npx prisma` no README | Pode ser acusado como sem uso conforme a ferramenta |
| `@types/*`, `typescript`, `tsx`, `vitest`, `@vitejs/plugin-react` | Uso implícito (tipos ambientes, scripts, configs) | Possível falso positivo |

## 5. Dependências suspeitas

| # | Origem | Destino | Tipo | Evidência | Por que é suspeita | Impacto | Regra | Investigar? |
|---|---|---|---|---|---|---|---|---|
| D-01 | `http/routes/{health,stats}` | `repositories/prisma` | valor | `health.ts:2`, `stats.ts:2` | Rota faz SQL/agregação | Lógica de dados fora da camada; difícil testar | **G4 (proibida)** | Não |
| D-02 | `http/routes/{auth,tickets,attachments}` | `repositories/*` | valor | `auth.ts:5`, `tickets.ts:7-9,11`, `attachments.ts:6-8` | Rota compõe dependências e consulta usuário | Composição espalhada | **G4 (proibida)** | Não |
| D-03 | `services/{ticket,attachment}-service` | `http/errors` | valor | `ticket-service.ts:2`, `attachment-service.ts:5` | Serviço conhece status HTTP | Acoplamento regra ↔ transporte | **G6 (proibida)** | Não |
| D-04 | `services/attachment-service` | `express` | `import type` | `attachment-service.ts:4,21` | Serviço recebe `Request` | Teste precisa simular `req` | **G6 (proibida, inclusive tipo)** | Não |
| D-05 | `services/*.test.ts` | `http/errors` | valor / dinâmico | `ticket-service.test.ts:3`, `attachment-service.test.ts:9` | Teste dentro de `services/` | Também conta para G6 (a regra diz "nada em `api/src/services/`") | **G6** | Sim: confirmar se a ferramenta vê `import()` |
| D-06 | `http/routes/tickets` | `openai` | valor | `tickets.ts:3,119` | SDK fora de `integrations/` | Duplicação de prompt | **G7 (proibida)** | Não |
| D-07 | `web/src/{api/tickets,pages/TicketDetailPage}` | `api/src/domain/ticket` | `import type` | `tickets.ts:2`, `TicketDetailPage.tsx:17` | Front depende do código da API | Builds acoplados; worktree parcial quebra | **G8 (proibida)** | Não |
| D-08 | `services/ticket-service` ↔ `services/notification-service` | — | valor | `ticket-service.ts:6`, `notification-service.ts:1` | Ciclo | Ordem de inicialização frágil | **G9 (proibida)** | Não |
| D-09 | `jobs/triage-worker` | `@prisma/client` | valor | `triage-worker.ts:1-6` | Worker contorna `repositories/` e `config/` | Duas configurações de conexão | Indesejável, **não proibida** por G4 (só `http/`) | Possível regra própria |
| D-10 | `repositories/{attachment,user}-repository` (interfaces) | `@prisma/client` (tipos `Attachment`, `User`) | tipo | `attachment-repository.ts:1`, `user-repository.ts:1` | Interface do repositório vaza tipo do ORM para serviços | Serviços dependem transitivamente do Prisma | Indesejável, não proibida | Sim |
| D-11 | `services/attachment-service` | `fs`, `path`, `crypto` | valor | `attachment-service.ts:1-3` | Serviço faz I/O de arquivo diretamente | Dificulta isolar a pasta de anexos | Indesejável, não proibida | — |
| D-12 | `http/*`, `services/*` | `domain/ticket` | tipo/valor | vários | Direção correta (para dentro) | — | Conforme | — |

Dependências transitivas relevantes: `http/routes/tickets` → `services/ticket-service` → `notification-service` → `ticket-service` (ciclo atravessado por toda rota de chamados). `repositories/prisma` → `config/env` executa `schema.parse(process.env)` no carregamento: qualquer módulo que importe um repositório em tempo de execução exige `DATABASE_URL` definida — os testes unitários só escapam porque importam repositórios apenas como tipo (INFERIDO; elisão de `import` de tipo pelo transpilador).

## 6. Dependências externas por área

| Área | Externos |
|---|---|
| `http/` | express, cors, multer, jsonwebtoken, openai (G7) |
| `services/` | zod, bcryptjs, fs, path, crypto, express (tipo, G6) |
| `repositories/` | @prisma/client |
| `integrations/` | openai |
| `jobs/` | @prisma/client |
| `config/` | zod |
| `web/src` | react, react-dom, react-router-dom |

## 7. Indesejável × proibido

| Categoria | Itens |
|---|---|
| **Proibido pelo brief** (viola G4–G10) | D-01, D-02, D-03, D-04, D-05, D-06, D-07, D-08 + arquivos/exports/dependências do §4.1 |
| **Indesejável, não proibido** | D-09, D-10, D-11, composição de dependências nas rotas, `HttpError` como erro de domínio, duplicação de tipos no front |
| **Candidatos a regra própria** (sem decidir; decisão em DP-05/Passo 10) | D-09 (acesso ao Prisma só em `repositories/`), endereços fixos (porta/URL/pasta) em código, uso de `console.log` como log de produção |
