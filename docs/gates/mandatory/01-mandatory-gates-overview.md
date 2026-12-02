# 01 — Visão Geral dos Gates Obrigatórios (Passo 8)

> Estado em 2026-12-02, sobre a base `5f375e6` (Passo 7) com as alterações do Passo 8 ainda não commitadas. Especificação por regra: [specifications/gates](../../specifications/gates/README.md). Executor: [gates/01](../01-executor-implementation.md).

## 1. O que existe agora

As dez regras do enunciado estão **implementadas** no catálogo oficial (`harness/gates/registry.mjs`) e são executadas pelo comando central `npm run gates`. Nenhuma regra está em `NOT IMPLEMENTED`.

| Gate | Regra (resumo) | Unidade(s) | Ferramenta | Estado na execução integral |
|---|---|---|---|---|
| [G1](../../specifications/gates/G1.md) | Zero erro de tipo em `api/` e `web/` | `tsc-api`, `tsc-web` | TypeScript 5.9.3 (de cada app) | PASS |
| [G2](../../specifications/gates/G2.md) | Lint sem erro e sem warning | `eslint`, `config-eslint` | ESLint 10.16.0 + typescript-eslint 8.74.0 | FAIL (36 mensagens, 16 arquivos) |
| [G3](../../specifications/gates/G3.md) | Unitários da API rodam e passam | `vitest-api` | Vitest 5.0.3 (da API) | PASS (33/33) |
| [G4](../../specifications/gates/G4.md) | `http/` sem Prisma e sem repositórios | `depcruise`, `config-depcruise` | dependency-cruiser 18.9.0 | FAIL (5 arquivos) |
| [G5](../../specifications/gates/G5.md) | Ambiente só em `config/` | `eslint`, `config-eslint` | ESLint + regra local `balcao/g5-env-access` | FAIL (9 arquivos) |
| [G6](../../specifications/gates/G6.md) | Serviços sem express, multer e `http/` | `depcruise`, `config-depcruise` | dependency-cruiser | FAIL (4 arquivos) |
| [G7](../../specifications/gates/G7.md) | `openai` só em `integrations/` | `depcruise`, `config-depcruise` | dependency-cruiser | FAIL (1 arquivo) |
| [G8](../../specifications/gates/G8.md) | Front não importa `api/` | `depcruise`, `config-depcruise` | dependency-cruiser | FAIL (2 arquivos) |
| [G9](../../specifications/gates/G9.md) | Sem import circular | `depcruise`, `config-depcruise` | dependency-cruiser | FAIL (1 ciclo, 2 arquivos) |
| [G10](../../specifications/gates/G10.md) | Nada sem uso | `knip-api`, `knip-web`, `config-knip` | knip 6.50.0 | FAIL (16 linhas) |

Os `FAIL` são as **violações preexistentes** catalogadas desde o Passo 2 (mais as que só a execução revelou), destinadas ao Passo 9 ([07](07-existing-violations-backlog.md)). Não decorrem de defeito do enforcement: cada regra foi validada com cenários positivos, negativos, de generalização e de erro operacional ([04](04-gate-validation-matrix.md)).

## 2. Arquitetura de enforcement

```mermaid
flowchart TD
    CMD["npm run gates<br/>(harness/gates/run.mjs)"] --> EXE[Executor do Passo 7]
    EXE --> CAT["Catálogo oficial<br/>registry.mjs: 10 regras, 10 unidades"]

    CAT --> U1["tsc-api / tsc-web<br/>tsconfig de cada app"]
    CAT --> U2["eslint<br/>eslint.config.mjs"]
    CAT --> U2c["config-eslint<br/>integridade + canários"]
    CAT --> U3["vitest-api<br/>vitest.config.mts"]
    CAT --> U4["depcruise (invólucro)<br/>.dependency-cruiser.cjs"]
    CAT --> U4c["config-depcruise<br/>integridade + mini-projeto canário"]
    CAT --> U5["knip-api / knip-web<br/>knip.json de cada app"]
    CAT --> U5c["config-knip<br/>integridade + canário por app"]

    U1 --> G1[G1]
    U2 --> G2[G2]
    U2 --> G5[G5]
    U2c --> G2
    U2c --> G5
    U3 --> G3[G3]
    U4 --> G4[G4]
    U4 --> G6[G6]
    U4 --> G7[G7]
    U4 --> G8[G8]
    U4 --> G9[G9]
    U4c --> G4
    U4c --> G6
    U4c --> G7
    U4c --> G8
    U4c --> G9
    U5 --> G10[G10]
    U5c --> G10

    G1 & G2 & G3 & G4 & G5 & G6 & G7 & G8 & G9 & G10 --> AD["Adaptadores (adapters/*.mjs)<br/>saída da ferramenta → ID arquivo [detalhe]<br/>+ conferência de cobertura do escopo"]
    AD --> CON["Consolidação por regra<br/>ERROR > BLOCKED > NOT RUN > FAIL > PASS"]
    CON --> OUT{Resultado}
    OUT -->|todas PASS| P["APROVADO · código 0"]
    OUT -->|alguma FAIL, nenhum erro| F["REPROVADO · código 1"]
    OUT -->|erro, bloqueio, não executada| E["ERRO / INCOMPLETO · código 2"]
```

Pontos que a figura resume:

1. **Uma execução por ferramenta**, várias regras por execução: o ESLint alimenta G2 e G5; o dependency-cruiser alimenta G4, G6, G7, G8 e G9. O adaptador separa os achados pelo nome da regra na ferramenta (`balcao/g5-*`, `g4-*`…); nome sem mapeamento vira erro operacional.
2. **Fail-closed em três camadas**: (a) códigos de saída coerentes (achado com código de aprovação, ou código de violação sem achado, vira ERROR); (b) **cobertura de escopo**: cada adaptador confere que todo `.ts/.tsx` de `api/src` e `web/src` foi analisado (arquivo novo fora da análise = ERROR); (c) **unidades de integridade** `config-*`, que a cada execução conferem severidades e opções proibidas e rodam **canários** (violações conhecidas em `{tmp}` ou via `lintText`). Configuração desligada ou enfraquecida termina em ERROR, código 2, nunca em aprovação.
3. **Ferramentas locais da cópia**: tudo vem do `node_modules` da própria cópia (raiz, `api/` ou `web/`), com versão exibida no diagnóstico. Nada global, nada por `npx`.
4. **Sem escrita no código**: nenhuma unidade usa `--fix`/`--write`; relatórios e canários só no diretório temporário da execução, removido ao final.

## 3. Três aspectos avaliados separadamente

| Aspecto | Situação | Base |
|---|---|---|
| Efetividade dos gates | **Comprovada** para as dez regras dentro do escopo documentado | 131 cenários ([04](04-gate-validation-matrix.md)), kit 19/19 barradas ([06](06-kit-gates-results.md)) |
| Conformidade do código | **Não conforme, violações preexistentes** (8 regras em FAIL) | Execução integral, código 1 ([10](10-mandatory-gates-summary.md)) |
| Aprovação no kit oficial | **Pendente**: todas as violações do kit são barradas, mas a linha de base do kit falha até o Passo 9 | [06](06-kit-gates-results.md) |

## 4. Mapa dos documentos

| Documento | Conteúdo |
|---|---|
| [02](02-tooling-and-configuration.md) | Ferramentas, versões, dependências e configurações |
| [03](03-enforcement-scope.md) | Escopos, fronteiras e exclusões |
| [04](04-gate-validation-matrix.md) | Matriz de cenários por gate |
| [05](05-generalization-evidence.md) | Evidências de generalização |
| [06](06-kit-gates-results.md) | Resultados do `kit-gates/` |
| [07](07-existing-violations-backlog.md) | Backlog de violações para o Passo 9 |
| [08](08-copy-isolation-evidence.md) | Cópias independentes e concorrentes |
| [09](09-known-limitations.md) | Limitações e riscos residuais |
| [10](10-mandatory-gates-summary.md) | Resumo, ocorrências e preparação para o Passo 9 |
