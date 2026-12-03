# 03 — Inventário funcional, fluxos e matriz de cobertura

> Passo 17 · 2026-12-03 · fonte: [discovery/05](../discovery/05-business-flows.md) (F-01..F-16, C-01..C-25), confirmada contra o código de `c77b700` e **executada** na revisão original e na candidata ([04](04-resultados-funcionais.md)). Nada aqui é funcionalidade nova: o Balcão tem 16 fluxos e 14 endpoints, os mesmos de `e515681`.

## 1. Inventário funcional atualizado

| Funcionalidade | Componente (candidata) | Regra de negócio | Entrada | Saída | Teste existente antes do P17 | Teste do P17 |
|---|---|---|---|---|---|---|
| F-01 Cadastro | `routes/auth.ts` → `AuthService.register` | papel sempre `customer`; senha ≥ 8; e-mail único | `{name,email,password}` | 201 sem hash; 409; 422 | caixa-preta `auth` | REG-AUTH-004, REG-FRONT-002 |
| F-02 Login | `routes/auth.ts` → `AuthService.login` + `signToken` | bcrypt; JWT `{sub,role}` 8 h, segredo da cópia | `{email,password}` | `{token,user}`; 401; 422 | caixa-preta, unit `auth-service` | REG-AUTH-001/002/003, REG-FRONT-001, REG-E2E-* |
| F-03 Usuário atual | `routes/auth.ts` → `AuthService.me` | só com token válido | Bearer | `{id,name,email,role}` | caixa-preta | REG-AUTH-001/003 |
| F-04 Abrir chamado | `TicketService.create` | só cliente; título 3–120; descrição 10–5000; nasce `open`/`pending` | `{title,description}` | 201 | caixa-preta, unit | REG-FUNC-001/002, REG-E2E-001 |
| F-05 Listar | `TicketService.list` | cliente vê só os seus; mais recentes primeiro; 20 por página; `status` validado | `?status&page` | `{items,page,pageSize,total}` | caixa-preta | REG-FUNC-003, REG-E2E-001/002 |
| F-06 Detalhar | `TicketService.getById` + `findByIdWithDetails` | 404 para alheio; respostas com autor resumido; anexos crus (RN-04) | id | ticket + `replies` + `attachments` | caixa-preta | REG-AUTH-006, REG-FUNC-005/006, REG-DATA-002 |
| F-07 Assumir | `TicketService.assign` | só staff; resolvido → 409; em andamento pode trocar de responsável | id | 200 `in_progress` | caixa-preta | REG-FUNC-004, REG-E2E-002 |
| F-08 Resolver | `TicketService.resolve` | só responsável ou admin; 403 antes de 409; só `in_progress` | id | 200 `resolved` | caixa-preta | REG-FUNC-004, REG-E2E-002 |
| F-09 Responder | `TicketService.reply` | corpo 1–5000; resposta do cliente reabre resolvido mantendo o responsável | `{body}` | 201 | caixa-preta | REG-FUNC-005, REG-E2E-001/002 |
| F-10 Anexar | rota (multer) → `AttachmentService.upload` | acesso → presença (422) → ≤ 5 MB (413) → MIME png/jpeg/pdf/txt (415); arquivo na pasta da cópia | multipart `file` | 201 registro completo | caixa-preta, unit | REG-FUNC-006/009, REG-AUTH-006, REG-E2E-001 |
| F-11 Baixar | `AttachmentService.getForDownload` | 404 sem acesso; nome original no `Content-Disposition` | id | binário | caixa-preta | REG-FUNC-006/009, REG-E2E-001 |
| F-12 Sugerir resposta | `ReplySuggestionService` → `ai-client` | só staff (403 antes de 404); texto fake fixo | id | `{suggestion}` | caixa-preta, unit (P9) | REG-FUNC-007, REG-E2E-002 |
| F-13 Triagem | `jobs/triage-worker.ts` → `triage-repository` | 10 mais antigos `pending`; fake por palavras-chave; `[falha-ia]` → `failed` final, sem retry | linha `pending` | `done` + categoria/prioridade ou `failed` | caixa-preta `triage` (1 caso: `failed`) | REG-WORKER-001 (tabela de 5), REG-WORKER-002, REG-DATA-001, REG-E2E-001, REG-ISO-003 |
| F-14 Estatísticas | `StatsService` | só admin; chaves fixas, zeros e `untriaged` | — | `{byStatus,byCategory,byPriority}` | caixa-preta, unit (P9) | REG-FUNC-008, REG-E2E-003 |
| F-15 Health | `HealthService` | `SELECT 1` | — | `{status,db}` | caixa-preta | REG-API-001, readiness do `up` |
| F-16 Seed | `prisma/seed.ts` | 3 contas, 3 chamados (pendente, em andamento c/ 1 resposta, resolvido c/ 2); idempotente (RO-06) | — | registros | — | REG-DATA-001, REG-OPS (reexecução) |
| Transversal: erros | `http/errors.ts` | `{error,message}`; 404 `not_found`; JSON inválido 400 | — | — | caixa-preta, unit `errors` | REG-API-002 + 37 asserções de status/código |
| Transversal: CORS | `http/app.ts` | só a origem do front da cópia | `Origin` | `Access-Control-Allow-Origin` | `test:isolation` | REG-API-003, REG-FRONT (navegador real) |

Funcionalidades **não existentes** (não inventadas): remoção de chamados ou usuários, edição de chamado, gestão de usuários por admin, logout no servidor (o "Sair" só limpa o `localStorage`), refresh de token, retry de triagem, notificação real (só log).

## 2. Fluxos End-to-End essenciais

```mermaid
flowchart LR
    U[Cliente no navegador] -->|login, novo chamado| F[Front Vite da cópia]
    F -->|fetch só em web/src/api, URL da cópia| A[API Express da cópia]
    A --> S[Serviços]
    S --> R[(Repositórios → Postgres da cópia)]
    S --> D[(Anexos em .balcao/uploads)]
    W[Worker de triagem da cópia] -->|pending, 10 por ciclo| R
    W --> I[ai-client fake]
    F -->|polling 3 s no detalhe| A
    G[Atendente / admin no navegador] --> F
```

| Fluxo | Ator | Pré-condições | Ações | Estado e dados | Assíncrono | Resultado esperado | Alternativos e erros | Cenários |
|---|---|---|---|---|---|---|---|---|
| E2E-1 Chamado de referência (fluxo do avaliador, RN-05) | Cliente | cópia READY, seed | login → novo chamado "Fatura em dobro, urgente" → detalhe | `Ticket open/pending` → `done billing/urgent` | worker | "Financeiro / prioridade Urgente" em ≤ 15 s (RNF-02) | `[falha-ia]` → "Triagem falhou" | REG-E2E-001, REG-WORKER-001 |
| E2E-2 Atendimento completo | Cliente, atendente | E2E-1 | anexo, resposta, assumir, sugerir, responder, resolver, cliente responde | `open → in_progress → resolved → open`; 3 respostas; 1 anexo | — | estado da tela = estado persistido | 403/409 nas transições inválidas | REG-E2E-002, REG-FUNC-004/005/006 |
| E2E-3 Painel do admin | Admin | dados | Estatísticas | leitura | — | três tabelas com "Sem triagem" | atendente/cliente 403 | REG-E2E-003, REG-FUNC-008 |
| E2E-4 Conta nova | Visitante | — | cadastro → lista vazia → abrir chamado | `User customer` | — | entra como cliente | 409/422 | REG-FRONT-002, REG-AUTH-004 |
| E2E-5 Isolamento funcional | Dois usuários em A e B | duas cópias READY | E2E-1..4 nas duas ao mesmo tempo | bancos, anexos e workers próprios | dois workers | nenhuma interferência | derrubar A não afeta B | REG-ISO-001..009 |

## 3. Matriz de cobertura (funcionalidade ou propriedade × camada)

Legenda: ● coberto · ◐ parcial · ○ sem cobertura. "Gate" = regra que protege a estrutura que implementa a funcionalidade (não prova correção funcional).

| Funcionalidade ou propriedade | Risco | Unitário | Integração | E2E (HTTP / navegador) | Gate | Operacional |
|---|---|---|---|---|---|---|
| Autenticação (login, /me, token inválido/adulterado/expirado) | Alto | ● | ○ | ● / ● | G5, B3 (sessão no front) | ● (JWT por cópia, REG-ISO-004) |
| Autorização por papel e por dono | Alto | ● | ○ | ● / ● | G4, G6 | — |
| Abertura e validação de chamado | Alto | ● | ● | ● / ● | — | — |
| Listagem, filtro, paginação | Médio | ● | ● | ● / ● | — | — |
| Transições de estado | Alto | ● | ◐ | ● / ● | — | — |
| Respostas e reabertura | Alto | ● | ◐ | ● / ● | — | — |
| Anexos (limites, disco, conteúdo) | Alto | ● | ◐ | ● / ● | B1 (pasta fixa) | ● (pasta por cópia) |
| Nome de anexo não ASCII | Médio | ○ | ○ | ● (XFAIL, preexistente) / ○ | — | — |
| Sugestão de resposta | Médio | ● | ○ | ● / ● | G7 | — |
| Triagem assíncrona (classificação, falha, sem duplicidade) | Alto | ○ (classifyFake sem teste próprio) | ○ | ● / ● | B2, G7 | ● (worker por cópia) |
| Estatísticas | Médio | ● | ○ | ● / ● | G4 | — |
| Seed (contas, dados, idempotência) | Alto (obrigatório) | ○ | ○ | ● / ● | — | ● (`test:env`) |
| Contrato HTTP (status, corpo, erros) | Alto | ● (`errors.test`) | — | ● caixa-preta 51 + suíte | — | — |
| Front ↔ API (URL, CORS, sem requisição externa) | Alto | — | — | ● / ● | G5, B1, B3, G8 | ● |
| Subida, readiness, encerramento, reinício | Alto (obrigatório) | — | — | — | — | ● `test:env` + REG-OPS |
| Isolamento entre cópias | Alto (obrigatório) | — | — | ● REG-ISO | — | ● `test:isolation` + adversarial |
| Enforcement G1–G10, B1–B3 | Alto (obrigatório) | — | — | — | ● | ● kit, adversarial |
| Modo `AI_MODE=openai` | Baixo (opcional) | ○ | ○ | ○ | G7 | ○ |

**Lacunas restantes:** integração de repositórios cobre `ticket` (com respostas e anexos no detalhe) e `user` (7 testes), não o repositório de anexos nem o de triagem; `classifyFake` sem unitário próprio (coberto por E2E); modo `openai` sem teste (exige chave; fora do escopo do brief). Nenhuma dessas é requisito obrigatório; registradas em [07 §3](07-baseline-integrada-e-proxima-etapa.md).

**Duplicações conhecidas e aceitas:** login das contas da seed (caixa-preta e REG-AUTH-001) — a suíte nova confere também nome e chaves do `/me`; 401 sem token (caixa-preta e REG-AUTH-003) — pré-condição dos casos de token adulterado/expirado.

**Testes obsoletos:** nenhum encontrado. Os 33 testes unitários originais continuam presentes com o mesmo nome (`EVD-REG-TEST-nomes-unitarios.txt`); a mudança de `HttpError` para `DomainError` moveu a asserção de status para `http/errors.test.ts` (Passo 9), e a suíte funcional confirma os status reais por HTTP.

## 4. Priorização dos cenários

| Prioridade | Cenários | Motivo |
|---|---|---|
| 1 Obrigatórios | REG-DATA-001, REG-AUTH-001, REG-OPS-*, REG-ISO-*, gates, kit | Contas da seed, subida, isolamento e gates são critérios eliminatórios |
| 2 Fluxo do avaliador | REG-WORKER-001, REG-E2E-001 | RN-05, RNF-02 |
| 3 Auth | REG-AUTH-002..006 | Passo 9 moveu regras de papel e o segredo |
| 4 Dados | REG-FUNC-006, REG-DATA-002, REG-FUNC-009 | Anexos e persistência |
| 5 Assíncrono | REG-WORKER-002 | Worker reescrito (P9/P11) |
| 6 Remediados | REG-API-002, REG-FUNC-004/005/007/008 | `DomainError`, serviços novos |
| 7–10 | test:env, test:isolation*, adversariais, REG-FRONT-* | Já tinham baseline; reexecução |
