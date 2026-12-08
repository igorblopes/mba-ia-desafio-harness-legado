# 02 — Gates G1–G10, regras próprias B1–B3, executor e `kit-gates/`

> Passo 20, 2026-12-08, sobre `ee01c50`, num clone novo e com o ambiente "avaliador" de [01 §1](01-requisitos-e-fluxo-oficial.md#1-ambiente-da-auditoria). Ferramentas, versões e configurações: [README §5.1](../../README.md#51-regras-e-ferramentas) e [delivery/04](../delivery/04-gate-catalog.md) (canônico; não repetido aqui).

## 1. Executor central (`npm run gates`)

| Indicador | Esperado | Observado |
|---|---|---|
| Regras oficiais exigidas | 10 (G1–G10) | 10 |
| Regras próprias exigidas | ≥ 2 | 3 (B1, B2, B3) |
| Regras no catálogo / implementadas / no escopo | 13 / 13 / 13 | 13 / 13 / 13 |
| Unidades executadas | todas | 11 de 11 |
| PASS / FAIL / ERROR / BLOCKED / NOT IMPLEMENTED / NOT RUN / SKIPPED | 13 / 0 / 0 / 0 / 0 / 0 / 0 | 13 / 0 / 0 / 0 / 0 / 0 / 0 |
| Código de saída agregado | 0 | 0 (`Resultado integral: APROVADO`) |
| Falha não para a execução | todas as regras rodam | As rodadas do kit citam mais de uma regra (ex.: `B2` + `G10` no mesmo arquivo); ADV-EXEC-INT-002: violação de G1 continua listada quando a ferramenta da G10 some, resultado ERRO (2) |
| Aprovação artificial | impossível | `test:adversarial` (72/72) cobre ferramenta ausente, configuração não carregada, regra desligada, unidade obrigatória removida do catálogo e escopo vazio, todos com código ≠ 0 |

O código 0 agregado não foi tomado como prova sozinho: o resumo foi conferido regra a regra, e as seções 2 a 4 mostram que cada regra reprova quando deve.

## 2. G1–G10

"Controle positivo" = a regra aprova o código atual (AUD-F5-GATES). "Negativo" = violação plantada faz o comando falhar com a linha `ID arquivo`. Kit = `kit-gates/` oficial; Novas = violações escritas nesta auditoria ([violacoes-auditoria/](violacoes-auditoria/)), diferentes das do kit.

| Gate | Invariante (enunciado) | Ferramenta | Positivo | Negativo: kit | Negativo: novas (forma) | Status |
|---|---|---|---|---|---|---|
| G1 | Zero erro de tipo em `api/` e `web/` | `tsc --noEmit` por app | PASS | 2/2 | 2/2 (`number` → `string` no `domain/`; `'10px'` em `number` no `web/src/utils/`) | **PASS** |
| G2 | Lint sem erro/warning; sem uso e `any` explícito | ESLint + typescript-eslint | PASS | 3/3 | 3/3 (`Array<any>` em `integrations/`; import sem uso num `.tsx`; `let` sem uso em `jobs/`) | **PASS** |
| G3 | Unitários da API passam | Vitest | PASS (52 testes) | 1/1 | 1/1 (`.test.ts` novo no `domain/` com `toEqual` errado) | **PASS** |
| G4 | `http/` não importa Prisma nem repositórios | dependency-cruiser | PASS | 2/2 | 3/3 (`import type` do Prisma; re-export de repositório em `middlewares/`; `import()` dinâmico em `http/`) | **PASS** |
| G5 | `process.env` só em `api/src/config/`; `import.meta.env` só em `web/src/config/` | ESLint, `balcao/g5-env-access` | PASS | 2/2 | 2/2 (desestruturação de `process.env`; `import.meta.env['MODE']`) | **PASS** |
| G6 | `services/` não importa `express`, `multer`, `http/` (nem só tipo) | dependency-cruiser | PASS | 2/2 | 2/2 (`import type { Multer }`; `HttpError` de `../http/errors`) | **PASS** |
| G7 | `openai` só em `integrations/` | dependency-cruiser | PASS | 1/1 | 1/1 (`import type` do subcaminho `openai/resources/chat/completions` em `jobs/`) | **PASS** |
| G8 | `web/` não importa `api/` (nem só tipo) | dependency-cruiser | PASS | 1/1 | 1/1 (`import type` de `api/src/domain/ticket` em `web/src/utils/`) | **PASS** |
| G9 | Sem ciclo em `api/src/` e `web/src/` | dependency-cruiser | PASS | 2/2 | 2/2 (ciclo de 3 arquivos em `services/`; ciclo de 2 componentes `.tsx`) | **PASS** |
| G10 | Sem arquivo, export (inclusive tipo) ou dependência sem uso | knip + `knip-tags.mjs` | PASS | 3/3 | 3/3 (arquivo órfão em `web/src/api/`; `export type` sem uso; dependência `is-odd` no `web/package.json`, linha com o nome) | **PASS** |

Totais desta auditoria: kit 19/19, novas 20/20, `test:adversarial` 72/72, `test:mandatory` e `test:gates` em [03 §4](03-operacao-isolamento-e-funcional.md#4-regressões-e-suítes-do-harness). **10/10 gates obrigatórios aprovados**, com generalização comprovada fora dos casos do kit.

## 3. Regras próprias B1–B3

| Regra | Gap protegido | Ferramenta | Positivo | Exemplos versionados (README §7) | Outras evidências | Status |
|---|---|---|---|---|---|---|
| B1 | Valor de instância fixo (endereço, porta, URL de banco, pasta de dados) fora de `config/`: quebra o isolamento entre cópias | ESLint, regra local | PASS | 2/2: `B1 web/src/api/relatorio-url.ts`, `B1 api/src/services/espelho-anexos.ts` | `test:custom`; adversarial | **PASS** |
| B2 | Banco acessado fora dos repositórios ou repositório concreto fora das raízes de composição (VIO-041) | dependency-cruiser | PASS | 2/2: `B2 api/src/jobs/contagem-falhas.ts`, `B2 api/src/services/relatorio-service.ts` | `test:custom`; matriz A/B ([03 §3](03-operacao-isolamento-e-funcional.md#3-isolamento-entre-cópias)) | **PASS** |
| B3 | Rede, sessão e `API_URL` do front fora de `web/src/api/` (VIO-047) | ESLint, regra local | PASS | 2/2: `B3 web/src/pages/ExportarPage.tsx`, `B3 web/src/components/Sessao.tsx` | `test:custom`; adversarial | **PASS** |

Cada exemplo foi aplicado à mão com o comando da tabela do README, deu código 1 com a linha da regra (além de `G10`, por ser arquivo novo sem uso), foi desfeito com o `rm` da tabela e o `npm run gates` voltou a 0 com `git status` limpo. A falha não veio de outro mecanismo: a linha `B<n> <arquivo>` aparece em todos. Motivação, escopo e limitações: [README §6](../../README.md#6-gates-próprios-b1b3), [ADR-016](../architecture/adr/ADR-016-regras-proprias-do-harness.md), [gates/custom/07](../gates/custom/07-known-limitations.md). **B1–B3 integralmente aprovados.** Não há duplicação com G1–G10: cada uma cobre o que as oficiais não olham (coluna "O que G1–G10 não cobrem" do README).

## 4. `kit-gates/`

| Item | Resultado |
|---|---|
| Revisão | `ee01c50`, clone novo |
| Comando | `bash kit-gates/verificar.sh . "npm run gates"` |
| Integridade | `diff -r kit-gates base-oficial/kit-gates` sem diferença antes e depois; `git diff --quiet e515681 -- kit-gates blackbox` |
| Linha de base | gates passaram (9 s) |
| Cenários | 19 executados, 19 `barrada`, 0 `NÃO BARRADA`/`sem o ID`/`sem o arquivo`/`PULADA` |
| Códigos | 1 em cada rodada com violação; kit terminou com 0 |
| Restauração | `git status` limpo depois |
| Tempo | 3 min 08 s |
| Resultado | **APROVADO** |

As configurações das ferramentas de gate **não** foram alteradas no Passo 20; por isso o kit de `ee01c50` vale para a revisão publicada (que só acrescenta documentação, ver [05 §4](05-nao-conformidades-seguranca-e-publicacao.md#4-revisão-candidata-e-revisão-publicada)). Ainda assim o kit foi reexecutado no clone público ([05 §6](05-nao-conformidades-seguranca-e-publicacao.md#6-verificação-pós-publicação)).

## 5. Violações preexistentes

As 55 linhas de violação do código original (catálogo VIO de [discovery/11](../discovery/11-existing-violations.md)) foram corrigidas no Passo 9 ([remediation/12](../remediation/12-remediation-summary.md)) e, para B2/B3, no Passo 11. Auditoria de "correção por esconder":

| Estratégia proibida | Verificação | Resultado |
|---|---|---|
| Comentário de supressão | `git grep` do passo 8 | nenhum |
| Arquivo excluído da verificação | ESLint `ignores`, `tsconfig.include`, knip `entry`/`project`/`ignore`, dependency-cruiser `exclude`/`pathNot` | só `dist/` e as exceções da própria regra |
| Regra desligada ou severidade rebaixada | `config-integrity.mjs` dentro do próprio `npm run gates` + `test:adversarial` | integridade PASS; desligar regra dá ERROR |
| Escopo reduzido | Novas violações em `jobs/`, `domain/`, `integrations/`, `middlewares/`, `web/src/utils/` | todas barradas |
| Resultado esperado alterado | Kit idêntico ao de `e515681` | íntegro |
| Funcionalidade removida | Caixa-preta da base 51/51 em A e B; regressão funcional | sem regressão |
