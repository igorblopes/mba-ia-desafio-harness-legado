# 05 — Independência entre cópias

> Passo 11. Teste automatizado: [`harness/gates/tests/custom-copies.test.mjs`](../../../harness/gates/tests/custom-copies.test.mjs) (parte de `npm run test:custom`). Evidência: `EVD-P11-110` e um log por execução em `copias/`.

## 1. Montagem

Duas cópias descartáveis da revisão candidata, como o avaliador faria: **A** = clone com as alterações não commitadas aplicadas; **B** = `git worktree add ../copia-b` a partir de A. Caminhos com espaço (`/tmp/gates proprias copias …/`). Cada cópia roda o **próprio** `harness/gates/run.mjs` (execução integral, sem `--only`), e as duas rodam **ao mesmo tempo**. O exemplo de violação versionado é aplicado numa só cópia, alternando A, B, A.

## 2. Resultado

| Cenário | Cópia A | Cópia B | Evidência | Status |
|---|---|---|---|---|
| Estado inicial (concorrente) | código 0; B1, B2, B3 PASS | código 0; B1, B2, B3 PASS; identidade e temporário diferentes de A | `01`, `02` | Aprovado |
| B1-COP-001: `B1-a` só em A | código 1: `G10 web/src/api/relatorio-url.ts`, `B1 web/src/api/relatorio-url.ts` | código 0, lista vazia, arquivo inexistente | `03`, `04` | Aprovado |
| Restauração B1 | código 0 | código 0 | `05`, `06` | Aprovado |
| B2-COP-001: `B2-a` só em B | código 0, lista vazia | código 1: `G10 api/src/jobs/contagem-falhas.ts`, `B2 api/src/jobs/contagem-falhas.ts` | `07`, `08` | Aprovado |
| Restauração B2 | código 0 | código 0 | `09`, `10` | Aprovado |
| B3-COP-001: `B3-a` só em A | código 1: `G10 web/src/pages/ExportarPage.tsx`, `B3 web/src/pages/ExportarPage.tsx` | código 0, lista vazia | `11`, `12` | Aprovado |
| Restauração B3 | código 0 | código 0 | `13`, `14` | Aprovado |
| `git status` das duas cópias depois de cada restauração | limpo | limpo | asserções do teste | Aprovado |

Total: 4/4 testes, 14 execuções do comando oficial (7 pares concorrentes).

## 3. Aplicação no ar nas duas cópias

Além dos gates, a aplicação foi subida com `npm run up` em duas cópias ao mesmo tempo (A = clone; B = worktree de A), com portas, banco e pasta de anexos próprios, para validar as correções de B2 e B3:

| Verificação | Cópia A | Cópia B |
|---|---|---|
| Caixa-preta (51) | 51/51 (EVD-P11-141) | 51/51 (EVD-P11-142; ver OC-P11-04) |
| Triagem (Fluxo 3) | `done` 1,1 s; `failed` 2,1 s (EVD-P11-B2-016) | `done` 1,5 s; `failed` 2,1 s (EVD-P11-B2-015) |
| Download no navegador | conteúdo igual; 401 tratado (EVD-P11-B3-010) | idem (EVD-P11-B3-013) |
| Hook de pre-commit ativo | sim | sim (a subida na worktree encontrou `core.hooksPath` já gravado; EVD-P11-140) |

## 4. Independência de runtime

Os gates não dependem do ambiente da aplicação: não leem `.env`, não abrem portas, não usam Docker nem banco. As cópias do teste não têm `api/.env` nem `.balcao/`; as dependências entram por hard link do `node_modules` da origem (os gates não escrevem nele).
