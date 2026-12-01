# 05 — Fluxos de Negócio, Contratos, Persistência e Processos Assíncronos

> Commit `349a859`. Este documento cobre os itens 6.5 (fluxos), 6.6 (contratos), 6.8 (persistência), 6.9 (assíncrono) e 6.10 (front) do plano. Comportamentos descritos são os do código; **não** foram observados em execução (ver [01 §6](01-repository-assessment.md#6-limitações-da-investigação)). Onde a suíte caixa-preta afirma o comportamento, ela é citada como evidência adicional.

## 1. Fluxos de negócio

### 1.1 Resumo

| ID | Fluxo | Gatilho | Processamento | Persistência | Assíncrono | Evidência principal |
|---|---|---|---|---|---|---|
| F-01 | Cadastro de cliente | `POST /api/auth/register` | rota valida (zod) → `AuthService.register` → bcrypt | `User` (role `customer`) | — | `routes/auth.ts:10-25`, `auth-service.ts:26-32` |
| F-02 | Login | `POST /api/auth/login` | rota valida → `AuthService.login` → `signToken` (na rota) | leitura `User` | — | `routes/auth.ts:27-42` |
| F-03 | Usuário atual | `GET /api/auth/me` | `requireAuth` → **rota chama `userRepository` direto** | leitura `User` | — | `routes/auth.ts:44-52` |
| F-04 | Abrir chamado | `POST /api/tickets` | `TicketService.create` (só `customer`; título 3–120, descrição 10–5000) | `Ticket` (`open`, `pending`) | dispara F-13 implicitamente | `ticket-service.ts:40-49` |
| F-05 | Listar chamados | `GET /api/tickets?status&page` | `TicketService.list` (cliente vê só os seus; 20 por página; status validado) | leitura + `count` | — | `ticket-service.ts:51-63` |
| F-06 | Detalhar chamado | `GET /api/tickets/:id` | `getById` (404 para cliente alheio) → `findByIdWithDetails` (respostas com autor, anexos) | leitura | — | `ticket-service.ts:65-76`, `routes/tickets.ts:63-73` |
| F-07 | Assumir | `POST /api/tickets/:id/assign` | staff; 409 se resolvido; `in_progress` + `assigneeId`; `notifyAssignee` (log) | update `Ticket` | — | `ticket-service.ts:78-89` |
| F-08 | Resolver | `POST /api/tickets/:id/resolve` | staff; só responsável ou admin (403 antes do 409); só `in_progress` | update `Ticket` | — | `ticket-service.ts:91-103` |
| F-09 | Responder | `POST /api/tickets/:id/replies` | acesso via `getById`; corpo 1–5000; **cliente reabre chamado resolvido** mantendo responsável | `Reply` + update `Ticket` (sem transação) | — | `ticket-service.ts:105-116` |
| F-10 | Anexar | `POST /api/tickets/:id/attachments` (multipart `file`) | multer (memória) → `AttachmentService.upload(req)`: acesso, presença (422), ≤ 5 MB (413), MIME (415) | arquivo em `UPLOAD_DIR` + `Attachment` | — | `routes/tickets.ts:99-106`, `attachment-service.ts:21-48` |
| F-11 | Baixar anexo | `GET /api/attachments/:id/download` | `getForDownload` (404 se sem acesso) → `res.sendFile` | leitura + disco | — | `routes/attachments.ts:13-26`, `attachment-service.ts:50-61` |
| F-12 | Sugerir resposta | `POST /api/tickets/:id/suggest-reply` | **regra de papel na rota**; `getById`; `userRepository` na rota; fake ou **OpenAI na rota** | leitura | — | `routes/tickets.ts:108-137` |
| F-13 | Triagem | Worker em laço | `pending` (10 por vez, mais antigos) → `classifyTicket` → `done` + categoria/prioridade, ou `failed` | update `Ticket` | **sim** | `triage-worker.ts:10-42` |
| F-14 | Estatísticas | `GET /api/stats` | admin; 3 `groupBy` **na rota** | leitura | — | `routes/stats.ts:7-34` |
| F-15 | Health | `GET /api/health` | `SELECT 1` **na rota** | leitura | — | `routes/health.ts:6-14` |
| F-16 | Seed | `npm run seed` | cria 3 usuários e 3 chamados com `create` | `User`, `Ticket`, `Reply` | — | `prisma/seed.ts:6-78` |

Total: **16 fluxos** (14 disparados por HTTP ou pelo worker, 1 operacional — seed — e o health).

### 1.2 F-04 + F-13 — Abrir chamado e triagem (fluxo do avaliador, `ENUNCIADO.md:210`)

```mermaid
sequenceDiagram
    participant B as Navegador (NewTicketPage / TicketDetailPage)
    participant R as routes/tickets.ts
    participant S as TicketService
    participant TR as PrismaTicketRepository
    participant DB as PostgreSQL
    participant W as triage-worker.ts
    participant AI as ai-client.classifyTicket

    B->>R: POST /api/tickets {title, description} + Bearer
    R->>R: requireAuth (JWT)
    R->>S: create(req.user, req.body)
    S->>S: papel = customer? zod (3-120 / 10-5000)
    S->>TR: create({title, description, customerId})
    TR->>DB: INSERT Ticket (status open, triageStatus pending)
    DB-->>R: Ticket
    R-->>B: 201 toTicketJson(ticket)
    loop a cada 3 s enquanto pending
        B->>R: GET /api/tickets/:id
        R-->>B: triageStatus = pending -> "Em triagem"
    end
    loop a cada TRIAGE_INTERVAL_MS (2000)
        W->>DB: findMany(triageStatus=pending, createdAt asc, take 10)
        W->>AI: classifyTicket({title, description,...})
        alt AI_MODE != openai (padrão)
            AI-->>W: classifyFake (palavras-chave)
        else título contém [falha-ia]
            AI-->>W: throw Error
        end
        W->>DB: UPDATE category, priority, triageStatus=done (ou failed)
    end
    B->>R: GET /api/tickets/:id
    R-->>B: triageStatus done -> "Financeiro / prioridade Urgente"
```

Regra de classificação fake (`ai-client.ts:27-44`): categoria por ordem `billing` → `account` → `technical` → `other`; prioridade `urgent` → `high` → `low` → `medium`; texto normalizado sem acentos. "Fatura em dobro, urgente" contém `fatura` e `urgente` → `billing/urgent`, rotulado no front como "Financeiro / prioridade Urgente" (`web/src/pages/TicketDetailPage.tsx:19-23`, `web/src/utils/format.ts:21-33`). **INFERIDO** do código; o tempo de até 15 s depende do intervalo de 2 s do worker + polling de 3 s do front.

### 1.3 F-10 — Anexar

```mermaid
sequenceDiagram
    participant B as Navegador (uploadAttachment)
    participant M as multer.memoryStorage
    participant R as routes/tickets.ts
    participant AS as AttachmentService
    participant TS as TicketService
    participant FS as UPLOAD_DIR (/tmp/balcao/uploads)
    participant DB as PostgreSQL
    B->>R: POST /api/tickets/:id/attachments (FormData file) + Bearer
    R->>M: upload.single('file')
    M-->>R: req.file (buffer)
    R->>AS: upload(req, id)  (objeto Request do Express)
    AS->>TS: getById(user, id) (404 se sem acesso)
    AS->>AS: file? (422) size<=5MB? (413) MIME permitido? (415)
    AS->>FS: mkdirSync + writeFileSync(uuid + ext)
    AS->>DB: Attachment.create
    AS-->>R: registro Prisma completo
    R-->>B: 201 (inclui storedName e uploaderId)
```

Observações: a verificação de acesso acontece **antes** da validação do arquivo (cliente alheio recebe 404 mesmo sem arquivo — coberto por `attachment-service.test.ts:48-51`). A gravação em disco ocorre antes do `INSERT`; se o banco falhar, o arquivo fica órfão (INFERIDO, sem tratamento). Erros do multer viram 422 (`http/errors.ts:27-29`).

### 1.4 F-02 — Login e sessão no front

```mermaid
sequenceDiagram
    participant P as LoginPage
    participant C as api/client.apiFetch
    participant R as routes/auth.ts
    participant S as AuthService
    participant U as userRepository
    P->>C: login(email, password)
    C->>R: POST http://localhost:4000/api/auth/login
    R->>R: loginSchema.safeParse (422)
    R->>S: login
    S->>U: findByEmail
    S->>S: bcrypt.compare (401 invalid_credentials)
    S-->>R: serializeUser
    R->>R: signToken({sub, role}, JWT_SECRET, 8h)
    R-->>C: {token, user}
    C-->>P: localStorage token + user
```

O navegador só aceita a resposta se a origem for exatamente `http://localhost:5173` (`http/app.ts:12`); qualquer outra porta ou `127.0.0.1` falha por CORS (`README.md:98`, `CLAUDE.md:114`).

### 1.5 F-12 — Sugerir resposta (duplicação com `integrations/`)

```mermaid
sequenceDiagram
    participant R as routes/tickets.ts
    participant S as TicketService
    participant U as userRepository
    participant O as SDK openai
    R->>R: role === customer? 403 (regra na rota)
    R->>S: getById (404)
    R->>U: findById(ticket.customerId)  (G4)
    alt process.env.AI_MODE === 'openai' (G5)
        R->>O: new OpenAI(...).chat.completions.create (G7)
    else padrão
        R->>R: texto fixo "Olá, <nome>! Recebemos ..."
    end
```

`ai-client.ts:46-48,82-94` já implementa `suggestReplyFake` e `suggestReply` com **outro prompt** (`ai-client.ts:87` × `routes/tickets.ts:125`). A versão de `integrations/` não é chamada por ninguém. Decisão de unificação: [DP-10](../requirements/06-open-questions.md#dp-10).

### 1.6 Problemas transversais nos fluxos

| Problema | Onde | Classif. |
|---|---|---|
| Regras de permissão espalhadas: maioria em `TicketService`, mas "cliente não pede sugestão" na rota (`routes/tickets.ts:111-113`) e `requireRole('admin')` em stats | `routes/tickets.ts:111`, `routes/stats.ts:7` | CONFIRMADO |
| Validação em dois lugares: auth valida na rota (`routes/auth.ts:13-16,30-33`); tickets valida no serviço | idem, `ticket-service.ts:44-47` | CONFIRMADO |
| Serviços lançam `HttpError` (status HTTP dentro da regra de negócio), enquanto `AuthService` lança erros de domínio traduzidos na rota — dois padrões | `ticket-service.ts:42`, `auth-service.ts:5-6` | CONFIRMADO |
| Serialização na rota (`toTicketJson`), mas anexos saem crus do Prisma (`storedName`, `uploaderId` expostos) | `routes/tickets.ts:70,104` | CONFIRMADO — **não corrigir** (RN-04: comportamento preservado) |
| F-09 grava resposta e depois reabre o chamado sem transação | `ticket-service.ts:111-114` | CONFIRMADO |
| Worker grava `failed` em `catch`; se esse `update` falhar, o laço externo só registra em log | `triage-worker.ts:25-28,32-37` | CONFIRMADO |
| Erros inesperados: `console.log` + 500 genérico | `http/errors.ts:33-34` | CONFIRMADO |
| Regras duplicadas no front: `canResolve`, `isStaff`, links por papel, `maxLength={120}`, rótulo "mínimo 8 caracteres" | `TicketDetailPage.tsx:109-110`, `Layout.tsx:21-22`, `NewTicketPage.tsx:32`, `RegisterPage.tsx:37` | CONFIRMADO |

## 2. Contratos e interfaces

### 2.1 Endpoints HTTP (contrato protegido por RN-01)

| ID | Método e rota | Auth | Entrada | Sucesso | Erros (status / `error`) | Produtor | Consumidores | Evidência |
|---|---|---|---|---|---|---|---|---|
| C-01 | `GET /api/health` | — | — | 200 `{status:'ok', db:'ok'}` | 503 `db_unavailable` | `routes/health.ts` | blackbox, (futuro: scripts de subida) | `health.ts:6-14`, `blackbox/tests/health.test.ts` |
| C-02 | `POST /api/auth/register` | — | `{name, email, password>=8}` | 201 `{id,name,email,role}` | 422 `validation_error`, 409 `email_taken` | `routes/auth.ts` | RegisterPage, blackbox | `auth.ts:10-25` |
| C-03 | `POST /api/auth/login` | — | `{email, password}` | 200 `{token, user}` | 422, 401 `invalid_credentials` | `routes/auth.ts` | LoginPage, blackbox | `auth.ts:27-42` |
| C-04 | `GET /api/auth/me` | Bearer | — | 200 `{id,name,email,role}` | 401 `unauthorized` | `routes/auth.ts` | blackbox (front não usa) | `auth.ts:44-52` |
| C-05 | `GET /api/tickets` | Bearer | `?status=open\|in_progress\|resolved&page=n` | 200 `{items, page, pageSize:20, total}` | 401, 422 | `routes/tickets.ts` | TicketsPage, blackbox | `tickets.ts:47-53` |
| C-06 | `POST /api/tickets` | Bearer (customer) | `{title 3-120, description 10-5000}` | 201 ticket | 403 `forbidden`, 422 | idem | NewTicketPage, blackbox | `tickets.ts:55-61` |
| C-07 | `GET /api/tickets/:id` | Bearer | — | 200 ticket + `replies[]` (com `author{id,name,role}`) + `attachments[]` (registro Prisma) | 404 `not_found` | idem | TicketDetailPage, blackbox | `tickets.ts:63-73` |
| C-08 | `POST /api/tickets/:id/assign` | Bearer (staff) | — | 200 ticket | 403, 404, 409 `invalid_transition` | idem | TicketDetailPage, blackbox | `tickets.ts:75-81` |
| C-09 | `POST /api/tickets/:id/resolve` | Bearer (staff) | — | 200 ticket | 403, 404, 409 | idem | idem | `tickets.ts:83-89` |
| C-10 | `POST /api/tickets/:id/replies` | Bearer | `{body 1-5000}` | 201 reply | 404, 422 | idem | idem | `tickets.ts:91-97` |
| C-11 | `POST /api/tickets/:id/attachments` | Bearer | multipart `file` | 201 registro Prisma | 404, 413 `file_too_large`, 415 `unsupported_type`, 422 | idem | TicketDetailPage, blackbox | `tickets.ts:99-106` |
| C-12 | `POST /api/tickets/:id/suggest-reply` | Bearer (staff) | — | 200 `{suggestion}` | 403, 404 | idem | TicketDetailPage, blackbox | `tickets.ts:108-137` |
| C-13 | `GET /api/attachments/:id/download` | Bearer | — | 200 binário + `Content-Type` + `Content-Disposition` | 401, 404 | `routes/attachments.ts` | TicketDetailPage, blackbox | `attachments.ts:13-26` |
| C-14 | `GET /api/stats` | Bearer (admin) | — | 200 `{byStatus, byCategory, byPriority}` (com `untriaged`) | 401, 403 | `routes/stats.ts` | StatsPage, blackbox | `stats.ts:7-34` |

Formato de erro comum (C-15): `{error, message}` (`http/errors.ts:19-35`, `middlewares/auth.ts:13,20,28`); 404 de rota inexistente `not_found`; JSON inválido 400 `bad_request`; multer 422; demais 500 `internal_error`.

### 2.2 Demais contratos

| ID | Contrato | Produtor → consumidor | Estrutura | Explícito? | Inconsistências | Evidência |
|---|---|---|---|---|---|---|
| C-16 | JWT | `signToken` → `requireAuth` | `{sub, role}`, HS256, 8 h, segredo `JWT_SECRET \|\| 'dev-secret'` | Implícito (payload `any`) | Segredo lido fora de `config/` (G5) | `middlewares/auth.ts:4-21` |
| C-17 | `req.user` | `requireAuth` → rotas/serviços | `{id, role}` anexado via `(req as any).user` | **Implícito** (sem augmentation de tipo; rotas usam `req: any` via `asyncHandler`) | `AttachmentService.upload` lê `req.user` do objeto Express | `middlewares/auth.ts:17`, `http/errors.ts:13`, `attachment-service.ts:22` |
| C-18 | Interfaces de repositório | repositories → services | `TicketRepository`, `ReplyRepository`, `AttachmentRepository`, `UserRepository` | Explícito | `findByIdWithDetails` e `ReplyRepository.create` retornam `any`; `Attachment`/`User` vêm do `@prisma/client` | `ticket-repository.ts:11-17`, `reply-repository.ts:3-5` |
| C-19 | Schema do banco | Prisma migrations → API, worker, seed | 4 tabelas, 5 enums | Explícito | Enums duplicados como tipos em `domain/ticket.ts` | `schema.prisma`, `domain/ticket.ts:1-13` |
| C-20 | "Fila" de triagem | API (insert `pending`) → worker | Coluna `triageStatus` | **Implícito** (convenção de estado) | Sem claim/lock; ver §4.3 | `triage-worker.ts:11-15` |
| C-21 | Cliente de IA | `integrations/ai-client` → worker | `classifyTicket(TicketInput): Promise<Classification>` | Explícito | Rota não usa o cliente para sugestão | `ai-client.ts:75-80` |
| C-22 | Variáveis de ambiente | `.env` → API/worker/seed/testes | 8 chaves em `.env.example`; `VITE_API_URL` no front | **Parcial**: só `DATABASE_URL`/`NODE_ENV` validadas; `NODE_ENV` não está no `.env.example`; `VITE_API_URL` não documentada | ver [07 §3](07-operational-assessment.md#3-configuração-e-variáveis-de-ambiente) | `config/env.ts:3-6` |
| C-23 | Tipos front × API | API → web | `Ticket`, `Reply`, `Attachment` redeclarados no front; `TicketStatus` etc. importados da API | Misto | G8; `Attachment` do front omite `storedName/uploaderId` que a API envia | `web/src/api/tickets.ts:2-34` |
| C-24 | Sessão no navegador | `api/auth.ts` → páginas | `localStorage.token`, `localStorage.user` (JSON) | Implícito | Escopo por origem (host:porta) | `web/src/api/auth.ts:10-35` |
| C-25 | Saída dos gates | comando de gates → `kit-gates/verificar.sh` | Linha `G<n> <arquivo>` (+ dependência) | Explícito no kit | Comando ainda não existe | `kit-gates/README.md:20-28` |

Total: **25 contratos** (14 endpoints + formato de erro + 10 contratos internos/implícitos).

Consumidores que dependem de detalhes internos: o front importa tipos de `api/src/domain/ticket.ts` (C-23); a resposta de anexos expõe o registro do banco (C-07/C-11); `AttachmentService` depende do formato do `Request` do Express (C-17).

## 3. Arquitetura do front (item 6.10)

| Aspecto | Achado | Evidência |
|---|---|---|
| Entrada e rotas | `BrowserRouter` com `/login`, `/register`, `/tickets`, `/tickets/new`, `/tickets/:id`, `/stats`, `*` → `/tickets` | `web/src/main.tsx:16-26` |
| Estado | Local (`useState`) + `localStorage`; sem store global | `web/src/api/auth.ts:10-13` |
| Autenticação | Token Bearer de `localStorage`; 401 limpa a sessão (só em `apiFetch`) | `web/src/api/client.ts:28-31` |
| Endpoints | `API_URL = import.meta.env.VITE_API_URL \|\| 'http://localhost:4000'` repetido em 3 arquivos | `client.ts:1`, `tickets.ts:79`, `TicketDetailPage.tsx:89` |
| Tratamento de erro | `ApiError` em `apiFetch`; `uploadAttachment` lança `Error` genérico e não limpa sessão em 401; download só mostra mensagem fixa | `tickets.ts:84-85`, `TicketDetailPage.tsx:93-96` |
| Build | `vite build`; sem `typecheck` antes do build | `web/package.json:11` |
| Dev | `port: 5173`, `strictPort: true`, sem proxy | `web/vite.config.ts:6-9` |
| Acoplamento indevido | Imports de tipo de `api/src/domain/ticket.ts` | `tickets.ts:2`, `TicketDetailPage.tsx:17` |
| Regras duplicadas | Ver §1.6 | — |
| Hooks React | `StatsPage` usa `user` dentro de `useEffect(..., [])` — aviso típico de `react-hooks/exhaustive-deps` (INFERIDO; não há linter) | `StatsPage.tsx:29-34` |

## 4. Persistência

### 4.1 Tecnologia, conexão e ciclo de vida

| Item | Achado | Classif. | Evidência |
|---|---|---|---|
| Banco | PostgreSQL 16 via Compose; usuário/senha/banco `balcao` (credenciais **públicas de desenvolvimento**, não segredos reais) | CONFIRMADO | `docker-compose.yml:4-7` |
| Conexão API | Singleton `PrismaClient` com `env.DATABASE_URL` | CONFIRMADO | `repositories/prisma.ts:4-7` |
| Conexão worker | **Segundo** `PrismaClient`, com `process.env.DATABASE_URL` sem validação | CONFIRMADO | `triage-worker.ts:4-6` |
| Conexão seed | Terceiro `PrismaClient` (sem URL explícita: usa o `env("DATABASE_URL")` do schema) | CONFIRMADO | `seed.ts:4`, `schema.prisma:7` |
| Encerramento | Seed: `$disconnect` no `finally`; testes de integração: `$disconnect` no `afterAll`; **API e worker não tratam SIGINT/SIGTERM nem desconectam** | CONFIRMADO | `seed.ts:85`, `main.ts:1-7`, `triage-worker.ts:32-42` |
| Inicialização do banco | Manual: `npx prisma migrate deploy` (README) — sem script npm | CONFIRMADO | `README.md:33`, `api/package.json:8-15` |
| Migrations | 4: `init` (User), `tickets`, `replies`, `attachments`; `migration_lock.toml` = postgresql | CONFIRMADO | `api/prisma/migrations/*` |
| Restrições | PKs; `User.email` único; FKs com `ON DELETE RESTRICT` (exceto `assigneeId` `SET NULL`) | CONFIRMADO | `migrations/20261003161357_init/migration.sql:16-17`, `…_tickets/migration.sql:31-34` |
| Índices | Só PKs e `User_email_key`. **Sem índice** em `Ticket.triageStatus`, `customerId`, `createdAt` (consultados pelo worker e pela listagem) | CONFIRMADO | migrations |
| Transações | Nenhuma (`$transaction` não aparece) | CONFIRMADO | `git grep '\$transaction'` vazio |
| Concorrência | Atualizações sem controle otimista; worker sem claim | CONFIRMADO | `ticket-repository.ts:57-59`, `triage-worker.ts:11-29` |
| Consultas diretas fora de repositórios | `routes/health.ts` (`$queryRaw`), `routes/stats.ts` (`groupBy`), worker (`findMany`/`update`) | CONFIRMADO | — |
| Arquivos | Anexos em disco em `UPLOAD_DIR` (padrão `/tmp/balcao/uploads`), nome `uuid + extensão` | CONFIRMADO | `attachment-service.ts:10,36-38` |
| Banco de testes | `balcao_test`, criado à mão (`README.md:79-81`); `cleanDatabase` apaga **todas** as tabelas | CONFIRMADO | `test/integration/helpers.ts:3-8` |

### 4.2 Contas da seed

| Papel | E-mail | Senha | Finalidade |
|---|---|---|---|
| admin | `admin@balcao.dev` | `Admin@123` | Estatísticas, resolver qualquer chamado |
| agent (atendente) | `agente@balcao.dev` | `Agente@123` | Assumir/resolver/sugerir |
| customer (cliente) | `cliente@balcao.dev` | `Cliente@123` | Abrir chamados; dono dos 3 chamados de exemplo |

Credenciais públicas de desenvolvimento, documentadas no brief (`ENUNCIADO.md:55-59`) e usadas pela caixa-preta (`blackbox/tests/helpers.ts:3-7`). A seed também cria 3 chamados (um `pending`, um `in_progress` com resposta, um `resolved` com duas respostas) (`seed.ts:34-75`).

**Idempotência:** a seed usa `prisma.user.create` com e-mails fixos sobre um índice único; a 2ª execução no mesmo banco lança erro de unicidade e termina com `exit(1)` (`seed.ts:7-32,80-84`). Os chamados também seriam duplicados se os usuários não falhassem antes. **INFERIDO** do código, **CONFIRMADO** pela documentação (`README.md:96`, `CLAUDE.md:62-63`). Requisito afetado: RO-06.

### 4.3 Interferência entre cópias na persistência

Se duas cópias usam o `.env.example` sem mudança, compartilham **o mesmo Postgres, o mesmo banco `balcao`, o mesmo `balcao_test`, as mesmas credenciais, os mesmos dados da seed e a mesma pasta de anexos**. A segunda seed falha (usuários já existem), chamados de uma cópia aparecem na outra e o worker de qualquer cópia tria chamados de ambas. Matriz completa em [08](08-isolation-assessment.md).

## 5. Processos assíncronos

| Item | Worker de triagem (único processo assíncrono) | Evidência |
|---|---|---|
| Responsabilidade | Classificar chamados `pending` | `triage-worker.ts:10-30` |
| Ponto de entrada | `npm run worker` → `src/jobs/triage-worker.ts` (executa `loop()` no import) | `api/package.json:11`, `triage-worker.ts:41-42` |
| Origem das tarefas | Linhas `Ticket` com `triageStatus='pending'`, as 10 mais antigas | `triage-worker.ts:11-15` |
| Comunicação | Polling no banco a cada `TRIAGE_INTERVAL_MS` (padrão 2000) via `setTimeout` recursivo | `triage-worker.ts:8,32-39` |
| Recursos | `PrismaClient` próprio; OpenAI se `AI_MODE=openai` | `triage-worker.ts:4-6`, `ai-client.ts:75-80` |
| Efeitos colaterais | `UPDATE` de categoria/prioridade/status; logs no stdout | `triage-worker.ts:20-27` |
| Erros | Por chamado: marca `failed` (sem retry); por ciclo: log e segue | `triage-worker.ts:25-28,35-37` |
| Retry | Nenhum: `failed` é final | CONFIRMADO |
| Idempotência | Reprocessar um chamado `pending` produz o mesmo resultado no modo fake (determinístico); não há claim — dois workers no mesmo banco podem processar o mesmo chamado (fora de escopo pelo brief, `ENUNCIADO.md:159`) | INFERIDO |
| Concorrência | Sequencial dentro do worker (`for … await`) | CONFIRMADO |
| Encerramento | Sem handler de sinal; não desconecta o Prisma; morre com o processo | CONFIRMADO |
| Dependências de infra | Postgres; `.env` (via `--env-file`) | CONFIRMADO |
| Fronteiras | Importa `@prisma/client` diretamente, ignorando `repositories/` e `config/` (G5 em `triage-worker.ts:5,8`) | CONFIRMADO |
| Conflito entre cópias | Um worker apontado para um banco compartilhado consome chamados de **todas** as cópias que usam aquele banco | INFERIDO |

Não há outros jobs, filas, agendadores ou eventos. `notifyAssignee` é síncrono e só registra log (`notification-service.ts:3-5`).
