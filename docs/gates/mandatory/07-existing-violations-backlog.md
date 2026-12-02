# 07 — Backlog de Violações Preexistentes (entrada do Passo 9)

> Fonte: execução integral `npm run gates` (EVD-P8-020 e `copias/01-A-base.log`), código 1, **55 linhas** na lista final. IDs `VIO-*` continuam os de [discovery/11](../../discovery/11-existing-violations.md); `VIO-050+` são os itens que só a execução real revelou. **Nada foi corrigido no Passo 8.**
>
> Classificação: **Confirmada** (catalogada antes e agora detectada) · **Recém-detectada** (não estava no catálogo ou estava como potencial). Severidade segue o critério de discovery/11.

## 1. Lista por regra

| ID | Gate | Arquivo(s) | Violação (diagnóstico observado) | Classificação | Severidade | Impacto | Estratégia preliminar de correção |
|---|---|---|---|---|---|---|---|
| VIO-001 | G4 | `api/src/http/routes/health.ts` | importa `repositories/prisma` | Confirmada | Alta | Rota consulta o banco | Serviço de saúde (`services/health-service`) que encapsula o `SELECT 1` |
| VIO-002 | G4 | `api/src/http/routes/stats.ts` | importa `repositories/prisma` | Confirmada | Alta | Agregação na rota | `StatsService` + método de repositório; resposta idêntica (C-12) |
| VIO-003 | G4 | `api/src/http/routes/auth.ts` | importa `user-repository` | Confirmada | Alta | `/me` lê repositório | Método em `AuthService`/`UserService` |
| VIO-004 | G4 | `api/src/http/routes/tickets.ts` | importa 4 repositórios | Confirmada | Alta | Rota monta serviços | Composition root fora de `http/` (ex.: `api/src/app/container.ts`) que injeta serviços |
| VIO-005 | G4 | `api/src/http/routes/attachments.ts` | importa 3 repositórios | Confirmada | Alta | idem | idem VIO-004 |
| VIO-006 | G5 | `api/src/http/middlewares/auth.ts` | `process.env` (`JWT_SECRET`) | Confirmada | Alta | Config dispersa | `api/src/config/env.ts` exporta valores resolvidos, com os mesmos padrões |
| VIO-007 | G5 | `api/src/http/routes/tickets.ts` | `process.env` (2×) | Confirmada | Alta | idem | idem; some junto com VIO-019 |
| VIO-008 | G5 | `api/src/integrations/ai-client.ts` | `process.env` (3×) | Confirmada | Alta | idem | idem (modo fake como padrão, RN-03) |
| VIO-009 | G5 | `api/src/jobs/triage-worker.ts` | `process.env` (2×) | Confirmada | Alta | idem | idem |
| VIO-010 | G5 | `api/src/main.ts` | `process.env` (`PORT`) | Confirmada | Alta | idem | idem (porta vinda do harness, Passo 6) |
| VIO-011 | G5 | `api/src/services/attachment-service.ts` | `process.env` (`UPLOAD_DIR`) | Confirmada | Alta | idem | idem |
| VIO-012 | G5 | `web/src/api/client.ts` | `import.meta.env` | Confirmada | Alta | idem | `web/src/config/env.ts` |
| VIO-013 | G5 | `web/src/api/tickets.ts` | `import.meta.env` | Confirmada | Alta | idem | idem |
| VIO-014 | G5 | `web/src/pages/TicketDetailPage.tsx` | `import.meta.env` | Confirmada | Alta | idem | idem |
| VIO-015 | G6 | `api/src/services/attachment-service.ts` | importa `express` (tipo) e `http/errors` | Confirmada | Alta | Serviço conhece HTTP | Erros de domínio em `api/src/domain/errors.ts`; mapeamento para status no `http/` |
| VIO-016 | G6 | `api/src/services/ticket-service.ts` | importa `http/errors` | Confirmada | Alta | idem | idem |
| VIO-017 | G6 | `api/src/services/ticket-service.test.ts` | importa `http/errors` | Confirmada | Média | Teste acoplado | Acompanha VIO-016 |
| VIO-018 | G6 | `api/src/services/attachment-service.test.ts` | `import()` de `http/errors` | Confirmada (detecção dinâmica comprovada) | Média | idem | Acompanha VIO-015 |
| VIO-019 | G7 | `api/src/http/routes/tickets.ts` | importa `openai` | Confirmada | Alta | Rota usa SDK | Usar `suggestReply` de `integrations/ai-client` (resolve também VIO-025 e VIO-042) |
| VIO-020 | G8 | `web/src/api/tickets.ts` | `import type` de `api/src/domain/ticket` | Confirmada | Alta | Fronteira front/back | Tipos próprios do front (`web/src/api/types.ts`) |
| VIO-021 | G8 | `web/src/pages/TicketDetailPage.tsx` | idem | Confirmada | Alta | idem | idem |
| VIO-022 | G9 | `api/src/services/ticket-service.ts`, `notification-service.ts` | ciclo de 2 módulos | Confirmada | Alta | Ordem de carga | Mover `formatTicketRef` para `domain/` ou `utils/` |
| VIO-023 | G10 | `api/src/utils/legacy-sla.ts` | arquivo sem uso | Confirmada | Média | Código morto | Remover (com VIO-043) |
| VIO-024 | G10 | `api/src/services/ticket-service.ts` | export `calculateSlaDeadline` sem uso | Confirmada | Média | idem | Remover |
| VIO-025 | G10 | `api/src/integrations/ai-client.ts` | export `suggestReply` sem uso | Confirmada | Média | idem | Passa a ser usado ao corrigir VIO-019 |
| VIO-026 | G10 | `web/src/utils/format.ts` | export `formatCurrency` sem uso | Confirmada | Baixa | idem | Remover |
| VIO-027 | G10 | `api/package.json` | dependência `lodash` sem uso | Confirmada | Média | Lockfile | `npm uninstall lodash` em `api/` (muda lockfile: registrar, RO-08) |
| VIO-028 | G10 | `web/package.json` | dependência `axios` sem uso | Confirmada | Média | idem | idem em `web/` |
| VIO-029 | G10 | `http/routes/tickets.ts` (`toTicketJson`), `ticket-service.ts` (`PAGE_SIZE`), `{attachment,reply,ticket,user}-repository.ts` (`Prisma*Repository`), `domain/ticket.ts` (`Role`), `web/src/api/client.ts` (`ApiError`) | exports usados só no próprio arquivo | **Confirmada** (era potencial; o knip acusa) | Baixa | Ruído | Tirar o `export` (ou passar a usar fora); não silenciar |
| VIO-030 | G10 | `api/src/domain/ticket.ts` (`TriageStatus`) | tipo exportado sem uso na API (só o front o citava; após VIO-020/021 continua sem uso) | **Confirmada** (parte de tipo); devDependency `prisma` **não** acusada (plugin reconhece) | Baixa | idem | Tirar o `export` ou usar |
| VIO-031 | G2 | 12 arquivos da API (código e testes) | 28 `no-explicit-any` | Confirmada | Alta | Perda de checagem | Tipos reais (`Request` com `user`, linhas do Prisma, `unknown` + validação) |
| VIO-032 | G2 | `LoginPage.tsx`, `NewTicketPage.tsx`, `RegisterPage.tsx`, `TicketDetailPage.tsx` | 5 `no-explicit-any` (`catch (e: any)`) | Confirmada | Média | idem | `catch (e: unknown)` + guarda `instanceof ApiError` |
| VIO-033 | G2 | `api/src/http/middlewares/auth.ts:19`, `api/src/services/attachment-service.ts:57` | `no-unused-vars` em variável de `catch` | **Confirmada** (era potencial) | Baixa | Ruído | `catch {` sem variável |
| VIO-050 | G2 | `api/src/http/errors.ts:23` | parâmetro `_next` sem uso | **Recém-detectada** | Baixa | O Express identifica o handler de erro por 4 parâmetros | Não basta apagar: tipar o handler como `ErrorRequestHandler` e manter a aridade sem parâmetro ocioso (ex.: atribuição tipada) — validar com os testes caixa-preta de erro |
| VIO-051 | G10 | `api/src/repositories/attachment-repository.ts` | tipo exportado `NewAttachment` sem uso | **Recém-detectada** | Baixa | Ruído | Tirar o `export` |

Totais da lista final por regra: G2 16 · G4 5 · G5 9 · G6 4 · G7 1 · G8 2 · G9 2 · G10 16 = **55 linhas** (G1 e G3: nenhuma).

Itens do catálogo antigo **não** acusados pelas ferramentas: `Classification` (`ai-client.ts`), `User`, `Ticket`, `Reply` (web) — são usados por outros módulos; a devDependency `prisma` — usada pelo script `db:generate`. VIO-034 (`react-hooks`) segue potencial: a regra não faz parte da G2 adotada.

## 2. Destaques para o Passo 9

| Aspecto | Itens |
|---|---|
| Críticas para o kit | **Todas**: qualquer linha deixa a linha de base do kit vermelha |
| Mudança de fronteira arquitetural | VIO-001..005 (composition root fora de `http/`), VIO-015..018 (erros de domínio), VIO-019 (SDK só via integração), VIO-020/021 (tipos do front) |
| Refatoração localizada | VIO-006..014 (módulo de config), VIO-022, VIO-023..030, VIO-031..033, VIO-050/051 |
| Dependências entre correções | VIO-019 → VIO-025 e VIO-042 (passa a usar `suggestReply`); VIO-004/005 → parte de VIO-031 (`any` nas rotas); VIO-020/021 → VIO-030 (`TriageStatus`); VIO-015/016 → VIO-017/018; VIO-009 junto com VIO-041 (worker) |
| Mudanças em lockfile | VIO-027, VIO-028 |
| Risco de regressão | Alto: G4 (`/health`, `/stats`, `/me`, sugestão), G6 (status 403/404/409/413/415/422); Médio: G5 (padrões das variáveis), G10 de dependências; Baixo: G8, G9, G2 |

## 3. Ordem preliminar sugerida

1. **G5** (módulo `config/` na API e no front): base para os demais, baixo risco, remove leituras de dentro de rotas e serviços.
2. **G9** (mover `formatTicketRef`): isolado.
3. **G6** (erros de domínio + mapeamento HTTP): antes da G4, porque as rotas passarão a traduzir erros.
4. **G4 + G7** (composition root, rotas só com serviços, sugestão via `integrations/`): o maior bloco; caixa-preta como rede de segurança.
5. **G8** (tipos próprios do front).
6. **G10** (remoções; dependências por último, com lockfile conferido).
7. **G2** (tipagem dos `any` e variáveis sem uso), por último porque as etapas anteriores reescrevem parte desses trechos.

Condição objetiva de conclusão de cada item: a linha correspondente some de `npm run gates`, nenhuma linha nova aparece, e unitários (33), integração (7) e caixa-preta (51) continuam verdes. Conclusão do Passo 9: `npm run gates` → APROVADO, código 0, e `kit-gates/` com linha de base verde e 19/19 barradas.

## 4. Comportamentos que precisam ser preservados

Contratos C-01..C-14 da baseline (corpo e status das rotas), modo fake da IA como padrão (RN-03), formato de erro `{"error","message"}`, exposição atual de `storedName`/`uploaderId` (VIO-046, não corrigir), e as suítes do harness (`test:env`, `test:isolation`, `test:gates`, `test:mandatory`).

## 5. Estado após o Passo 9

> 2026-12-02. Todas as 55 linhas acima foram corrigidas no código (nenhuma configuração de gate alterada). `npm run gates` → APROVADO, código 0. Detalhe, unidades e evidências em [remediation/02](../../remediation/02-violations-backlog.md) e [remediation/05](../../remediation/05-remediation-evidence.md).
