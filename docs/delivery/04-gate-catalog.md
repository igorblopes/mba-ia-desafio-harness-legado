# 04 — Catálogo consolidado de gates (G1–G10 e B1–B3)

> Passo 18, 2026-12-03, revisão `11c9c48`. Visão consolidada para avaliação. Fontes canônicas: a configuração executada ([`eslint.config.mjs`](../../eslint.config.mjs), [`.dependency-cruiser.cjs`](../../.dependency-cruiser.cjs), [`api/knip.json`](../../api/knip.json), [`web/knip.json`](../../web/knip.json), [`harness/gates/registry.mjs`](../../harness/gates/registry.mjs)) e as especificações em [specifications/gates/](../specifications/gates/README.md). Se este documento divergir delas, valem elas. Saída de `npm run gates -- --list` em EVD-P18-021.

## 1. Regras

| Regra | Propriedade protegida (texto oficial ou especificação) | Ferramenta e unidade(s) | Escopo efetivo | Exceção autorizada | Validação |
|---|---|---|---|---|---|
| G1 | Zero erro de tipo em `api/` e `web/` | TypeScript 5.9.3 · `tsc-api`, `tsc-web` (`harness/gates/checks/tsc.mjs`, 2ª passada para `.d.ts` próprios) | `api/tsconfig.json` e `web/tsconfig.json` (todo `src/`, testes, `prisma/`) | — | kit 2/2; 11 cenários `test:mandatory`; adversarial |
| G2 | Lint sem erro nem warning; acusa variável/import sem uso e `any` explícito | ESLint 10.16.0 + typescript-eslint 8.74.0 · `eslint`, `config-eslint` | `api/**` e `web/**` em `.ts,.tsx,.mts,.cts,.js,.jsx,.mjs,.cjs`; `--max-warnings 0`; diretivas inline desligadas | Só `api/dist/**` e `web/dist/**` (build) | kit 3/3; 21 cenários |
| G3 | Unitários da API (`api/src/**/*.test.ts`) rodam e passam | Vitest 5.0.3 · `vitest-api` (`--allowOnly=false`, `--passWithNoTests=false`) | `api/vitest.config.mts` | — | kit 1/1; 12 cenários. Limitação: `it.fails` passa (Q-P15-01) |
| G4 | `api/src/http/` não importa `@prisma/client` nem `api/src/repositories/` | dependency-cruiser 18.9.0 · `depcruise` (`g4-http-sem-dados`), `config-depcruise` | grafo de `api` e `web`; `node_modules` só não é seguido | — | kit 2/2; 17 cenários |
| G5 | `process.env` só em `api/src/config/`; `import.meta.env` só em `web/src/config/` | ESLint, regra local `balcao/g5-env-access` (opção `allow`) | `api/src/**`, `web/src/**` (todas as extensões); acesso indireto e desestruturação | `api/src/config/`, `web/src/config/` (definem a regra) | kit 2/2; 19 cenários |
| G6 | `api/src/services/` não importa `express`, `multer` nem `api/src/http/`, inclusive só tipo | dependency-cruiser · `g6-servicos-sem-http` com `tsPreCompilationDeps: 'specify'` | idem G4 | — | kit 2/2; 12 cenários |
| G7 | `openai` só em `api/src/integrations/` | dependency-cruiser · `g7-openai-isolado` | idem | `api/src/integrations/` (define a regra) | kit 1/1; 9 cenários |
| G8 | Nada em `web/` importa `api/`, inclusive só tipo | dependency-cruiser · `g8-front-sem-api` | idem | — | kit 1/1; 7 cenários |
| G9 | Nenhum import circular em `api/src/` e `web/src/` | dependency-cruiser · `g9-sem-ciclos` | idem | — | kit 2/2; 9 cenários |
| G10 | Nenhum arquivo, export (inclusive tipo) ou dependência sem uso em `api/` e `web/` | knip 6.50.0 · `knip-api`, `knip-web`, `knip-tags`, `config-knip` | `project` = todo `.ts/.tsx/.mts/.cts` da app + `src/**` em JS; `entry` = `main.ts`, `triage-worker.ts`, `prisma/seed.ts` (API) e `main.tsx` (front); `--no-gitignore`; tags `@public`/`@beta`/`@alias` não escondem export | — | kit 3/3; 14 cenários |
| B1 | Nenhum endereço, porta, URL de banco ou pasta de dados fixo fora de `config/` | ESLint, regra local `balcao/b1-valor-de-instancia-fixo` · `eslint`, `config-eslint` | `api/src/**`, `web/src/**` | `api/src/config/`, `web/src/config/` | 22 cenários; RuleTester 26; exemplos 2/2 |
| B2 | Banco só em `api/src/repositories/`; repositório concreto só em `api/src/composition.ts` e nas entradas de `api/src/jobs/` | dependency-cruiser · `b2-prisma-fora-dos-repositorios`, `b2-repositorio-concreto-fora-da-composicao`, `b2-conexao-fora-dos-repositorios` | grafo da API | as próprias pastas que definem a regra | 20 cenários; exemplos 2/2. Limitação: `import()` com especificador calculado |
| B3 | Rede, sessão e `API_URL` do front só em `web/src/api/` | ESLint, regra local `balcao/b3-rede-fora-da-camada-api` | `web/src/**` | `web/src/api/`, `web/src/config/` (definição da URL) | 17 cenários; RuleTester 21; exemplos 2/2 |

Totais da bateria do Passo 17 (sobre a mesma configuração): `test:mandatory` 131/131, `test:custom` 68/68, `test:adversarial` 72/72, kit 19/19, exemplos 6/6. Nenhuma configuração de gate foi alterada no Passo 18.

## 2. Relação entre as regras próprias e G1–G10

| Regra própria | Gap de origem | Proteção adicional |
|---|---|---|
| B1 | GAP do isolamento: valores de instância fixos (pista do enunciado "procure endereço fixo dos dois lados") | G5 barra só a leitura do ambiente; B1 barra o literal fixo que faria duas cópias se cruzarem |
| B2 | VIO-041 (worker com `PrismaClient`) e o padrão de composição do Passo 9 | G4 cobre só `http/`; B2 cobre serviços, jobs e qualquer pasta nova |
| B3 | VIO-047 (página com `fetch` e token) | Nenhuma regra oficial olha rede e sessão no front |

Seleção, alternativas rejeitadas e custo: [gap-analysis/12](../gap-analysis/12-selected-custom-gates.md), [gap-analysis/13](../gap-analysis/13-rejected-and-deferred-candidates.md).

## 3. Exceções e exclusões

- Nenhum `ignores` de código-fonte no ESLint (só `dist/`), nenhum `exclude` no dependency-cruiser (só `doNotFollow` de `node_modules`), nenhum `ignore` no knip.
- Os controles `config-eslint`, `config-depcruise` e `config-knip` conferem, a cada execução, que essas condições valem, que as regras estão em `error` e que canários plantados são detectados; qualquer desvio dá `ERROR`, código 2 (INC-003).
- Diretivas `eslint-disable` não têm efeito (`linterOptions.noInlineConfig`), e `@ts-ignore`/`@ts-expect-error`/`@ts-nocheck` são barradas pela G2.

## 4. Mapa das ferramentas

| Ferramenta | Regras | Tipo | Arquivo de configuração | Integração no executor |
|---|---|---|---|---|
| TypeScript 5.9.3 (de cada app) | G1 | Verificação de tipos | `api/tsconfig.json`, `web/tsconfig.json` | `tool.script` com `package: 'typescript'` (BLOCKED se faltar) |
| ESLint 10.16.0 + typescript-eslint 8.74.0 + plugin `harness/gates/eslint-plugin-balcao` | G2, G5, B1, B3 | Estática (AST) | `eslint.config.mjs` | saída JSON → `harness/gates/adapters/eslint.mjs` |
| Vitest 5.0.3 | G3 | Teste comportamental | `api/vitest.config.mts` | saída JSON |
| dependency-cruiser 18.9.0 | G4, G6–G9, B2 | Grafo de dependências | `.dependency-cruiser.cjs` | `harness/gates/checks/depcruise.mjs` → `adapters/depcruise.mjs` |
| knip 6.50.0 | G10 | Uso de arquivos, exports e dependências | `api/knip.json`, `web/knip.json` | saída JSON; `knip-tags.mjs` complementa |
| `harness/gates/checks/config-integrity.mjs` | todas | Script próprio (integridade) | — | unidades `config-*`, obrigatórias (`REQUIRED_UNITS`) |

As ferramentas vêm só do `node_modules` da cópia, executadas pelo Node do executor (sem `npx`, sem `PATH`, sem shell). Ferramenta ausente → `BLOCKED`, código 2.

## 5. Limitações

[gates/mandatory/09](../gates/mandatory/09-known-limitations.md), [gates/custom/07](../gates/custom/07-known-limitations.md), [adversarial-validation/08](../adversarial-validation/08-limites-e-riscos-residuais.md). Principais: gates estruturais, não semânticos; `it.fails` (G3); especificador de import calculado (B2); `NODE_OPTIONS` no ambiente do executor; `blackbox/` fora de qualquer gate (GAP-030).
