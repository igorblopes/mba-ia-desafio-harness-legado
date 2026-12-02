# 11 — Violações Preexistentes (Existing Violations)

> Commit `349a859`. Entrada para o **Passo 9 — Correção das violações preexistentes**. Nada foi corrigido nesta etapa.
>
> **Tipos**: `VC` violação confirmada do desafio (G1–G10) · `VP` violação potencial (depende da ferramenta/configuração ou de interpretação) · `OP` problema operacional que impede requisito explícito (R1) · `DT` débito técnico · `GOV` problema de governança · `MEL` oportunidade de melhoria.
> **Severidade**: Crítica / Alta / Média / Baixa, conforme o critério do plano. **Abrangência**: Local (1 arquivo) · Módulo (uma pasta) · Transversal (várias camadas/apps).

## 1. Catálogo

| ID | Título | Tipo | Regra / requisito | Localização (evidência) | Componente | Severidade | Abrangência | Status | Correção prevista |
|---|---|---|---|---|---|---|---|---|---|
| VIO-001 | Rota de health consulta o Prisma | VC | G4 / RA-01 | `api/src/http/routes/health.ts:2,8` | API http | Alta | Local | Confirmada | Passo 9 |
| VIO-002 | Rota de stats agrega direto no Prisma | VC | G4 / RA-01 | `api/src/http/routes/stats.ts:2,9-13` | API http | Alta | Local | Confirmada | Passo 9 |
| VIO-003 | Rota de auth usa `userRepository` (`/me`) | VC | G4 / RA-01 | `api/src/http/routes/auth.ts:5,48` | API http | Alta | Local | Confirmada | Passo 9 |
| VIO-004 | Rota de tickets importa 4 repositórios | VC | G4 / RA-01 | `api/src/http/routes/tickets.ts:7-9,11,14-15,115` | API http | Alta | Local | Confirmada | Passo 9 |
| VIO-005 | Rota de attachments importa 3 repositórios | VC | G4 / RA-01 | `api/src/http/routes/attachments.ts:6-8,11` | API http | Alta | Local | Confirmada | Passo 9 |
| VIO-006 | Middleware lê `JWT_SECRET` | VC | G5 / RA-02 | `api/src/http/middlewares/auth.ts:4` | API http | Alta | Local | Confirmada | Passo 9 |
| VIO-007 | Rota lê `AI_MODE` e `OPENAI_API_KEY` | VC | G5 / RA-02 | `api/src/http/routes/tickets.ts:118-119` | API http | Alta | Local | Confirmada | Passo 9 |
| VIO-008 | Cliente de IA lê `process.env` | VC | G5 / RA-02 | `api/src/integrations/ai-client.ts:51,76,83` | API integrations | Alta | Local | Confirmada | Passo 9 |
| VIO-009 | Worker lê `DATABASE_URL` e `TRIAGE_INTERVAL_MS` | VC | G5 / RA-02 | `api/src/jobs/triage-worker.ts:5,8` | Worker | Alta | Local | Confirmada | Passo 9 |
| VIO-010 | Bootstrap lê `PORT` | VC | G5 / RA-02 | `api/src/main.ts:3` | API | Alta | Local | Confirmada | Passo 9 |
| VIO-011 | Serviço lê `UPLOAD_DIR` | VC | G5 / RA-02 | `api/src/services/attachment-service.ts:10` | API services | Alta | Local | Confirmada | Passo 9 |
| VIO-012 | Cliente HTTP do front lê `import.meta.env` | VC | G5 / RA-02 | `web/src/api/client.ts:1` | Front | Alta | Local | Confirmada | Passo 9 |
| VIO-013 | Upload do front lê `import.meta.env` | VC | G5 / RA-02 | `web/src/api/tickets.ts:79` | Front | Alta | Local | Confirmada | Passo 9 |
| VIO-014 | Download do front lê `import.meta.env` | VC | G5 / RA-02 | `web/src/pages/TicketDetailPage.tsx:89` | Front | Alta | Local | Confirmada | Passo 9 |
| VIO-015 | `AttachmentService` depende de `express` (tipo) e de `http/errors` | VC | G6 / RA-03 | `api/src/services/attachment-service.ts:4-5,21-25` | API services | Alta | Módulo | Confirmada | Passo 9 |
| VIO-016 | `TicketService` importa `http/errors` | VC | G6 / RA-03 | `api/src/services/ticket-service.ts:2` | API services | Alta | Módulo | Confirmada | Passo 9 |
| VIO-017 | Teste de `TicketService` importa `http/errors` | VC | G6 / RA-03 | `api/src/services/ticket-service.test.ts:3` | Testes unitários | Média | Local | Confirmada | Passo 9 |
| VIO-018 | Teste de `AttachmentService` importa `http/errors` dinamicamente | VC | G6 / RA-03 | `api/src/services/attachment-service.test.ts:9` | Testes unitários | Média | Local | Confirmada (detecção depende de a ferramenta ver `import()`) | Passo 9 |
| VIO-019 | Rota usa o SDK `openai` | VC | G7 / RA-04 | `api/src/http/routes/tickets.ts:3,118-131` | API http | Alta | Local | Confirmada | Passo 9 |
| VIO-020 | Front importa tipos da API (`api/tickets.ts`) | VC | G8 / RA-05 | `web/src/api/tickets.ts:2` | Front | Alta | Transversal | Confirmada | Passo 9 |
| VIO-021 | Front importa tipos da API (`TicketDetailPage`) | VC | G8 / RA-05 | `web/src/pages/TicketDetailPage.tsx:17` | Front | Alta | Transversal | Confirmada | Passo 9 |
| VIO-022 | Ciclo `ticket-service` ↔ `notification-service` | VC | G9 / RA-06 | `api/src/services/ticket-service.ts:6`, `api/src/services/notification-service.ts:1` | API services | Alta | Módulo | Confirmada | Passo 9 |
| VIO-023 | Arquivo sem uso `legacy-sla.ts` | VC | G10 / RT-04 | `api/src/utils/legacy-sla.ts:1-31` | API utils | Média | Local | Confirmada | Passo 9 |
| VIO-024 | Export sem uso `calculateSlaDeadline` | VC | G10 / RT-04 | `api/src/services/ticket-service.ts:27-32` | API services | Média | Local | Confirmada | Passo 9 |
| VIO-025 | Export sem uso `suggestReply` | VC | G10 / RT-04 | `api/src/integrations/ai-client.ts:82-94` | API integrations | Média | Local | Confirmada | Passo 9 (ligado a VIO-019 e DP-10) |
| VIO-026 | Export sem uso `formatCurrency` | VC | G10 / RT-04 | `web/src/utils/format.ts:5-7` | Front | Baixa | Local | Confirmada | Passo 9 |
| VIO-027 | Dependência sem uso `lodash` | VC | G10 / RT-04 | `api/package.json:22` | API manifesto | Média | Local | Confirmada | Passo 9 (altera lockfile: exige cuidado RO-08) |
| VIO-028 | Dependência sem uso `axios` | VC | G10 / RT-04 | `web/package.json:15` | Front manifesto | Média | Local | Confirmada | Passo 9 (idem) |
| VIO-029 | Exports usados só no próprio arquivo | VP | G10 / RT-04 | `routes/tickets.ts:18` (`toTicketJson`), `ticket-service.ts:8` (`PAGE_SIZE`), `ai-client.ts:4` (`Classification`), `attachment-repository.ts:4,18`, `reply-repository.ts:7`, `ticket-repository.ts:19`, `user-repository.ts:17`, `domain/ticket.ts:1` (`Role`), `web/src/api/client.ts:3` (`ApiError`), `web/src/api/auth.ts:3` (`User`), `web/src/api/tickets.ts:4,18` (`Ticket`, `Reply`) | API e front | Baixa | Transversal | Potencial (depende da ferramenta tratar uso interno) | Passo 9 |
| VIO-030 | Itens que viram "sem uso" após outras correções ou conforme a ferramenta | VP | G10 / RT-04 | `domain/ticket.ts:9` (`TriageStatus`, hoje só usado pelo front), devDependency `prisma` (sem script npm) | API | Baixa | Local | Potencial | Passo 9 |
| VIO-031 | `any` explícito na API | VC | G2 / RT-02 | 17 em código: `http/errors.ts:13,23`, `http/middlewares/auth.ts:16-17,26`, `http/routes/stats.ts:15,20,25`, `http/routes/tickets.ts:18,34`, `jobs/triage-worker.ts:25`, `repositories/reply-repository.ts:4`, `repositories/ticket-repository.ts:14,42`, `services/attachment-service.ts:22`, `services/auth-service.ts:19`; 11 em testes: `attachment-service.test.ts:5,7,18,28,33,41,49`, `auth-service.test.ts:6,16`, `ticket-service.test.ts:57,73` | API | Alta | Transversal | Confirmada (conteúdo); detecção inexistente | Passo 9 |
| VIO-032 | `any` explícito no front | VC | G2 / RT-02 | `web/src/pages/LoginPage.tsx:17`, `NewTicketPage.tsx:19`, `RegisterPage.tsx:19`, `TicketDetailPage.tsx:55,73` | Front | Média | Módulo | Confirmada (conteúdo) | Passo 9 |
| VIO-033 | Variáveis de `catch` sem uso | VP | G2 / RT-02 | `api/src/http/middlewares/auth.ts:19`, `api/src/services/attachment-service.ts:57` | API | Baixa | Local | Potencial (depende da regra de `catch`) | Passo 9 |
| VIO-034 | Dependências de hook React incompletas | VP | G2 / RT-02 | `web/src/pages/StatsPage.tsx:29-34` | Front | Baixa | Local | Potencial (só se `react-hooks` for adotado) | Passo 9 |
| VIO-035 | Seed não idempotente | OP | RO-06, RF-03 | `api/prisma/seed.ts:7-75`; índice único `api/prisma/migrations/20261003161357_init/migration.sql:17` | Seed | **Crítica** | Local | Inferida do código; confirmada pelo README (`README.md:96`) | Etapa de ambiente (a definir no Passo 3) |
| VIO-036 | Portas fixas (API 4000, front 5173 `strictPort`, Postgres 5432) | OP | RO-01, RO-05 | `api/src/main.ts:3`, `api/.env.example:7`, `web/vite.config.ts:6-9`, `docker-compose.yml:9` | API, front, infra | **Crítica** | Transversal | Confirmada (estática) | Etapa de isolamento |
| VIO-037 | Origem CORS fixa | OP | RF-17, RO-05 ([Q-30](../requirements/06-open-questions.md#q-30)) | `api/src/http/app.ts:12` | API http | **Crítica** | Local | Confirmada (estática) | Etapa de isolamento |
| VIO-038 | Pasta de anexos absoluta e compartilhada | OP | RO-03 | `api/src/services/attachment-service.ts:10`, `api/.env.example:6` | API services | Alta | Local | Confirmada (estática) | Etapa de isolamento |
| VIO-039 | Banco, credenciais e projeto Compose fixos | OP | RO-02, RF-05 | `api/.env.example:1-2`, `docker-compose.yml:1-14` | Infra | Alta | Transversal | Confirmada (estática) | Etapa de isolamento (DP-01) |
| VIO-040 | `CLAUDE.md` com comandos e caminhos falsos e regras nocivas | GOV | RG-04, RG-05 (pista 2) | `CLAUDE.md:17-28,37-45,51,60,77,83` ([12](12-agent-governance-assessment.md)) | Documentação | Alta | Transversal | Confirmada | Etapa de documentação |
| VIO-041 | Worker contorna `repositories/` e `config/` | DT | (candidato a regra própria) | `api/src/jobs/triage-worker.ts:1-8,11-27` | Worker | Média | Local | Confirmada | Passo 9 (junto com VIO-009) |
| VIO-042 | Sugestão de resposta duplicada, com prompts diferentes | DT | G7, [DP-10](../requirements/06-open-questions.md#dp-10) | `api/src/http/routes/tickets.ts:118-135` × `api/src/integrations/ai-client.ts:46-48,82-94` | API | Média | Módulo | Confirmada | Passo 9 |
| VIO-043 | Duas regras de SLA, ambas mortas | DT | G10 | `api/src/services/ticket-service.ts:27-32` × `api/src/utils/legacy-sla.ts:1-31` | API | Baixa | Módulo | Confirmada | Passo 9 (junto com VIO-023/024) |
| VIO-044 | API e worker sem encerramento gracioso | OP | RF-04, R-21 | `api/src/main.ts:5-7`, `api/src/jobs/triage-worker.ts:32-42` | API, worker | Média | Transversal | Confirmada | Etapa de ambiente |
| VIO-045 | Working tree em CRLF sem `.gitattributes` | OP | RT-08, RO-11 ([Q-27](../requirements/06-open-questions.md#q-27), DP-09) | `git ls-files --eol` (124 arquivos `w/crlf`) | Repositório | Alta | Transversal | Confirmada | Decisão do Igor + Passo 3 |
| VIO-046 | Respostas de anexo expõem `storedName` e `uploaderId` | MEL | **Não corrigir** (RN-01, RN-04) | `api/src/http/routes/tickets.ts:70,104` | API | Baixa | Local | Confirmada | Nenhuma (comportamento protegido) |
| VIO-047 | Front duplica URL base, fetch e regras de permissão | DT | G5 (parte) | `web/src/api/tickets.ts:76-87`, `TicketDetailPage.tsx:88-110`, `Layout.tsx:21-22` | Front | Média | Módulo | Confirmada | Passo 9 (parte G5) |
| VIO-048 | Operações sem transação (resposta + reabertura; arquivo antes do registro) | DT | — | `ticket-service.ts:111-114`, `attachment-service.ts:36-47` | API services | Baixa | Local | Confirmada | Fora de escopo (sem mudança de comportamento) |
| VIO-049 | Sem índices para consultas do worker e da listagem | MEL | — | migrations (só PK e `User_email_key`) | Banco | Baixa | Local | Confirmada | Fora de escopo |

## 2. Detalhamento por grupo

| Grupo | Comportamento encontrado | Comportamento esperado | Impacto técnico | Impacto arquitetural | Risco de regressão ao corrigir | Causa provável |
|---|---|---|---|---|---|---|
| G4 (VIO-001..005) | Rotas importam `repositories/*` e `repositories/prisma`; health/stats consultam o banco; rotas instanciam serviços | Rotas só falam com serviços (ou outro ponto fora de `http/`) | Lógica de dados não testável sem HTTP | Camada HTTP conhece persistência | **Alto**: corpo e status de `/health`, `/stats`, `/me`, sugestão precisam ficar idênticos (C-01, C-04, C-12, C-14) | Atalhos; ausência de composition root |
| G5 (VIO-006..014) | `process.env`/`import.meta.env` lidos em 9 arquivos fora de `config/` | Leitura só em `api/src/config/` e `web/src/config/` | Configuração dispersa, padrões divergentes (`|| 4000`, `|| 'dev-secret'`, `|| '/tmp/…'`) | Sem ponto único para isolamento por cópia | Médio: padrões precisam ser preservados (IA fake por padrão, RN-03) | Cada autor leu o ambiente onde precisava |
| G6 (VIO-015..018) | Serviços dependem de `HttpError` e de `Request` | Serviços independentes do transporte | Testes precisam simular `req` | Regra de negócio conhece HTTP | **Alto**: status/códigos de erro (403/404/409/413/415/422) devem continuar iguais | Uso de `HttpError` como erro de domínio |
| G7 (VIO-019) | SDK chamado na rota | SDK só em `integrations/` | Duplicação de prompt | Rota acoplada ao fornecedor | Médio: sugestão fake deve continuar idêntica (`blackbox/tests/suggest.test.ts:14-16`) | Atalho |
| G8 (VIO-020..021) | `import type` de `api/src/domain` | Front autônomo | Acoplamento de build | Fronteira front/back rompida | Baixo (só tipos) | Reuso de tipos |
| G9 (VIO-022) | Ciclo de 2 módulos | Sem ciclo | Ordem de carga frágil | Dependência bidirecional entre serviços | Baixo | `formatTicketRef` no lugar errado |
| G10 (VIO-023..030) | Arquivo, exports e dependências mortos | Nada sem uso | Ruído; dependências instaladas à toa | Agentes aprendem com código morto | Médio para dependências (mexe no lockfile) | Código legado não removido |
| G2 (VIO-031..034) | `any` explícito; variáveis sem uso possíveis | Lint limpo, sem warning | Perda de checagem de tipo | — | Médio (tipagem de `req.user`, `stats`) | Instrução do `CLAUDE.md:45` |
| Operacionais (VIO-035..039, 044, 045) | Endereços e recursos fixos; seed não idempotente; sem shutdown; CRLF | Ambiente por cópia, reexecutável | Impede RF-01..RF-06, RO-01..RO-07 | — | Médio | Projeto pensado para uma cópia |

## 3. Totais

| Tipo | Quantidade | IDs |
|---|---|---|
| Violações confirmadas do desafio (VC) | **30** | VIO-001..VIO-028, VIO-031, VIO-032 |
| Violações potenciais (VP) | **4** | VIO-029, VIO-030, VIO-033, VIO-034 |
| Problemas operacionais (OP) | **7** | VIO-035..VIO-039, VIO-044, VIO-045 |
| Débitos técnicos (DT) | **5** | VIO-041, VIO-042, VIO-043, VIO-047, VIO-048 |
| Governança (GOV) | **1** | VIO-040 |
| Oportunidades de melhoria (MEL) | **2** | VIO-046, VIO-049 |

Total geral: 30 + 4 + 7 + 5 + 1 + 2 = **49** registros.

Por regra (VC): G2 2 · G4 5 · G5 9 · G6 4 · G7 1 · G8 2 · G9 1 · G10 6. G1 e G3: nenhuma identificada (não verificadas por execução).

Por severidade (todos os registros): Crítica 3 (VIO-035, 036, 037) · Alta 25 · Média 12 · Baixa 9 — contagem a partir da coluna Severidade.

## Atualizações do Passo 4 (baseline)

> Adicionado em 2026-12-01. Nenhuma violação nova foi encontrada. Confirmações por **execução** (antes só por leitura):

| Violação | Confirmação | Evidência |
|---|---|---|
| VIO-035 Seed não idempotente | 2ª `npm run seed` → código 1, `P2002` | BASE-FAIL-002, EVD-BASE-046 |
| VIO-037 Origem CORS fixa | `Origin: http://127.0.0.1:5173` recebe `Access-Control-Allow-Origin: http://localhost:5173` | BASE-FAIL-009, FB-22 |
| VIO-038 Pasta de anexos compartilhada | 5 arquivos em `/tmp/balcao/uploads` após o encerramento | BASE-FAIL-011, EVD-BASE-083 |
| VIO-040 `CLAUDE.md` com comandos falsos | `npm run migrate` → script inexistente; `npm test` na raiz → sem `package.json` | BASE-FAIL-007, EVD-BASE-090/091 |
| VIO-044 Sem encerramento gracioso | SIGINT encerra sem mensagem nem fechamento do Prisma (sem processos restantes) | BASE-FAIL-013, EVD-BASE-081 |
| VIO-045 CRLF sem `.gitattributes` | Script CRLF falha no Bash | BASE-FAIL-005, EVD-BASE-072 |

G1 e G3, que estavam "NÃO VERIFICADOS", foram verificados: **nenhuma violação** (tipos 0 erros, unitários 33/33). Ver [baseline/07](../baseline/07-quality-gates-baseline.md).

## Atualizações do Passo 8 (gates obrigatórios)

> Adicionado em 2026-12-02. Agora as violações G1–G10 são **detectadas pelos gates** (`npm run gates`, código 1, 55 linhas). Backlog completo para o Passo 9, com diagnóstico, estratégia e ordem: [gates/mandatory/07](../gates/mandatory/07-existing-violations-backlog.md). Nada foi corrigido.

| Violação | Mudança |
|---|---|
| VIO-001..028 | Confirmadas por execução (G4, G5, G6, G7, G8, G9, G10) |
| VIO-018 | Detecção do `import()` dinâmico comprovada (`[local, dynamic-import]`) |
| VIO-029 | **Potencial → confirmada** em parte: `toTicketJson`, `PAGE_SIZE`, `Prisma*Repository` (4), `Role`, `ApiError`. Não acusados (usados em outros módulos): `Classification`, `User`, `Ticket`, `Reply` |
| VIO-030 | `TriageStatus`: **confirmada**. devDependency `prisma`: **não** acusada (usada pelo script `db:generate`) |
| VIO-031, VIO-032 | Confirmadas por execução: 28 `any` na API (12 arquivos), 5 no front (4 arquivos) |
| VIO-033 | **Potencial → confirmada** (`caughtErrors: all`) |
| VIO-034 | Continua potencial (`react-hooks` não faz parte da G2 adotada) |
| **VIO-050 (nova)** | G2 `no-unused-vars`: parâmetro `_next` em `api/src/http/errors.ts:23` (handler de erro do Express; exige cuidado com a aridade) — Baixa |
| **VIO-051 (nova)** | G10: tipo exportado `NewAttachment` sem uso em `api/src/repositories/attachment-repository.ts:4` — Baixa |

G1 e G3 seguem sem violação (tipos sem erro; 33/33).

## Atualizações do Passo 9 (correção das violações)

> 2026-12-02. As linhas acima ficam como registro histórico. Estado atual e unidade de cada correção em [remediation/02](../remediation/02-violations-backlog.md).

- **Resolvidas** (correção + gate + testes + efetividade): VIO-001..033, VIO-042, VIO-043, VIO-050, VIO-051.
- **Mantidas** (fora de G1–G10): VIO-034 (potencial), VIO-040 (Passo 12), VIO-041 (oportunidade de regra própria), VIO-045 (Q-27), VIO-046 (não corrigir), VIO-047 (só a parte G5 foi corrigida), VIO-048, VIO-049.
- Nenhum ID novo de violação.


## Atualização do Passo 11 (2026-12-02)

- **VIO-041** (worker com `PrismaClient` próprio): virou violação da regra própria **B2** e foi **corrigida** (`repositories/triage-repository.ts`, `repositories/lifecycle.ts`).
- **VIO-047** (parte não-G5): o download direto da página de detalhe virou violação da **B3** e foi **corrigido** (`downloadAttachment` em `web/src/api/tickets.ts`). A duplicação de regras de permissão no `Layout.tsx` não é rede nem sessão e continua como débito técnico.

Detalhe: [gates/custom/04](../gates/custom/04-remediation-and-regression.md).
