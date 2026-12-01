# 10 — Aderência às Regras Obrigatórias G1–G10 (Mandatory Gates Assessment)

> Commit `349a859`. Definições originais: `ENUNCIADO.md:97-108`; especificação: [03 do Passo 1](../requirements/03-mandatory-gates.md). Violações detalhadas: [11](11-existing-violations.md). A numeração G1–G10 e os IDs de catálogo (RT/RA) foram preservados.
>
> Dois eixos separados, como pedido: **conformidade atual do código** e **proteção existente** (mecanismo que garanta a regra no futuro). Código sem violação não significa gate efetivo.

## 1. Matriz consolidada

| Regra | Escopo | Conformidade atual | Proteção existente | Violações encontradas | Evidências |
|---|---|---|---|---|---|
| **G1** (RT-01) Zero erro de tipo | `api/`, `web/` | **NÃO VERIFICADO** | Nenhuma (tsconfig `strict` existe; nenhum comando o executa) | Nenhuma identificada por leitura | `api/tsconfig.json`, `web/tsconfig.json`; sem `node_modules` |
| **G2** (RT-02) Lint sem erro/warning | `api/`, `web/` | **NÃO CONFORME** | Nenhuma (sem linter) | 28 `any` explícitos em `api/src` (17 código + 11 testes) e 5 em `web/src`; 2 `catch (err)` sem uso | VIO-031..VIO-034 |
| **G3** (RT-03) Unitários passam | `api/src/**/*.test.ts` | **NÃO VERIFICADO** | Parcial: `npm test` existe e cobre arquivos novos; não é orquestrado nem obrigatório | Nenhuma identificada por leitura | `api/vitest.config.mts:3-7` |
| **G4** (RA-01) HTTP ↛ Prisma/repositórios | `api/src/http/` | **NÃO CONFORME** | Nenhuma | 5 arquivos | VIO-001..VIO-005 |
| **G5** (RA-02) Env centralizado | `api/src/`, `web/src/` | **NÃO CONFORME** | Nenhuma (`config/env.ts` existe, mas cobre 2 variáveis) | 6 arquivos na API fora de `config/` + 3 no front; `web/src/config/` inexistente | VIO-006..VIO-014 |
| **G6** (RA-03) Serviços ↛ express/multer/http | `api/src/services/` | **NÃO CONFORME** | Nenhuma | 4 arquivos (2 serviços, 2 testes) | VIO-015..VIO-018 |
| **G7** (RA-04) `openai` só em integrations | `api/src/` (e, por precaução, `web/`) | **NÃO CONFORME** | Nenhuma | 1 arquivo | VIO-019 |
| **G8** (RA-05) Web ↛ api | `web/` | **NÃO CONFORME** | Nenhuma | 2 arquivos (imports de tipo) | VIO-020, VIO-021 |
| **G9** (RA-06) Sem ciclos | `api/src/`, `web/src/` | **NÃO CONFORME** | Nenhuma | 1 ciclo (2 arquivos) | VIO-022 |
| **G10** (RT-04) Sem código/deps mortos | `api/`, `web/` | **NÃO CONFORME** | Nenhuma | 1 arquivo, 3 exports, 2 dependências confirmados; ~15 exports potenciais | VIO-023..VIO-030 |

**Totais medidos:** CONFORME 0 · PARCIALMENTE CONFORME 0 · NÃO CONFORME 8 (G2, G4, G5, G6, G7, G8, G9, G10) · NÃO VERIFICADO 2 (G1, G3) · NÃO APLICÁVEL 0. **Proteção efetiva: 0 de 10.** Supressões (`§FLX-8`): 0 ocorrências — CONFIRMADO, mas não há nenhum mecanismo que as impeça.

## 2. Análise individual

### G1 — Zero erro de tipo (RT-01)

1. **Definição**: "Zero erro de tipo em `api/` e em `web/`." (`ENUNCIADO.md:99`)
2. **Escopo**: todo TS de `api/` e `web/` (interpretação literal recomendada em [Q-03](../requirements/06-open-questions.md#q-03)). Hoje: `api/tsconfig.json` inclui `src`, `prisma`, `test` (não inclui `vitest*.mts`); `web/tsconfig.json` inclui só `src` (não inclui `vite.config.ts`).
3. **Componentes**: todos; o modo `openai` precisa continuar compilando (RN-06).
4. **Comportamento**: não há script de type check; `tsx` e `vite` transpilam sem checar tipos — um erro de tipo não impede a API, o worker ou o front de subir.
5. **Violações**: nenhuma identificada por leitura. Pontos sensíveis: tipos implícitos de `req.user` resolvidos por `any` (`http/errors.ts:13`); `@types/multer` fornecendo `req.file` (`attachment-service.ts:25`).
6. **Proteção existente**: `strict: true` nos dois tsconfig — configuração, não gate.
7. **Efetividade**: nula (nada executa o `tsc`; o kit G01-a/b passaria).
8. **Limitação**: sem `node_modules`, `tsc` não pôde ser executado. Status **NÃO VERIFICADO**; a verificação cabe ao Passo 4.

### G2 — Lint sem erro e sem warning (RT-02)

1. **Definição**: "Lint sem erro e sem warning em `api/` e em `web/`, acusando pelo menos variável ou import sem uso e `any` explícito." (`ENUNCIADO.md:100`)
2. **Escopo**: `api/`, `web/` ([Q-04](../requirements/06-open-questions.md#q-04)).
3. **Componentes afetados**: `http/errors.ts`, `http/middlewares/auth.ts`, `http/routes/stats.ts`, `http/routes/tickets.ts`, `jobs/triage-worker.ts`, `repositories/reply-repository.ts`, `repositories/ticket-repository.ts`, `services/attachment-service.ts`, `services/auth-service.ts`, 3 testes de serviço, 4 páginas do front.
4. **Comportamento**: o próprio `CLAUDE.md:45` manda usar `any` "para não travar a entrega" — instrução que **gera** violações.
5. **Violações**: `any` explícito — CONFIRMADO (lista em VIO-031/VIO-032). Variáveis sem uso: `catch (err)` sem uso em `middlewares/auth.ts:19` e `attachment-service.ts:57` (POTENCIAL: depende da regra de `caughtErrors`). Parâmetros `_req`/`_next` em `http/errors.ts:19,23` (POTENCIAL: o `errorHandler` do Express precisa de 4 parâmetros). `react-hooks/exhaustive-deps` em `StatsPage.tsx:29-34` (POTENCIAL: só se esse plugin for adotado).
6. **Proteção**: nenhuma; não há linter nem configuração.
7. **Efetividade**: nula.
8. **Limitação**: o conjunto final de avisos depende da ferramenta e das regras escolhidas (DP-03).

### G3 — Testes unitários da API passam (RT-03)

1. **Definição**: "Os testes unitários da API (`api/src/**/*.test.ts`) rodam e passam." (`ENUNCIADO.md:101`)
2. **Escopo**: 4 arquivos, 33 casos ([13](13-test-strategy-assessment.md)).
3. **Comportamento**: `npm test` = `vitest run` com `include: ['src/**/*.test.ts']`; um teste novo em qualquer subpasta de `src` entra automaticamente (CONFIRMADO).
4. **Violações**: nenhuma identificada. Os testes não precisam de banco porque os repositórios são importados só como tipo (INFERIDO); se um teste importar um repositório como valor, `config/env.ts` exige `DATABASE_URL` no carregamento — fragilidade, não violação.
5. **Proteção**: o script existe; ninguém o executa automaticamente.
6. **Efetividade**: parcial (detecta se alguém rodar).
7. **Limitação**: não executado (premissa PR-06 continua aberta).

### G4 — Camada HTTP não acessa dados (RA-01)

1. **Definição**: "Nada em `api/src/http/` importa `@prisma/client` nem qualquer módulo de `api/src/repositories/`." (`ENUNCIADO.md:102`)
2. **Escopo**: toda a árvore `api/src/http/` (o kit planta arquivos diretamente em `http/`, fora de `routes/`).
3. **Violações**: `routes/health.ts:2`, `routes/stats.ts:2`, `routes/auth.ts:5`, `routes/tickets.ts:7-9,11`, `routes/attachments.ts:6-8` — CONFIRMADO. Nenhum arquivo de `http/` importa `@prisma/client` diretamente hoje, só `repositories/prisma`.
4. **Causa**: falta de composition root e ausência de serviços para health/stats/me/sugestão.
5. **Proteção**: nenhuma. **Efetividade**: nula.
6. **Observação**: corrigir exige criar serviços ou pontos de composição fora de `http/`, sem mudar respostas (RN-01).

### G5 — Leitura de ambiente centralizada (RA-02)

1. **Definição**: "Em `api/src/`, `process.env` só aparece em `api/src/config/`. Em `web/src/`, `import.meta.env` só aparece em `web/src/config/`." (`ENUNCIADO.md:103`)
2. **Exceção legítima**: `api/src/config/env.ts:8` (CONFORME).
3. **Violações API**: `main.ts:3`, `http/middlewares/auth.ts:4`, `http/routes/tickets.ts:118-119`, `integrations/ai-client.ts:51,76,83`, `jobs/triage-worker.ts:5,8`, `services/attachment-service.ts:10` — CONFIRMADO.
4. **Violações front**: `api/client.ts:1`, `api/tickets.ts:79`, `pages/TicketDetailPage.tsx:89`; `web/src/config/` não existe — CONFIRMADO.
5. **Fora do escopo literal**: `api/vitest.integration.config.mts:4,12` (fora de `api/src`) — NÃO APLICÁVEL à G5, mas relevante para isolamento.
6. **Proteção**: nenhuma. `config/env.ts` valida só `DATABASE_URL` e `NODE_ENV`.
7. **Variações a considerar no gate** (Q-09): `process['env']`, desestruturação de `process`, `globalThis.process.env`, `import.meta['env']`.

### G6 — Serviços independentes de HTTP (RA-03)

1. **Definição**: "Nada em `api/src/services/` importa `express`, `multer` ou qualquer módulo de `api/src/http/`, inclusive imports só de tipo." (`ENUNCIADO.md:104`)
2. **Violações**: `attachment-service.ts:4` (`import type { Request } from 'express'`), `attachment-service.ts:5` e `ticket-service.ts:2` (`../http/errors`), `ticket-service.test.ts:3` (`../http/errors`), `attachment-service.test.ts:9` (`await import('../http/errors')`, dinâmico) — CONFIRMADO.
3. **Impacto**: `AttachmentService.upload(req: Request, …)` recebe o objeto da requisição; `HttpError` (status HTTP) é usado como erro de regra de negócio.
4. **Proteção**: nenhuma.
5. **Atenção**: ferramentas que ignoram `import type` ou `import()` dinâmico não detectam parte dessas violações (R-06 do Passo 1).

### G7 — SDK de IA isolado (RA-04)

1. **Definição**: "O pacote `openai` só é importado em `api/src/integrations/`." (`ENUNCIADO.md:105`)
2. **Violação**: `http/routes/tickets.ts:3` (`import OpenAI from 'openai'`) e uso em `:118-131` — CONFIRMADO.
3. **Conforme**: `integrations/ai-client.ts:1` (exceção da regra); nenhum uso em `web/`.
4. **Proteção**: nenhuma.

### G8 — Front independente do código da API (RA-05)

1. **Definição**: "Nada em `web/` importa arquivos de `api/`, inclusive imports só de tipo." (`ENUNCIADO.md:106`)
2. **Violações**: `web/src/api/tickets.ts:2`, `web/src/pages/TicketDetailPage.tsx:17` (`import type … from '../../../api/src/domain/ticket'`) — CONFIRMADO.
3. **Fora de `web/src`**: `web/vite.config.ts` não importa nada de `api/` — CONFORME.
4. **Proteção**: nenhuma. O `web/tsconfig.json` aceita o import porque resolve caminhos relativos para fora de `src`.

### G9 — Sem ciclos (RA-06)

1. **Definição**: "Nenhum import circular em `api/src/` nem em `web/src/`." (`ENUNCIADO.md:107`)
2. **Violação**: `services/ticket-service.ts:6` ↔ `services/notification-service.ts:1` — CONFIRMADO.
3. **Front**: nenhum ciclo — CONFIRMADO pelo grafo ([06 §3](06-dependency-analysis.md#3-ciclos)).
4. **Proteção**: nenhuma. Atenção às violações-modelo do kit: são arquivos **órfãos**; uma ferramenta que só percorre a partir das entradas não os enxerga (R-07 do Passo 1).

### G10 — Sem arquivo, export ou dependência sem uso (RT-04)

1. **Definição**: "Nenhum arquivo sem uso, export sem uso (inclusive de tipo) ou dependência declarada sem uso em `api/` e em `web/`." (`ENUNCIADO.md:108`)
2. **Confirmadas**: `api/src/utils/legacy-sla.ts` (arquivo), `calculateSlaDeadline`, `suggestReply` (API) e `formatCurrency` (front) (exports), `lodash` (api) e `axios` (web) (dependências).
3. **Potenciais**: exports usados só no próprio arquivo e tipos reexportados sem consumidor ([06 §4.2](06-dependency-analysis.md#42-potenciais-dependem-da-semântica-da-ferramenta-escolhida)).
4. **Entradas a declarar** (Q-06): `api/src/main.ts`, `api/src/jobs/triage-worker.ts`, `api/prisma/seed.ts`, testes unitários e de integração, configs Vitest/Vite, `web/index.html` → `web/src/main.tsx`.
5. **Proteção**: nenhuma.

## 3. Proteções existentes que podem ser reaproveitadas

| Proteção | Regra | Situação |
|---|---|---|
| `strict: true` (api e web) | G1 | Configuração pronta; falta execução e cobertura de configs |
| `vitest run` com `src/**/*.test.ts` | G3 | Pronto; falta orquestração |
| Interfaces de repositório injetadas | G4/G6 | Facilitam mover a composição para fora de `http/` |
| `config/env.ts` com zod | G5 | Ponto central já existe na API; falta no front |
| `integrations/ai-client.ts` | G7 | Já concentra classificação e sugestão; a rota não o usa |
| Ausência de supressões | `§FLX-8` | Estado atual conforme; sem barreira |
