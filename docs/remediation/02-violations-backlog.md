# 02 — Backlog de Violações (estado após o Passo 9)

> Consolida o catálogo do Passo 2 ([discovery/11](../discovery/11-existing-violations.md), VIO-001..049) e o backlog do Passo 8 ([gates/mandatory/07](../gates/mandatory/07-existing-violations-backlog.md), +VIO-050/051) com a execução real de `npm run gates` em `282a4bf` (EVD-P9-001). Os IDs foram preservados; nenhum ID novo de violação foi necessário. Registros históricos não foram apagados: o estado anterior está nos documentos de origem.

## 1. Comparação com os registros anteriores (6.3)

| Situação | Itens |
|---|---|
| Conhecidas e detectadas agora | VIO-001..033, VIO-050, VIO-051 (as 55 linhas do Passo 8 reapareceram iguais) |
| Recém-detectadas no Passo 9 | Nenhuma no código de partida |
| Duplicadas | Nenhuma linha duplicada; algumas causas geram várias linhas (ver §3) |
| Já resolvidas antes | VIO-035..039, VIO-044 (Passos 5 e 6, fora de G1–G10) |
| Introduzidas por etapas anteriores | Nenhuma (as linhas apontam código anterior ao harness) |
| Falsos positivos | Nenhum: cada linha confere com a definição oficial da regra |
| Falhas operacionais | Nenhuma (`ERROR` 0) |
| Indeterminadas | Nenhuma |
| Introduzidas **durante** o Passo 9 | 2 linhas G10 na REM-05 (`TicketCounts`, `serializeUser`), corrigidas na própria unidade (OC-P9-01) |

## 2. Classificação (6.4)

Todas as 35 violações acusadas são **violações preexistentes** (comportamento proibido presente no código original). Débitos técnicos que não violam G1–G10 ficam registrados e **não** foram corrigidos: VIO-041 (worker usa `PrismaClient` direto), VIO-047 (URL e fetch duplicados no front; só a parte G5 foi corrigida), VIO-048 (operações sem transação), VIO-049 (índices), VIO-034 (hooks React, regra não adotada), VIO-046 (exposição de `storedName`/`uploaderId`, comportamento protegido).

## 3. Matriz consolidada

Severidade conforme discovery/11. Status conforme 6.29 (RESOLVED só com correção, gate, testes e efetividade comprovados).

| ID | Gate | Componente | Violação | Severidade | Dependências | Unidade | Status |
|---|---|---|---|---|---|---|---|
| VIO-001 | G4 | `http/routes/health.ts` | importava `repositories/prisma` | Alta | — | REM-05 | RESOLVED |
| VIO-002 | G4 | `http/routes/stats.ts` | importava `repositories/prisma` (agregação na rota) | Alta | — | REM-05 | RESOLVED |
| VIO-003 | G4 | `http/routes/auth.ts` | importava `user-repository` (`/me`) | Alta | — | REM-05 | RESOLVED |
| VIO-004 | G4 | `http/routes/tickets.ts` | importava 4 repositórios e montava serviços | Alta | REM-04 | REM-05 | RESOLVED |
| VIO-005 | G4 | `http/routes/attachments.ts` | importava 3 repositórios | Alta | REM-04 | REM-05 | RESOLVED |
| VIO-006 | G5 | `http/middlewares/auth.ts` | `process.env.JWT_SECRET` | Alta | — | REM-01 | RESOLVED |
| VIO-007 | G5 | `http/routes/tickets.ts` | `process.env` (2×) | Alta | VIO-019 | REM-05 | RESOLVED |
| VIO-008 | G5 | `integrations/ai-client.ts` | `process.env` (3×) | Alta | — | REM-01 | RESOLVED |
| VIO-009 | G5 | `jobs/triage-worker.ts` | `process.env` (2×) | Alta | — | REM-01 | RESOLVED |
| VIO-010 | G5 | `main.ts` | `process.env.PORT` | Alta | — | REM-01 | RESOLVED |
| VIO-011 | G5 | `services/attachment-service.ts` | `process.env.UPLOAD_DIR` | Alta | — | REM-01 | RESOLVED |
| VIO-012 | G5 | `web/src/api/client.ts` | `import.meta.env` | Alta | — | REM-02 | RESOLVED |
| VIO-013 | G5 | `web/src/api/tickets.ts` | `import.meta.env` | Alta | — | REM-02 | RESOLVED |
| VIO-014 | G5 | `web/src/pages/TicketDetailPage.tsx` | `import.meta.env` | Alta | — | REM-02 | RESOLVED |
| VIO-015 | G6 | `services/attachment-service.ts` | `import type { Request } from 'express'` + `http/errors` | Alta | — | REM-04 | RESOLVED |
| VIO-016 | G6 | `services/ticket-service.ts` | importava `http/errors` | Alta | — | REM-04 | RESOLVED |
| VIO-017 | G6 | `services/ticket-service.test.ts` | importava `http/errors` | Média | VIO-016 | REM-04 | RESOLVED |
| VIO-018 | G6 | `services/attachment-service.test.ts` | `import()` de `http/errors` | Média | VIO-015 | REM-04 | RESOLVED |
| VIO-019 | G7 | `http/routes/tickets.ts` | importava `openai` | Alta | — | REM-05 | RESOLVED |
| VIO-020 | G8 | `web/src/api/tickets.ts` | `import type` de `api/src/domain/ticket` | Alta | — | REM-06 | RESOLVED |
| VIO-021 | G8 | `web/src/pages/TicketDetailPage.tsx` | idem | Alta | — | REM-06 | RESOLVED |
| VIO-022 | G9 | `ticket-service.ts` ↔ `notification-service.ts` | ciclo de 2 módulos | Alta | — | REM-03 | RESOLVED |
| VIO-023 | G10 | `utils/legacy-sla.ts` | arquivo sem uso | Média | — | REM-07 | RESOLVED (removido) |
| VIO-024 | G10 | `ticket-service.ts` | `calculateSlaDeadline` sem uso | Média | — | REM-07 | RESOLVED (removido) |
| VIO-025 | G10 | `integrations/ai-client.ts` | `suggestReply` sem uso | Média | VIO-019 | REM-05 | RESOLVED (passou a ser usado) |
| VIO-026 | G10 | `web/src/utils/format.ts` | `formatCurrency` sem uso | Baixa | — | REM-07 | RESOLVED (removido) |
| VIO-027 | G10 | `api/package.json` | `lodash` sem uso | Média | — | REM-07 | RESOLVED |
| VIO-028 | G10 | `web/package.json` | `axios` sem uso | Média | — | REM-07 | RESOLVED |
| VIO-029 | G10 | rotas, serviços, repositórios, domínio, front | exports usados só no próprio arquivo (`toTicketJson`, `PAGE_SIZE`, `Prisma*Repository` ×4, `Role`, `ApiError`) | Baixa | — | REM-07 | RESOLVED (`export` retirado) |
| VIO-030 | G10 | `domain/ticket.ts` | `TriageStatus` sem uso | Baixa | VIO-020/021 | REM-07 | RESOLVED |
| VIO-031 | G2 | 12 arquivos da API | 28 `no-explicit-any` | Alta | REM-04/05 | REM-04, REM-05, REM-08 | RESOLVED |
| VIO-032 | G2 | 4 páginas do front | 5 `catch (e: any)` | Média | — | REM-08 | RESOLVED |
| VIO-033 | G2 | `middlewares/auth.ts`, `attachment-service.ts` | variável de `catch` sem uso | Baixa | — | REM-04, REM-08 | RESOLVED |
| VIO-042 | G7 / DP-10 | rota × `ai-client.ts` | sugestão duplicada com prompts diferentes | — | VIO-019 | REM-05 | RESOLVED (uma implementação, prompt da rota) |
| VIO-043 | G10 | `ticket-service.ts` × `legacy-sla.ts` | duas regras de SLA mortas | Baixa | — | REM-07 | RESOLVED (removidas) |
| VIO-050 | G2 | `http/errors.ts` | `_next` sem uso | Baixa | — | REM-08 | RESOLVED |
| VIO-051 | G10 | `repositories/attachment-repository.ts` | `NewAttachment` exportado sem uso | Baixa | — | REM-07 | RESOLVED |

Itens fora de G1–G10, mantidos como estavam: VIO-034 (potencial), VIO-040 (Passo 12), VIO-041, VIO-045 (Q-27), VIO-046 (não corrigir), VIO-047 (parte não-G5), VIO-048, VIO-049.

## 4. Causa compartilhada → várias linhas

| Causa | Linhas que gerava |
|---|---|
| Rotas montando serviços com repositórios (sem raiz de composição) | G4 ×5, parte do G2 nas rotas |
| Serviços lançando `HttpError` | G6 ×4 (2 serviços + 2 testes), parte do G2 nos testes |
| Rota de sugestão reimplementando a integração | G7, G5 (2×), G10 `suggestReply` |
| Leitura de ambiente espalhada | G5 ×9 |
| Tipos compartilhados por import entre apps | G8 ×2 e, depois, G10 `TriageStatus` |

## 5. Indicadores (6.30)

Denominador: 37 IDs (os 35 do backlog do Passo 8 + VIO-042 e VIO-043, resolvidos junto). "Regras sem linha" conta as regras sem nenhuma linha na lista final; "PASS do executor" é o que o resumo do executor mostra, que só aprova uma regra quando **todas** as unidades dela passam (uma unidade compartilhada reprovada por outra regra deixa a regra em FAIL com 0 violação — OC-P9-03).

| Checkpoint | Linhas na lista | IDs pendentes | IDs resolvidos | Linhas novas | Regras sem linha | PASS do executor |
|---|---|---|---|---|---|---|
| Antes (`282a4bf`) | 55 | 37 | 0 | 0 | G1, G3 | 2/10 |
| REM-01/02 | 47 | 29 | 8 | 0 | G1, G3 | 2/10 |
| REM-03 | 45 | 28 | 9 | 0 | + G9 | 2/10 |
| REM-04 | 39 | 24 | 13 | 0 | + G6 | 2/10 |
| REM-05 (1ª execução) | 32 | 15 | 22 | **2** (G10) | + G4, G5, G7 | 2/10 |
| REM-05 (corrigida) | 30 | 15 | 22 | 0 | idem | 2/10 |
| REM-06 | 28 | 13 | 24 | 0 | + G8 | 7/10 |
| REM-07 | 13 | 4 | 33 | 0 | + G10 | 8/10 |
| REM-08 (final) | **0** | **0** | **37** | 0 | **todas** | **10/10** |

Percentual de resolução: 37 / 37 = **100%**. Falsos positivos confirmados: 0. Regressões funcionais introduzidas: 0. Linhas novas introduzidas pela correção e corrigidas na mesma unidade: 2 (OC-P9-01).


## Atualização do Passo 11 (2026-12-02)

VIO-041 e a parte de rede/sessão da VIO-047 foram corrigidas como violações das regras próprias B2 e B3 ([gates/custom/04](../gates/custom/04-remediation-and-regression.md)).
