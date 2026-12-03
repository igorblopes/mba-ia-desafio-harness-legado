# 03 — Catálogo de Gates

> **Estado atual:** §8 (Passo 11) com as unidades do §7 (Passo 15); as seções 2 e 7 guardam os estados de quando foram escritas. Visão consolidada para avaliação: [delivery/04](../delivery/04-gate-catalog.md) (Passo 18).
>
> Arquivo: [`harness/gates/registry.mjs`](../../harness/gates/registry.mjs). Validação: [`lib/catalog.mjs`](../../harness/gates/lib/catalog.mjs). Contrato dos campos: [02](02-gate-execution-contract.md).

## 1. Estratégia

Registro **estático e declarativo** em um módulo ESM (`rules` + `units`). Escolhido por ser o mecanismo mais simples que permite adaptadores como funções, validação antes da execução e revisão por diff. Sem descoberta automática de arquivos de regra, sem plugins.

## 2. Estado oficial no Passo 7

| Gate | Registrado | Especificação | Ferramenta prevista | Subentrega | Implementação | Validação |
|---|---|---|---|---|---|---|
| G1 | Sim | [G1](../specifications/gates/G1.md) | `tsc --noEmit` (api, web) | 8.1 | Pendente | Não validado |
| G2 | Sim | [G2](../specifications/gates/G2.md) | ESLint + typescript-eslint | 8.2 | Pendente | Não validado |
| G3 | Sim | [G3](../specifications/gates/G3.md) | Vitest | 8.3 | Pendente | Não validado |
| G4 | Sim | [G4](../specifications/gates/G4.md) | dependency-cruiser | 8.4 | Pendente | Não validado |
| G5 | Sim | [G5](../specifications/gates/G5.md) | Regra ESLint local `balcao/g5-env-access` | 8.5 | Pendente | Não validado |
| G6 | Sim | [G6](../specifications/gates/G6.md) | dependency-cruiser | 8.6 | Pendente | Não validado |
| G7 | Sim | [G7](../specifications/gates/G7.md) | dependency-cruiser | 8.7 | Pendente | Não validado |
| G8 | Sim | [G8](../specifications/gates/G8.md) | dependency-cruiser | 8.8 | Pendente | Não validado |
| G9 | Sim | [G9](../specifications/gates/G9.md) | dependency-cruiser | 8.9 | Pendente | Não validado |
| G10 | Sim | [G10](../specifications/gates/G10.md) | knip | 8.10 | Pendente | Não validado |

`units = []`. Nenhuma unidade fictícia: o comando oficial termina `INCOMPLETO`, código 2, com as dez regras `NOT IMPLEMENTED` ([05 §5](05-executor-validation.md)).

## 3. Estados que o executor distingue

| Estado | Como se reconhece |
|---|---|
| Previsto | ID em `OFFICIAL_RULES` (G1..G10) — fixo no código, independente do catálogo |
| Registrado | Entrada em `registry.rules` |
| Implementado | `status: 'implemented'` **e** ≥ 1 unidade alimentando a regra (coerência validada) |
| Executado | Unidade rodou nesta execução (`Unidades executadas` no resumo) |
| Aprovado | Regra `PASS` nesta execução |
| Reprovado | Regra `FAIL` nesta execução |

## 4. Mecanismos existentes avaliados e não integrados

| Mecanismo | Comando | Diretório | Dependências | Exit codes | Integração |
|---|---|---|---|---|---|
| Verificação de tipos | `tsc --noEmit` | `api/`, `web/` | `typescript` em cada `node_modules` | 0 ok, ≠ 0 com erros | **Candidato a G1 (8.1)**; falta adaptador e decisão Q-03 (escopo fora de `src`) |
| Testes unitários | `vitest run` | `api/` | `vitest` | 0 ok, 1 falha | **Candidato a G3 (8.3)**; falta saída JSON e adaptador |
| Testes de integração | `vitest run --config vitest.integration.config.mts` | `api/` | banco `_test` | idem | Não é gate (fora dos critérios do brief) |
| Build do front | `vite build` | `web/` | `vite` | 0/1 | Não é gate (G1 cobre tipos) |
| `prisma validate` | `prisma validate` | `api/` | `prisma` | 0/1 | Não é gate obrigatório; candidato a regra própria (Passo 10) |
| Lint, depcruise, knip | — | — | não instalados | — | Instalação no Passo 8 |
| Caixa-preta | `npm test` | `blackbox/` | API no ar | — | Contrato do brief, não gate |
| `test:env`, `test:isolation`, `test:gates` | `npm run ...` | raiz | Docker (os dois primeiros) | 0/1/2 | Testes do harness, não gates |

Registrar `tsc` e `vitest` já no Passo 7 anteciparia o Passo 8 (adaptador, escopo e evidências por regra); por isso continuam fora do catálogo.

## 5. Validação do catálogo

`validateCatalog()` roda antes de qualquer execução (também em `--list`). Qualquer erro → `ERRO [catálogo]`, código 2, nada executado.

| Categoria | Exemplos detectados |
|---|---|
| `[omissão]` | Catálogo vazio; G1..G10 ausente (comparado com `OFFICIAL_RULES`, não com o que foi carregado) |
| `[configuração]` | ID duplicado ou fora do formato; campo desconhecido; especificação inexistente; regra referenciada inexistente; `tool` incompleta; script ausente; `cwd` inexistente ou fora da cópia; `requires` ausente; `args` não textuais ou marcador desconhecido; `exitCodes` sobrepostos; `timeoutMs` fora do intervalo; `parse` ausente |
| `[estado]` | `implemented` sem unidade; `pending` com unidade |

Ausência de implementação (`pending`), erro de configuração e omissão de regra têm mensagens e categorias diferentes.

## 6. Ordem

Regras: G1 < G2 < ... < G10 < B1 < B2 ... (ordem natural). Unidades: ordem do array. Lista final: regra, depois arquivo, depois detalhe; sem duplicatas.

## 7. Estado oficial no Passo 8 (2026-12-02)

As dez regras estão `implemented`, cada uma com unidade real. O estado do Passo 7 (§2) fica como histórico.

| Gate | Unidade(s) | Ferramenta | Implementação | Validação | Execução integral |
|---|---|---|---|---|---|
| G1 | `tsc-api`, `tsc-web` | typescript 5.9.3 (de cada app) | Implementado | 11 cenários, kit 2/2 | PASS |
| G2 | `eslint`, `config-eslint` | eslint 10.16.0 + typescript-eslint 8.74.0 | Implementado | 21, kit 3/3 | FAIL |
| G3 | `vitest-api` | vitest 5.0.3 | Implementado | 12, kit 1/1 | PASS |
| G4 | `depcruise`, `config-depcruise` | dependency-cruiser 18.9.0 | Implementado | 17, kit 2/2 | FAIL |
| G5 | `eslint`, `config-eslint` | eslint + `balcao/g5-env-access` | Implementado | 19, kit 2/2 | FAIL |
| G6 | `depcruise`, `config-depcruise` | dependency-cruiser | Implementado | 12, kit 2/2 | FAIL |
| G7 | `depcruise`, `config-depcruise` | dependency-cruiser | Implementado | 9, kit 1/1 | FAIL |
| G8 | `depcruise`, `config-depcruise` | dependency-cruiser | Implementado | 7, kit 1/1 | FAIL |
| G9 | `depcruise`, `config-depcruise` | dependency-cruiser | Implementado | 9, kit 2/2 | FAIL |
| G10 | `knip-api`, `knip-web`, `knip-tags` (Passo 15), `config-knip` | knip 6.50.0 | Implementado | 14, kit 3/3 | FAIL |

Ordem das unidades no catálogo: `tsc-api`, `tsc-web`, `eslint`, `config-eslint`, `vitest-api`, `depcruise`, `config-depcruise`, `knip-api`, `knip-web`, `knip-tags`, `config-knip`. **Passo 15:** `tsc-api`/`tsc-web` rodam `harness/gates/checks/tsc.mjs` (`tool.script` com `package: 'typescript'`, que mantém BLOCKED quando o TypeScript falta) e as 11 unidades estão congeladas em `REQUIRED_UNITS` (`harness/gates/lib/catalog.mjs`): remover ou alterar uma é erro de catálogo (código 2) — [ADR-018](../architecture/adr/ADR-018-validacao-adversarial-e-unidades-obrigatorias.md). Unidades de integridade (`config-*`) usam `tool.script` e o adaptador `adapters/config.mjs`: problema de configuração → ERROR das regras que alimentam.

## 8. Estado oficial no Passo 11 (2026-12-02)

Treze regras, todas `implemented`; o executor exige G1–G10 **e** B1–B3 (`REQUIRED_RULES`). Execução integral: APROVADO, código 0, 13 de 13 regras PASS (EVD-P11-201).

| Regra | Unidade(s) | Ferramenta | Implementação | Validação | Execução integral |
|---|---|---|---|---|---|
| G1–G10 | como no §7 | como no §7 | Implementado | `test:mandatory` 131/131, kit 19/19 | PASS (Passo 9 em diante) |
| B1 | `eslint`, `config-eslint` | eslint 10.16.0 + `balcao/b1-valor-de-instancia-fixo` | Implementado | 22 cenários, RuleTester 26, B1-COP-001, exemplos 2/2 | PASS |
| B2 | `depcruise`, `config-depcruise` | dependency-cruiser 18.9.0, `b2-*`, `'specify'` | Implementado | 20 cenários, B2-COP-001, exemplos 2/2 | PASS (após corrigir o worker) |
| B3 | `eslint`, `config-eslint` | eslint 10.16.0 + `balcao/b3-rede-fora-da-camada-api` | Implementado | 17 cenários, RuleTester 21, B3-COP-001, exemplos 2/2 | PASS (após corrigir a página de detalhe) |

Unidades (inalteradas em número, 10): `eslint` e `config-eslint` alimentam G2, G5, B1, B3; `depcruise` e `config-depcruise` alimentam G4, G6–G9, B2. Detalhe: [gates/custom](custom/01-custom-gates-overview.md).
