# 07 — Baseline dos Mecanismos de Qualidade e das Regras G1–G10 (Quality Gates Baseline)

> Passo 4 · 2026-12-01 · ambiente B · commit `7868619`. Só comandos que não alteram código. Mecanismos Q-M1..Q-M7 de [discovery/09](../discovery/09-quality-and-kit-gates-assessment.md).

## 1. Mecanismos existentes

| Verificação | Ferramenta / versão | Comando | Configuração | Escopo | Código | Violações | Status | Evidência |
|---|---|---|---|---|---|---|---|---|
| Tipos da API (Q-M1) | TypeScript 5.9 (devDependency) | `cd api && npx tsc --noEmit -p .` | `api/tsconfig.json` (`strict`) | `src`, `prisma`, `test` | 0 | 0 | **Aprovada** — não há script; o comando foi derivado da configuração existente | EVD-BASE-030 |
| Tipos do front (Q-M2) | TypeScript 5.9 | `cd web && npx tsc --noEmit -p .` | `web/tsconfig.json` (`strict`, `noEmit`) | `src` | 0 | 0 | **Aprovada** (idem) | EVD-BASE-031 |
| Unitários (Q-M3) | Vitest 5.0.3 | `npm test` | `api/vitest.config.mts` | `src/**/*.test.ts` | 0 | — | Aprovada | EVD-BASE-020 |
| Integração (Q-M4) | Vitest 5.0.3 | `npm run test:integration` | `vitest.integration.config.mts` | `test/integration` | 0 | — | Aprovada após preparo manual | EVD-BASE-022d |
| Caixa-preta (Q-M5) | Vitest 5.0.3 | `npm test` em `blackbox/` | padrão | `tests/` | 0 | — | Aprovada | EVD-BASE-021 |
| Schema Prisma | Prisma 6.19.3 | `npx prisma validate` | `schema.prisma` | schema | 0 | 0 | Aprovada | EVD-BASE-033 |
| Lint | — | — | — | — | — | — | **Verificação não existente** (sem ESLint ou outro linter; `node_modules/.bin` sem linter) | EVD-BASE-034 |
| Formatação | — | — | — | — | — | — | **Não existente** (sem Prettier) | idem |
| Código/dependências mortos | — | — | — | — | — | — | **Não existente** (sem knip) | idem |
| Dependências entre módulos / ciclos | — | — | — | — | — | — | **Não existente** (sem dependency-cruiser/madge) | idem |
| Hooks Git / CI | — | — | — | — | — | — | **Não existentes** (só `*.sample`; sem `.github/`) | [discovery/09](../discovery/09-quality-and-kit-gates-assessment.md) |
| Verificador do kit (Q-M7) | Bash | ver [08](08-kit-gates-baseline.md) | — | — | 1 | — | Executado; não é um gate | EVD-BASE-070/071 |

Nenhuma falha de configuração ou operacional nos mecanismos executados.

## 2. Estado inicial das regras G1–G10

Separação usada: **código conforme** (o código de hoje respeita a regra?) · **enforcement existente** (há algo que verifica?) · **resultado do kit** (o procedimento oficial barrou a violação plantada?).

| Regra | Conformidade do código | Enforcement existente | Resultado do kit (sem comando de gates) | Evidência | Status inicial |
|---|---|---|---|---|---|
| G1 Zero erro de tipo | **Conforme** — `tsc --noEmit` 0 erros em `api` e `web` (era NÃO VERIFICADO no Passo 2) | Parcial: tsconfig `strict` existe, nenhum comando o executa; o diagnóstico com `tsc` detectou G01-a e G01-b, mas sem o ID | NÃO BARRADA (2/2) | EVD-BASE-030/031/070/071 | Código conforme · gate **NOT IMPLEMENTED** |
| G2 Lint sem erro/aviso | **Não conforme** (VIO-031..034, por leitura; não há linter para confirmar por execução) | Nenhum | NÃO BARRADA (3/3) | discovery/11, EVD-BASE-070 | **NOT IMPLEMENTED**; conformidade por execução **INCONCLUSIVE** |
| G3 Unitários passam | **Conforme** — 33/33 (era NÃO VERIFICADO) | Parcial: `npm test` existe; o diagnóstico com Vitest detectou G03, mas sem o ID | NÃO BARRADA (1/1) | EVD-BASE-020/071 | Código conforme · gate **NOT IMPLEMENTED** |
| G4 HTTP ↛ Prisma/repositórios | Não conforme (VIO-001..005) | Nenhum | NÃO BARRADA (2/2) | discovery/11, EVD-BASE-070 | **NOT IMPLEMENTED** |
| G5 Env centralizado | Não conforme (VIO-006..014) | Nenhum | NÃO BARRADA (2/2) | idem | **NOT IMPLEMENTED** |
| G6 Serviços ↛ Express/HTTP | Não conforme (VIO-015..018) | Nenhum | NÃO BARRADA (2/2) | idem | **NOT IMPLEMENTED** |
| G7 `openai` só em integrations | Não conforme (VIO-019) | Nenhum | NÃO BARRADA (1/1) | idem | **NOT IMPLEMENTED** |
| G8 Front ↛ API | Não conforme (VIO-020, 021) | Nenhum | NÃO BARRADA (1/1) | idem | **NOT IMPLEMENTED** |
| G9 Sem ciclos | Não conforme (VIO-022) | Nenhum | NÃO BARRADA (2/2) | idem | **NOT IMPLEMENTED** |
| G10 Sem código/deps mortos | Não conforme (VIO-023..030) | Nenhum | NÃO BARRADA (3/3) | idem | **NOT IMPLEMENTED** |

Leituras importantes:

- **Nenhum gate existe.** Todas as 19 violações do kit passaram sem ser barradas (o "NÃO BARRADA" aqui prova ausência de enforcement, não falha de um gate).
- G1 e G3 deixam de ser "não verificados": o código de hoje passa em tipos e testes. As correções do Passo 9 precisam **manter** esses dois verdes.
- As conformidades de G4–G10 continuam baseadas na leitura do Passo 2; serão confirmadas por execução quando os gates existirem (Passo 8). Nenhuma violação nova foi encontrada nem catalogada nesta etapa.
