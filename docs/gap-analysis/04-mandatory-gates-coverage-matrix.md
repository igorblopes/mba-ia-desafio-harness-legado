# 04 — Matriz de Cobertura de G1–G10 (6.5)

> Definição de cada regra: `ENUNCIADO.md` §Requisitos 2. Implementação: [registry.mjs](../../harness/gates/registry.mjs) e configs. Evidência de cobertura: kit 19/19 (EVD-P10-002), `test:mandatory` 131/131 (EVD-P10-004), [mandatory/05](../gates/mandatory/05-generalization-evidence.md).

## 1. Matriz

| Gate | Propriedade protegida | Escopo real | Ferramenta | Cobertura comprovada | Limitação |
|---|---|---|---|---|---|
| G1 | Zero erro de tipo | arquivos incluídos pelos `tsconfig.json` de `api/` e `web/` | `tsc --noEmit` (5.9.3) | kit G01-a/b; G1-GEN (TSX, testes, argumento faltante...) | L-G1-01: `web/vite.config.ts`, `api/vitest*.mts` fora do tsconfig (cobertos pela G2) |
| G2 | Lint sem erro e sem warning; uso, `any` explícito | todo `.ts/.tsx/.mts/.cts` de `api/` e `web/` (exceto `dist/`) | ESLint 10.16 + typescript-eslint 8.74 | kit G02-a/b/c; supressões barradas | L-G2-01: só regras sintáticas (`any` **implícito** em `catch((err) => …)` passa — VIO-032 residual) |
| G3 | Unitários rodam e passam | `api/src/**/*.test.ts` | Vitest 5.0.3 | kit G03; `.only` barrado (`--allowOnly=false`) | L-G3-01: `it.skip`/`it.todo`/`describe.skip` aprovam |
| G4 | `http/` não importa `@prisma/client` nem `repositories/` | `api/src/http/**` | dependency-cruiser 18.9 | kit G04-a/b; reexport, `import()`, `require`, só tipo | L-DC-01: objeto de dados injetado sem import |
| G5 | `process.env` só em `api/src/config/`; `import.meta.env` só em `web/src/config/` | `api/src/**`, `web/src/**` | regra local `balcao/g5-env-access` | kit G05-a/b; desestruturação, `globalThis.process.env`, alias | L-G5-01: acesso totalmente dinâmico; leitura via biblioteca (`dotenv`) |
| G6 | Serviços sem `express`, `multer`, `api/src/http/` (inclusive tipo) | `api/src/services/**` | dependency-cruiser | kit G06-a/b; `@types/express`, subcaminhos | L-G6-01 (tipos globais `Express.*`), L-G6-02 (`express-serve-static-core`, Q-P8-03) |
| G7 | `openai` só em `api/src/integrations/` | tudo que é analisado em `api/`, `web/` | dependency-cruiser | kit G07; nome não resolvido no front | — |
| G8 | `web/` não importa `api/` (inclusive tipo) | `web/**` | dependency-cruiser | kit G08; só tipo, reexport, `import()` | L-G8-01: especificador **não resolvido** para `../api/...` não vira linha G8 (a G1 barra) |
| G9 | Sem ciclos | `api/src/**`, `web/src/**` (inclusive inalcançáveis, ciclos só de tipo) | dependency-cruiser | kit G09-a/b | — |
| G10 | Sem arquivo/export (inclusive tipo)/dependência sem uso | `api/`, `web/` (entradas: `main.ts`, `triage-worker.ts`, `seed.ts`, `main.tsx`) | knip 6.50 | kit G10-a/b/c | L-G10-02: uso por reflexão |

## 2. Abrangido × detectado × fora do escopo × deveria detectar

| Gate | Fora do escopo oficial (não é defeito) | Deveria detectar e não detecta (defeito de enforcement) | Tratamento |
|---|---|---|---|
| G1 | Erros de tipo em configs fora dos tsconfigs | — | Aceito (L-G1-01; G2 cobre o lint) |
| G2 | `any` implícito; regras com informação de tipo | — (o brief exige "`any` explícito") | CAND-09 (rejeitado, [13](13-rejected-and-deferred-candidates.md)) |
| G3 | — | **Possível**: teste pulado "não roda" — a letra "rodam e passam" admite as duas leituras (Q-P8-01) | **GAP-021 / CAND-04: correção da G3, não regra própria** (5.12) — decisão do Igor (Q-P10-02) |
| G4 | Acesso a dados fora de `http/` (worker, serviços, integrações) | — | **GAP-002 → B2** (propriedade diferente: encapsulamento da persistência em todo `api/src`) |
| G5 | Valor fixo que **dispensa** o ambiente (literal `http://localhost:4000` fora de `config/`) | — (a G5 proíbe ler o ambiente fora de `config/`, não proíbe ignorá-lo) | **GAP-001 → B1** |
| G6 | Tipos globais `Express.*` sem import | `express-serve-static-core` (Q-P8-03, hoje sem uso) | Correção da G6 se Q-P8-03 for aprovada; não é regra própria |
| G7 | — | — | — |
| G8 | Página do front que contorna a camada `web/src/api/` | L-G8-01 (diagnóstico cai na G1, não na G8) | CAND-10: melhoria da G8 no Passo 15; **B3** para a fronteira interna do front |
| G9 | — | — | — |
| G10 | — | — | — |

**Defeitos de enforcement (6.5, última categoria)** — registrados separadamente, **não** contados como regras próprias: D-01 (G3, `skip`/`todo`, condicionado a Q-P8-01), D-02 (G8, especificador não resolvido, só diagnóstico), D-03 (G6, `express-serve-static-core`, condicionado a Q-P8-03). Nenhum deles faz um gate passar com uma violação que o kit ou o avaliador planta hoje.
