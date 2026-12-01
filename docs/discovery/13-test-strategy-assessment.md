# 13 — Estratégia de Testes (Test Strategy Assessment)

> Commit `349a859`. Cobre o item 6.20. **Nenhum teste foi executado** (exigiria instalar dependências e, para integração/caixa-preta, subir serviços). Cobertura percentual: **NÃO VERIFICADA** (não há configuração nem relatório de cobertura). Contagens abaixo são de casos `it(...)` lidos no código.

## 1. Inventário

| Suíte | Framework | Local | Arquivos | Casos | Comando | Dependências externas | Evidência |
|---|---|---|---|---|---|---|---|
| Unitária (API) | Vitest 5 | `api/src/**/*.test.ts` | 4 | **33** | `cd api && npm test` | Nenhuma (INFERIDO: repositórios importados só como tipo) | `api/vitest.config.mts:3-7` |
| Integração (API) | Vitest 5 | `api/test/integration/` | 2 (+ `helpers.ts`) | **7** | `cd api && npm run test:integration` | Postgres + banco `balcao_test` migrado à mão; `.env` | `api/vitest.integration.config.mts`, `README.md:76-83` |
| Caixa-preta | Vitest 5 | `blackbox/tests/` | 8 (+ `helpers.ts`) | **51** (4 parametrizados em `triage.test.ts`) | `cd blackbox && npm test` | API + worker no ar; seed aplicada; IA fake | `blackbox/package.json:10`, `blackbox/tests/helpers.ts:1` |
| Front | — | — | 0 | 0 | — | — | — |

Detalhe por arquivo: `ai-client.test.ts` 12 · `ticket-service.test.ts` 14 · `attachment-service.test.ts` 4 · `auth-service.test.ts` 3 · `ticket-repository.test.ts` 4 · `user-repository.test.ts` 3 · `attachments.test.ts` 6 · `auth.test.ts` 8 · `health.test.ts` 1 · `lifecycle.test.ts` 13 · `stats.test.ts` 3 · `suggest.test.ts` 4 · `tickets.test.ts` 11 · `triage.test.ts` 5.

## 2. Técnicas e preparação

| Aspecto | Unitária | Integração | Caixa-preta |
|---|---|---|---|
| Fakes/mocks | Classes fake que implementam as interfaces de repositório; `TicketService` fake via `as unknown as`; objetos `req` simulados (`any`) | — | — |
| Factories | Funções locais (`fakeTicketService`, `expectHttpError`) | Criação via repositórios | `newCustomer`, `createTicket`, `loginSeed`, `unique` (`helpers.ts:38-68`) |
| Seed | Não usa | Não usa (limpa tudo) | **Depende** das 3 contas da seed |
| Preparação | `beforeEach` recria fakes | `beforeAll` chama `cleanDatabase()` | Dados únicos por `Date.now()+random` |
| Limpeza | Em memória | **Apaga todas as tabelas** no início; não limpa no fim | Nenhuma: os dados criados permanecem no banco |
| Ordem | Independente | `fileParallelism: false`; testes do mesmo arquivo dependem da ordem (`ticket-repository.test.ts` cria dados acumulados) | `--no-file-parallelism`; assume ausência de tráfego concorrente |
| Tempo | Rápido | — | `waitForTriage` até 15 s; timeouts de 20–40 s |

## 3. Fluxos cobertos × não cobertos

| Fluxo ([05](05-business-flows.md)) | Unitário | Integração | Caixa-preta | Lacuna |
|---|---|---|---|---|
| F-01 Cadastro | `auth-service.test.ts:24-36` | user-repository | `auth.test.ts:5-32` | — |
| F-02 Login | `auth-service.test.ts:38-46` | — | `auth.test.ts:34-63` | Expiração do JWT não testada |
| F-03 `/me` | — | — | `auth.test.ts:65-80` | Sem unitário (lógica está na rota) |
| F-04 Abrir chamado | `ticket-service.test.ts:92-108` | ticket-repository | `tickets.test.ts:19-74` | — |
| F-05 Listar | `ticket-service.test.ts:110-119` | paginação | `tickets.test.ts:76-115` | — |
| F-06 Detalhar | `ticket-service.test.ts:121-124` | detalhe | `tickets.test.ts:117-155` | — |
| F-07/F-08 Assumir/Resolver | `ticket-service.test.ts:126-156` | update | `lifecycle.test.ts:13-93` | — |
| F-09 Responder/reabrir | `ticket-service.test.ts:158-180` | — | `lifecycle.test.ts:96-148` | — |
| F-10/F-11 Anexos | `attachment-service.test.ts:27-51` (sem gravação em disco) | attachment-repository | `attachments.test.ts` (6) | Escrita em disco e `UPLOAD_DIR` só pela caixa-preta |
| F-12 Sugestão | `ai-client.test.ts:66-71` (função não usada pela rota) | — | `suggest.test.ts` (4) | Lógica real (na rota) só pela caixa-preta |
| F-13 Triagem | `ai-client.test.ts:4-64` (classificação) | — | `triage.test.ts` (5), `stats.test.ts:31-55` | **Laço do worker sem teste isolado** |
| F-14 Stats | — | — | `stats.test.ts` (3) | Lógica na rota sem unitário |
| F-15 Health | — | — | `health.test.ts` (1) | Caso 503 não testado |
| F-16 Seed | — | — | indireto (login das contas) | **Idempotência não testada** |
| Front (todas as telas) | — | — | — | **Sem nenhum teste** (Q-36) |

Componentes críticos sem teste dedicado: `http/middlewares/auth.ts`, `http/errors.ts` (mapeamento de erros), `routes/stats.ts`, `jobs/triage-worker.ts`, `config/env.ts`, `notification-service.ts`, todo o `web/`.

Invariantes sem verificação automatizada: G1–G10 (nenhum gate), idempotência da seed, isolamento entre cópias, CORS por origem, formato do `Content-Disposition` além de conter o nome (`attachments.test.ts:38`).

## 4. Acoplamento e fragilidades

| Achado | Evidência | Classif. |
|---|---|---|
| Testes de serviço acoplados a `HttpError` (classe da camada HTTP) — também são violações G6 | `ticket-service.test.ts:3,72-77`, `attachment-service.test.ts:9-10` | CONFIRMADO |
| `AttachmentService` testado com objeto `req` simulado (acoplamento ao Express) | `attachment-service.test.ts:28-50` | CONFIRMADO |
| `FakeUserRepository.create` retorna `Promise<any>` | `auth-service.test.ts:16` | CONFIRMADO |
| Caixa-preta assume que o chamado recém-criado é o primeiro da lista global do atendente | `blackbox/tests/tickets.test.ts:98` | CONFIRMADO; frágil sob concorrência (INFERIDO) |
| Caixa-preta compara deltas exatos de estatísticas | `blackbox/tests/stats.test.ts:47-51` | CONFIRMADO; frágil se outra execução/worker atuar no mesmo banco (INFERIDO) |
| Caixa-preta não limpa os dados que cria; execuções repetidas acumulam chamados (inofensivo para as asserções atuais, exceto as acima) | `helpers.ts` | INFERIDO |
| Integração apaga tudo do banco apontado por `DATABASE_URL_TEST`; se a variável apontar para o banco principal, apaga dados reais de desenvolvimento | `test/integration/helpers.ts:3-8`, `vitest.integration.config.mts:12` | CONFIRMADO (risco) |
| Integração engole a ausência do `.env` | `vitest.integration.config.mts:3-5` | CONFIRMADO |
| A suíte caixa-preta também tem `URL` fixa por padrão e lê `process.env.API_URL` em 3 lugares | `helpers.ts:1`, `attachments.test.ts:33,57` | CONFIRMADO (fora das regras G5, que valem para `api/src` e `web/src`) |

## 5. Interferência entre cópias

- Unitária: nenhuma (em memória).
- Integração: banco `balcao_test` comum a todas as cópias que usam o `.env.example` (I-11 em [08](08-isolation-assessment.md)).
- Caixa-preta: parametrizada por `API_URL`, mas suas asserções dependem de exclusividade do banco (§4). O fluxo do avaliador roda a suíte contra A e depois contra B (`ENUNCIADO.md:216-219`), sequencialmente.

## 6. Insumos para regressão e validação adversarial

1. A **caixa-preta do repositório base** é o contrato (RN-01) e o principal detector de regressão para as refatorações de G4/G6/G7 (risco R-08). Precisa da API **e** do worker.
2. Os unitários cobrem bem as regras de `TicketService`, `AuthService`, `AttachmentService` (validações) e a classificação fake; servem de rede de segurança para mover `HttpError` e `Request` para fora dos serviços, desde que os testes sejam adaptados sem perder asserções.
3. Lacunas que nenhum teste cobre hoje e que a refatoração pode quebrar: tela de detalhe do front (texto "Em triagem" → "Financeiro / prioridade Urgente", `ENUNCIADO.md:210`), CORS por cópia, gravação na pasta de anexos da cópia, seed reexecutável.
4. PR-06 (unitários e caixa-preta passam hoje) continua aberta: estabelecer na baseline do Passo 4.
