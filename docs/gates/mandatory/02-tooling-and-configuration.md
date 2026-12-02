# 02 — Ferramentas e Configuração

> Decisão de ferramentas: [ADR-010](../../architecture/adr/ADR-010-selecao-de-ferramentas-de-gate.md) (atualizada no Passo 8). Contrato das unidades: [gates/02](../02-gate-execution-contract.md).

## 1. Ferramentas

| Ferramenta | Versão | Onde está declarada | Gates | Situação |
|---|---|---|---|---|
| TypeScript (`tsc`) | 5.9.3 | `api/package.json`, `web/package.json` (já existiam) | G1 | Reaproveitada, sem mudança |
| Vitest | 5.0.3 | `api/package.json` (já existia) | G3 | Reaproveitada, sem mudança |
| ESLint | 10.16.0 | `package.json` da raiz (devDependency nova, versão exata) | G2, G5 | Adicionada |
| typescript-eslint | 8.74.0 | raiz (nova) | G2, G5 (parser) | Adicionada |
| dependency-cruiser | 18.9.0 | raiz (nova) | G4, G6–G9 | Adicionada |
| knip | 6.50.0 | raiz (nova) | G10 | Adicionada |
| typescript | 5.9.3 | raiz (nova; a mesma das apps) | parser do typescript-eslint, dependency-cruiser e knip na raiz | Adicionada |

As ferramentas novas ficam na **raiz** porque analisam `api/` e `web/` juntas (uma configuração, uma execução). Foram adicionadas a um `package.json` da raiz que já existia (Passo 5) e ganharam um `package-lock.json` próprio; `api/package-lock.json` e `web/package-lock.json` **não mudaram** (hashes conferidos, [08](08-copy-isolation-evidence.md)). O `npm run up` já instala a raiz quando existe lockfile na raiz (`harness/env/lib/install.mjs`), então nenhuma instrução nova de instalação foi necessária.

Nenhuma ferramenta foi substituída em relação ao planejado no Passo 3. As confirmações TV-* pendentes de ADR-010 foram feitas por execução (ver ADR-010, atualização do Passo 8).

## 2. Configurações

| Arquivo | Novo/alterado | Gates | Papel |
|---|---|---|---|
| `eslint.config.mjs` | Novo | G2, G5 | Flat config única para `api/` e `web/` |
| `harness/gates/eslint-plugin-balcao/index.mjs` | Novo | G5 | Regra local `g5-env-access` (AST + escopo) |
| `.dependency-cruiser.cjs` | Novo | G4, G6–G9 | Cinco regras `forbidden`, severity `error` |
| `api/knip.json`, `web/knip.json` | Novos | G10 | Só `entry` e `project` |
| `api/tsconfig.json`, `web/tsconfig.json` | **Sem alteração** | G1 | Configuração das próprias apps |
| `api/vitest.config.mts` | **Sem alteração** | G3 | Configuração dos unitários |
| `harness/gates/registry.mjs` | Alterado | todos | 10 regras `implemented`, 10 unidades |
| `harness/gates/adapters/*.mjs` | Novos | todos | Conversão das saídas + cobertura de escopo |
| `harness/gates/checks/depcruise.mjs` | Novo | G4, G6–G9 | Invólucro: código 0/1/2 coerente com o relatório JSON |
| `harness/gates/checks/config-integrity.mjs` | Novo | todos exceto G1/G3 | Integridade das configurações + canários |

### 2.1 `eslint.config.mjs`

| Bloco | Conteúdo | Por quê |
|---|---|---|
| `balcao/gerados` | `ignores: api/dist/**, web/dist/**` | Únicas exclusões: saídas de build geradas |
| `balcao/supressoes` | `noInlineConfig: true`, `reportUnusedDisableDirectives: error`, `reportUnusedInlineConfigs: error` | `eslint-disable` não esconde violação |
| `balcao/g2-lint` | `api/**`, `web/**` (`ts,tsx,mts,cts`); `tseslint.configs.recommended`; `no-unused-vars` (`vars: all`, `args: after-used`, `caughtErrors: all`, `ignoreRestSiblings: false`); `no-explicit-any` (`fixToUnknown: false`, `ignoreRestArgs: false`); `ban-ts-comment` (ignore, nocheck, expect-error proibidos) | G2 |
| `balcao/g5-api` | `api/src/**`: `balcao/g5-env-access` com `target: process.env`, `allow: api/src/config` | G5 API |
| `balcao/g5-web` | `web/src/**`: `target: import.meta.env`, `allow: web/src/config` | G5 front |

Execução: `--max-warnings 0` (qualquer warning reprova) e `--format json` para o adaptador.

### 2.2 `.dependency-cruiser.cjs`

| Regra | `from` | `to` |
|---|---|---|
| `g4-http-sem-dados` | `^api/src/http/` | `^api/src/repositories/`, `@prisma/client`/`.prisma/client` (em `node_modules` ou não resolvido) |
| `g6-servicos-sem-http` | `^api/src/services/` | `^api/src/http/`, `express`, `multer`, `@types/express`, `@types/multer` |
| `g7-openai-isolado` | `pathNot: ^api/src/integrations/` | `openai` |
| `g8-front-sem-api` | `^web/` | `^api/` |
| `g9-sem-ciclos` | `^(api\|web)/src/` | `circular: true` |

Opções: `tsPreCompilationDeps: true` (imports só de tipo e tipos por `import()` entram no grafo); `doNotFollow: node_modules` (pacotes viram destino, não origem). **Proibido** pela verificação de integridade: `exclude`, `includeOnly`, `focus`, `reaches`, `highlight`, `knownViolations`, `collapse`, `moduleSystems`, `doNotFollow` alcançando `src`, filtros `dependencyTypes`/`dependencyTypesNot` nas regras e severidade diferente de `error`. O motivo do veto a `exclude` é a ocorrência real OC-P8-04 (ver [10](10-mandatory-gates-summary.md)).

### 2.3 `knip.json`

| App | `entry` | `project` |
|---|---|---|
| api | `src/main.ts`, `src/jobs/triage-worker.ts`, `prisma/seed.ts` | `src/**`, `prisma/**`, `test/**` |
| web | `src/main.tsx` | `src/**` |

Os plugins do knip acrescentam as entradas implícitas (testes do Vitest, `vite.config.ts`, scripts do `package.json`). A integridade aceita **somente** as chaves `$schema`, `entry` e `project`, recusa padrões negados (`!…`), configurações paralelas (`.knip.json`, `knip.ts`…) e a chave `knip` no `package.json`.

## 3. Unidades de integridade

| Unidade | Confere | Canário |
|---|---|---|
| `config-eslint` | Cada arquivo-sonda de `api/src`, `web/src`, `api/prisma`, `api/test` não é ignorado; regras G2/G5 em severidade 2 com as opções exigidas; `noInlineConfig`; nenhum `*IgnorePattern`; nenhuma config ESLint paralela em `api/`, `web/`, `api/src`, `web/src` | `lintText` com `any`, variável sem uso, `@ts-ignore`, `process.env` e `import.meta.env` fora e dentro de `config/` |
| `config-depcruise` | Opções proibidas; cada regra g4..g9 presente, `error`, sem filtro de tipo de dependência; `tsPreCompilationDeps: true` | Mini-projeto em `{tmp}/canario-depcruise` com uma violação de cada regra, analisado com a **mesma** configuração e o mesmo binário |
| `config-knip` | Chaves permitidas, `project` cobrindo `src` (e `prisma`, `test` na API), sem negações, sem configs paralelas | Por app, cópia de `package.json` + `knip.json` reais em `{tmp}/canario-knip/<app>` com arquivo órfão, export e tipo sem uso e dependência sem uso; mesmos argumentos da unidade real |

Problema encontrado → a unidade sai com relatório `{checked, problems}` e o adaptador `config.mjs` transforma em **ERROR** das regras afetadas.

## 4. Dependências entre as configurações

- G2 e G5 compartilham `eslint.config.mjs` e a mesma execução; um erro operacional do ESLint deixa **as duas** em ERROR (nunca uma aprovada com a outra sem verificar).
- G4, G6, G7, G8 e G9 compartilham `.dependency-cruiser.cjs`; o canário verifica cada uma separadamente.
- G1 e G2 se complementam: comentários `@ts-*` que esconderiam erro de tipo são barrados pela G2.
