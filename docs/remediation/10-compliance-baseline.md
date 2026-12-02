# 10 — Baseline de Conformidade (Passo 9)

| Referência | Finalidade | Onde |
|---|---|---|
| Baseline do Passo 4 | Estado original antes do harness | `docs/baseline/` (não alterada) |
| Checkpoint do Passo 8 | Gates implementados, código não conforme (55 linhas) | `282a4bf`, `docs/gates/mandatory/` |
| **Baseline de conformidade do Passo 9** | Código conforme a G1–G10, gates efetivos | este documento |

| Item | Valor |
|---|---|
| Revisão candidata | `282a4bf` + alterações do Passo 9 (entregues sem commit; o hash final será o do commit do Igor) |
| G1–G10 | 10/10 PASS, 0 linhas, código 0 |
| Ferramentas | tsc 5.9.3, ESLint 10.16.0, typescript-eslint 8.74.0, Vitest 5.0.3, dependency-cruiser 18.9.0, knip 6.50.0; Node 22.23.5, npm 10.9.9 |
| Configurações | `eslint.config.mjs`, `.dependency-cruiser.cjs`, `api/knip.json`, `web/knip.json`, `api/tsconfig.json`, `web/tsconfig.json`, `api/vitest.config.mts` — iguais às do Passo 8 |
| Kit | 19/19 barradas, linha de base verde |
| Funcional | caixa-preta 51/51; contrato antigo × novo idêntico; front 7/7 |
| Regressão | unitários 52/52; integração 7/7; `test:gates` 77/77; `test:mandatory` 131/131; `test:env` 29/29 |
| Isolamento | `test:isolation` 25 OK + 1 N/A; cópias A/B nos gates |
| Manifests/lockfiles | `api` e `web`: só remoção de `lodash`/`axios`; raiz e `blackbox` idênticos (hashes em EVD-P9-000) |
| Violações corrigidas | 37 IDs ([02](02-violations-backlog.md)) |
| Limitações | Linux apenas (Q-27/Q-41); modo `openai` sem teste; L-G3-01 (`it.skip`) |
| Riscos residuais | R-41, R-68, R-69, R-70, R-71 ([11](11-residual-risks-and-gaps.md)) |

Uso: ponto de partida dos Passos 10 e 11 (regras próprias). Qualquer linha nova em `npm run gates` a partir daqui é regressão.
