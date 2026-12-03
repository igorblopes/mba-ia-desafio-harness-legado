# 07 — Kit oficial, regressões e baseline de robustez

> Passo 15. Entregáveis 14 (kit) e 16 (baseline de robustez do enforcement). Não substitui as baselines anteriores ([baseline](../baseline/13-baseline-summary.md), [gates/mandatory/10](../gates/mandatory/10-mandatory-gates-summary.md)). Índice: [README](README.md).

## 1. Kit oficial

O kit não foi modificado: os 45 arquivos de `kit-gates/` têm o mesmo SHA-256 antes (EVD-P15-000) e depois (EVD-P15-060). Como o kit exige `git status` limpo e a entrega é sem commit, ele rodou numa cópia candidata (clone de `086a3fe` + as alterações do passo commitadas só na cópia, `node_modules` por hard link), como nos passos anteriores.

| Rodada | Revisão | Linha de base | Resultado | `git status` depois |
|---|---|---|---|---|
| Antes (EVD-P15-002) | `086a3fe` | gates passaram | 19/19 `barrada`, código 0 | limpo |
| Depois das mudanças de configuração (EVD-P15-060) | candidata `086a3fe` + Passo 15 | gates passaram (11 s) | **19/19 `barrada`**, código 0 (190 s) | limpo |
| `npm run gates:exemplos` (exemplos de B1–B3 julgados pelo kit) | candidata | — | 6/6 `barrada` | limpo |

## 2. Regressões

| Verificação | Resultado | Evidência |
|---|---|---|
| `npm run gates` integral (código real) | APROVADO, 13/13, 11 unidades; 9,1–9,7 s em 3 rodadas (antes ~10 s) | EVD-P15-060 |
| `npm run test:gates` | 80/80 (79 + EXEC-033) | EVD-P15-050 |
| `npm run test:mandatory` | 131/131 | EVD-P15-050 |
| `npm run test:custom` | 66/68 na 1ª rodada; os 2 corrigidos e reexecutados: 68/68 (abaixo) | EVD-P15-050 |
| `npm run test:adversarial` | 67/72 na rodada completa depois das correções; os 5 corrigidos (defeitos do cenário TDD-03..06) e reexecutados: 72/72 | EVD-P15-020, EVD-P15-021 |
| Unitários da API (`npm test` em `api/`) | 52/52 | EVD-P15-050 |
| `check-docs` | 0 problemas, `AGENTS.md` 52 linhas | — |
| `test:env`, `test:isolation` | Não rodados: nada em `harness/env/` mudou (precisam do ambiente no ar; ficam para o Passo 16) | — |

Os dois testes de `test:custom` que falharam eram **testes antigos** que dependiam do comportamento corrigido:

| Teste | Causa | Ajuste |
|---|---|---|
| B3-ERR-003 | Edição casava o texto exato da lista de extensões do bloco da B3, que o Passo 15 ampliou (mesmo padrão de INC-006; TDD-07) | Edição por padrão do bloco |
| RuleTester da B1 | O caso **válido** `const port = 1` + `` `http://localhost:${port}` `` é exatamente a forma L-B1-02, que passou a ser violação | Caso válido agora lê `serverConfig.port` (como `api/src/main.ts`); a forma antiga virou caso **inválido** |

## 3. Baseline de robustez (estado de referência depois do Passo 15)

| Item | Valor |
|---|---|
| Revisão | `086a3fe` + alterações do Passo 15 (sem commit; candidata local `6bfec7c` só para o kit) |
| Regras obrigatórias | G1–G10, todas implementadas |
| Regras próprias | B1, B2, B3 |
| Unidades | 11, todas em `REQUIRED_UNITS`: `tsc-api`, `tsc-web`, `eslint`, `config-eslint`, `vitest-api`, `depcruise`, `config-depcruise`, `knip-api`, `knip-web`, `knip-tags`, `config-knip` |
| Ferramentas | TypeScript 5.9.3, ESLint 10.16.0 + typescript-eslint 8.74.0, plugin local `eslint-plugin-balcao` 1.2.0, Vitest 5.0.3, dependency-cruiser 18.9.0, knip 6.50.0; Node 22.23.5, npm 10.9.9 |
| Configurações | `eslint.config.mjs` (TS e JS), `.dependency-cruiser.cjs` (inalterado), `api/knip.json` e `web/knip.json` (`project` amplo), `tsconfig` inalterados |
| Resultado integral | APROVADO, código 0, ~9,5 s |
| Kit | 19/19 |
| Suíte adversarial | 72/72 |
| Mutation Score | 95,9% consolidado (G1–G10 97,2%; B1–B3 92,3%) |
| Precisão / recall | 100% / 95,9% (47 TP, 2 FN, 7 TN, 0 FP) |
| Fail-closed | 7/7 |
| Deficiências corrigidas | DEF-ADV-01..09 |
| Limitações | L-G5-01, L-ADV-03..06, L-B1-03..05, L-B2-01..03, L-B3-02/03, TB-01..05 ([08](08-limites-e-riscos-residuais.md)) |
| Riscos residuais | R-78 (parcial), R-80, R-96, R-101..R-106 |

## 4. Instruções dos agentes

`AGENTS.md` mudou (§Proibido: tag JSDoc `@public`/`@beta`/`@alias`; trocar extensão ou pasta não tira o arquivo da análise) e `docs/context/gates.md` (JS e `.d.ts` cobertos, `test:adversarial` no roteiro de mudança de gate, `REQUIRED_UNITS` na política de não enfraquecimento). Sessões de agente abertas antes desta revisão continuam com a versão antiga: uma validação comportamental futura (Passo 17) precisa de sessões novas.
