# 10 — Seleção de Ferramentas

> Decisão: [ADR-010](adr/ADR-010-selecao-de-ferramentas-de-gate.md). Arquitetura dos gates: [09](09-gates-architecture.md).
> Critério central: **comportamento verificável** da regra (inclusive imports só de tipo e arquivos novos não importados), saída estruturada, nenhuma supressão possível e nenhuma alteração no comportamento do sistema. Nenhuma ferramenta foi instalada.

## 1. Fontes consultadas (Passo 3)

| Ferramenta | Documentação consultada | Fatos usados |
|---|---|---|
| dependency-cruiser | `github.com/sverweij/dependency-cruiser` — `doc/rules-reference.md`, `doc/options-reference.md`, `doc/cli.md` | `dependencyTypes` inclui `type-only` (só reconhecido quando `tsPreCompilationDeps` não é `false`), `type-import` (para `import('x').T`), `dynamic-import`, `require`; regra `circular` com `viaOnly`/`viaNot`; `couldNotResolve`; saída `-T json`; o reporter `err` sai com o número de violações de severidade `error`; versões publicadas até a série 18.x |
| knip | `knip.dev` — páginas *CLI*, *Configuration*, *Reporters*, *Rules & Filters* | `--directory`, `--reporter json`, `--include`/regras por tipo (`files`, `dependencies`, `unlisted`, `exports`, `types`, `nsExports`…); códigos 0 (sem problemas), 1 (problemas), 2 (erro); `ignoreExportsUsedInFile` desligado por padrão; workspaces; série 6 |
| ESLint | `eslint.org/docs/latest/use/configure/configuration-files`, `…/rules` | `linterOptions.noInlineConfig` ignora todo comentário de configuração; `linterOptions.reportUnusedDisableDirectives`; flat config; `--max-warnings`; formatter `json`; documentação "latest" na série 10 |
| typescript-eslint | `typescript-eslint.io/rules` | `no-explicit-any`, `no-unused-vars`, `ban-ts-comment`; parser com suporte a TSX |
| TypeScript | já no projeto (`typescript@5.9`, api e web) | `tsc --noEmit`, `--pretty false` |
| Vitest | já no projeto (`vitest@5`, api) | reporter `json` com `--outputFile` |

As versões exatas serão fixadas no `package-lock.json` da raiz no Passo 7 (configuração base), conferindo compatibilidade com Node 22.12 e TypeScript 5.9. Fatos ainda **não verificados por execução** estão marcados em §4.

## 2. Matriz de decisão

Escala: ●●● atende bem · ●● atende com cuidado · ● fraco · — não atende.

### 2.1 G1 (tipos)

| Critério | `tsc --noEmit` (já instalado) | `vue-tsc`/outros | Build do Vite |
|---|---|---|---|
| Fidelidade à regra | ●●● é o próprio type checker | não se aplica | — (esbuild não checa tipos) |
| Arquivo novo não importado | ●●● via `include` | | |
| Saída por arquivo | ●●● | | |
| **Escolha** | **`tsc`** | | |

### 2.2 G2 e G5 (lint e ambiente)

| Critério | ESLint 9/10 + typescript-eslint | Biome | oxlint |
|---|---|---|---|
| `no-unused-vars`, `no-explicit-any` | ●●● | ●●● | ●●● |
| Bloquear supressões | ●●● `noInlineConfig` | ● (`biome-ignore` só restringível) | ● |
| Regra AST própria (G5 com aliases/desestruturação) | ●●● plugin local | ● (plugins GritQL ainda limitados) | ● |
| Saída JSON | ●●● | ●●● | ●● |
| Maturidade/doc | ●●● | ●● | ●● |
| Desempenho | ●● | ●●● | ●●● |
| **Escolha** | **ESLint + typescript-eslint + regra local `balcao/g5-env-access`** | | |

Alternativa considerada para G5: `no-restricted-syntax`/`no-restricted-properties` com overrides por pasta. Descartada como mecanismo principal porque não cobre desestruturação de `process`, alias e `globalThis.process` sem seletores frágeis; pode ser usada como reforço.

### 2.3 G3 (testes)

| Critério | Vitest (já no projeto) |
|---|---|
| Fidelidade | ●●● é o runner atual |
| Arquivo novo descoberto | ●●● `include: ['src/**/*.test.ts']` |
| Saída por arquivo | ●●● JSON |
| **Escolha** | **Vitest** (sem nova ferramenta) |

### 2.4 G4, G6, G7, G8, G9 (fronteiras e ciclos)

| Critério | dependency-cruiser | ESLint `import/no-restricted-paths` + `import/no-cycle` | madge | Semgrep | Regra AST própria |
|---|---|---|---|---|---|
| Imports só de tipo | ●●● `type-only` | ●● (depende do resolver) | ● | ●● | ●●● |
| `import()` dinâmico, `require`, re-export | ●●● | ●● | ●● | ●● | ●●● (trabalho) |
| `import('x').T` em tipo | ●● `type-import` (a verificar no Passo 8) | ● | — | ●● | ●●● |
| Ciclos com arquivos não alcançáveis | ●●● (cruza pastas inteiras) | ●● | ●●● | — | ● |
| Pacote vs arquivo (`@prisma/client/…`) | ●●● `path`/`dependencyTypes` | ●● | ● | ●● | ●● |
| Saída estruturada | ●●● JSON | ●●● | ●● | ●●● | ●●● |
| Uma só ferramenta para 5 regras | ●●● | ●● | — | ●● | ● |
| Custo de instalação | ●● (pacote npm) | ●● | ●● | ● (binário Python) | ●●● |
| **Escolha** | **dependency-cruiser** | | | | |

### 2.5 G10 (sem uso)

| Critério | knip | ts-prune / ts-unused-exports | depcheck | Regra própria |
|---|---|---|---|---|
| Arquivo sem uso | ●●● | — | — | ●● |
| Export (e tipo) sem uso | ●●● | ●● (só exports) | — | ●● |
| Dependência sem uso **no manifesto, sem instalar** | ●●● lê `package.json` | — | ●● | ●● |
| Monorepo (`api`, `web`) | ●●● workspaces | ● | ● | ● |
| JSON | ●●● | ● | ●● | ●●● |
| **Escolha** | **knip** | | | |

## 3. Ferramentas descartadas e motivo

| Ferramenta | Motivo |
|---|---|
| Semgrep | Dependência fora do ecossistema Node (binário Python); sobreposição com depcruise/ESLint |
| Husky / lint-staged | `core.hooksPath` com hook versionado resolve sem dependência e funciona em worktrees ([ADR-011](adr/ADR-011-hook-pre-commit.md)) |
| Nx/Turborepo | Fora do escopo; não há pipeline de build |
| madge | Só ciclos; depcruise já cobre |
| Biome | Supressões não bloqueáveis por configuração; regra G5 exigiria plugin |

## 4. Fatos a confirmar por execução (Passo 4/8)

| ID | Fato | Como confirmar | Se falhar |
|---|---|---|---|
| TV-01 | depcruise marca `import type` e `import { type X }` como `type-only` com `tsPreCompilationDeps: true` | Kit G06-a + bateria | Regra AST própria para tipo |
| TV-02 | depcruise resolve `@types/express` vs `express` (import de tipo de `express` sai como dependência de `express`) | Bateria G6 | Ajustar `path` para `(@types/)?express` |
| TV-03 | depcruise detecta `typeof import('express')` (Q-37) | Bateria | Regra ESLint para `TSImportType` |
| TV-04 | knip acusa dependência adicionada só ao `package.json` sem `node_modules` | Kit G10-b | Adaptador lê o manifesto |
| TV-05 | knip acusa arquivo novo não importado em pasta fixa | Kit G10-a | Ajustar `project` |
| TV-06 | `noInlineConfig` + `reportUnusedDisableDirectives` geram falha (não só aviso) | Bateria de supressão | `--max-warnings 0` |
| TV-07 | Vitest JSON identifica o arquivo quando o erro ocorre no carregamento do módulo | Bateria G3 | Adaptador lê `testResults[].name` + status |
| TV-08 | Tempos dentro das metas QA-08/QA-09 | Medição | Ajustar perfil do hook |

## 5. Onde ficam

Todas as ferramentas de gate ficam em `devDependencies` do `package.json` da **raiz** (um lockfile só para elas), sem tocar os manifestos de `api/`/`web/` além do necessário para G10 (Passo 9). Configurações conforme CMP-33 em [03](03-architecture-to-be.md): `eslint.config.mjs` e `.dependency-cruiser.cjs` na raiz, `api/knip.json` e `web/knip.json`.
