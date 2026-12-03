# Validação adversarial dos gates (Passo 15)

> 2026-12-03, sobre `086a3fe`. Entregue sem commit. Pergunta do passo: **os gates barram a violação, ou só a forma da violação que os testes anteriores plantaram?**

## Resumo

- 72 cenários adversariais com oráculo escrito antes da execução (`npm run test:adversarial`), rodados primeiro sobre o código de `086a3fe` e depois das correções.
- Antes: 29 de 72 passaram. **Mutation Score consolidado 17/48 = 35,4%** (G1–G10 42,9%; B1–B3 15,4%), sem nenhum falso positivo nos controles. Fail-closed nos cenários de catálogo/configuração: 40%.
- Nove deficiências confirmadas (DEF-ADV-01..09), todas corrigidas na causa e sem relaxar nenhuma regra. As duas mais graves: o ESLint não analisava JavaScript (G2, G5, B1, B3 cegas a `.js`/`.jsx`/`.mjs`/`.cjs`) e o catálogo aceitava remover a unidade `tsc-web` (G1 aprovava erro de tipo no front).
- Depois: 72 de 72. **Mutation Score 47/49 = 95,9%** (G1–G10 97,2%; B1–B3 92,3%); precisão 100%, recall 95,9%, especificidade 7/7; fail-closed 100%. As duas mutações sobreviventes são limitações registradas (`it.fails` na G3; especificador dinâmico na B2).
- Kit oficial reexecutado depois das mudanças de configuração: 19/19 barradas ([07](07-kit-e-baseline.md)). Suítes anteriores verdes.
- Dois incidentes de engenharia registrados (INC-011, INC-012); as 49 mutações plantadas não são incidentes.
- **Não é prova de inviolabilidade**: limitações e fronteiras de confiança em [08](08-limites-e-riscos-residuais.md) (ex.: `NODE_OPTIONS` no processo do executor força código 0).
- Fora deste passo: proteção de `blackbox/` (GAP-030, aguarda Q-P14-02), hook `100644` (ACT-017), homologação completa do isolamento entre cópias (Passo 16).

## Documentos

Os 19 documentos sugeridos pelo brief foram consolidados em 8 para evitar fragmentação:

| Documento | Entregáveis do brief |
|---|---|
| [01 — Modelo de ameaças, estratégia e contratos](01-modelo-de-ameacas-e-estrategia.md) | 01 threat model, 02 estratégia, 03 contratos semânticos |
| [02 — Catálogo e cobertura](02-catalogo-e-cobertura.md) | 04 catálogo de cenários, 15 matriz de cobertura |
| [03 — Resultados por regra](03-resultados-por-regra.md) | 05 obrigatórios, 06 próprios, 07 escopo e resolução, 08 integridade das configurações |
| [04 — Robustez do executor](04-robustez-do-executor.md) | 09 executor (e verificação preliminar entre cópias) |
| [05 — Mutação e precisão](05-mutacao-e-precisao.md) | 10 mutation testing, 11 falsos positivos e negativos |
| [06 — Deficiências e remediação](06-deficiencias-e-remediacao.md) | 12 backlog, 13 remediação e regressão |
| [07 — Kit e baseline de robustez](07-kit-e-baseline.md) | 14 kit, 16 baseline de robustez |
| [08 — Limites e riscos residuais](08-limites-e-riscos-residuais.md) | 17 fronteiras e limitações, 18 riscos residuais |
| Este README | 19 resumo |

## Onde está o código

| Arquivo | Papel |
|---|---|
| `harness/gates/tests/adversarial/scenarios.mjs` | 69 cenários de regra, catálogo, configuração e ambiente, com `oracle`, `def` e `limitation` |
| `harness/gates/tests/adversarial.test.mjs` | Roda os cenários numa cópia descartável (`scenario-suite.mjs`) |
| `harness/gates/tests/adversarial-executor.test.mjs` | 3 cenários do executor em duas cópias reais |
| `harness/gates/tests/unit.test.mjs` | EXEC-033 (unidades obrigatórias) |

Com `GATES_EVIDENCE=<pasta>`, a suíte grava um log por cenário e a matriz (`matriz.json`, `matriz.md`).

## Atualizações em outros documentos

Especificações G1–G10 e B1–B3 (seção "Validação adversarial (Passo 15)"), [ADR-018](../architecture/adr/ADR-018-validacao-adversarial-e-unidades-obrigatorias.md), [gates/03](../gates/03-gate-registry.md), [gates/05](../gates/05-executor-validation.md), [gates/custom/07](../gates/custom/07-known-limitations.md), [context/gates.md](../context/gates.md), `AGENTS.md` (tag JSDoc e extensão na lista de proibidos), [incidentes](../incidentes.md) (INC-011, INC-012, ACT-022..026), [gaps](../gap-analysis/05-gap-catalog.md) (GAP-032, GAP-033), [riscos](../requirements/07-risk-register.md) (R-101..R-106), [questões](../requirements/06-open-questions.md) (Q-P15-01..04), [rastreabilidade](../requirements/05-traceability-matrix.md), README (comando `npm run test:adversarial`).
