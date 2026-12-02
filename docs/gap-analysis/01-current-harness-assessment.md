# 01 — Referência Atual do Harness e Requisitos dos Gates Próprios

> Passo 10 (2026-12-02). Etapa **investigativa e documental**: nenhuma regra própria foi implementada, nenhuma configuração executável foi criada e nenhum arquivo de código, configuração de gate, catálogo, manifesto, lockfile ou `kit-gates/` foi alterado. Índice da análise: [17-gap-analysis-summary.md](17-gap-analysis-summary.md).

## 1. Condições de entrada (6.1)

| Item | Estado observado | Evidência |
|---|---|---|
| Branch / revisão | `main` @ `b4a85c6` ("Correção de violações"), igual a `origin/main` | `git rev-parse HEAD` na pasta do Igor e no clone do fork |
| Histórico | `b4a85c6` P9 · `282a4bf` P8 · `5f375e6` P7 · `d4a5205` P6 · `083e407` P5 | `git log -5 --oneline` |
| Alterações locais | Nenhuma (`git status --short` vazio na pasta do Igor) | EVD-P10-000 |
| Checkpoint do Passo 9 | Commitado pelo Igor (`b4a85c6`) | idem |
| Baseline de conformidade | [remediation/10](../remediation/10-compliance-baseline.md) | — |
| G1–G10 | Implementados (10 regras, 10 unidades) | [registry.mjs](../../harness/gates/registry.mjs) |
| Arquitetura resultante | [remediation/06](../remediation/06-architecture-after-remediation.md), ADR-015 | — |
| Backlog de violações | VIO-001..033, 042, 043, 050, 051 resolvidas; mantidas VIO-034, 040, 041, 045..049 | [discovery/11 §Atualização P9](../discovery/11-existing-violations.md) |
| Riscos residuais e ocorrências | R-68..R-71; OC-P5..OC-P9 | [remediation/11](../remediation/11-residual-risks-and-gaps.md) |
| Decisões pendentes | Q-27, Q-41, Q-44..Q-47, Q-P8-01..04, Q-P9-01 (DEC-P9-01..06), Q-P9-02 | [requirements/06](../requirements/06-open-questions.md) |

**Conclusão:** existe uma referência confiável (revisão commitada, gates verdes, kit verde) para a análise de gaps. Nenhum defeito de G1–G10 bloqueia a etapa.

**Como a execução foi feita:** a pasta do Igor (Windows) foi lida pela VM do Cowork, que não tem rede para instalar dependências. As execuções rodaram num clone do fork público em `b4a85c6`, no container da sessão (Ubuntu, Node 22.23.5, npm 10.9.9, Docker 29.9.3), com `npm ci` na raiz, `api/`, `web/` e `blackbox/` — o mesmo procedimento dos Passos 4–9. Windows/WSL continua sem validação (Q-27, Q-41).

## 2. Requisitos oficiais das regras próprias (6.2)

Fonte de verdade: `ENUNCIADO.md` (§Objetivo, §Requisitos 2, §Critérios de aceite — Gates, §Fluxo do avaliador passo 6, §Entregável). Catálogo derivado já existente: RF-13, RG-09, RG-10, RE-05 ([requirements/02](../requirements/02-requirements-catalog.md)), [requirements/03 §3](../requirements/03-mandatory-gates.md#3-gates-próprios-regras-adicionais).

| Requisito oficial | Descrição (texto do brief) | Implicação técnica | Evidência futura | Natureza |
|---|---|---|---|---|
| Quantidade mínima | "barra as dez invariantes deste enunciado e **pelo menos duas** regras suas" | ≥ 2 regras registradas no catálogo e executadas pelo `npm run gates`. **O brief não define máximo.** | Resumo do executor: "próprias: n ≥ 2" | Explícito |
| Origem | "algo que descobriu no Balcão e que vale proteger" | Cada regra nasce de evidência do repositório (VIO, OC, I-*, ADR) | Motivação na spec e no README | Explícito |
| Integração ao comando central | O comando de gates "barra" as regras próprias; sai ≠ 0 se qualquer regra falhar | Regras no mesmo executor, mesma lista final, mesmo código de saída | Saída de `npm run gates` com linha `B<n> <arquivo>` | Explícito |
| Passar na `main` | "com o código passando em todas" | Violações atuais das regras novas têm de ser corrigidas no Passo 11 | `npm run gates` código 0 | Explícito |
| Sem supressão / exclusão | Vale para `api/src` e `web/src`: sem `eslint-disable`, sem arquivo excluído "salvo as exceções que definem a própria regra" | Exceções só as que a definição da regra estabelece; nada de `ignores` | Revisão das configs; unidades `config-*` | Explícito (T3) |
| Motivação documentada | "Cada uma tem a motivação documentada" | Spec `docs/specifications/gates/B<n>.md` + README | Spec e README | Explícito |
| Exemplo versionado | "um exemplo de violação versionado que, aplicado, faz os gates falharem (ex.: uma violação no formato do `kit-gates/`, um patch ou um arquivo guardado fora de `api/src` e `web/src`, aplicado só na hora do teste)" | Exemplo fora de `api/src`/`web/src`; nunca ativo na `main` | `harness/violacoes/B<n>-*/` (ADR-012) | Explícito |
| Procedimento de introdução | Fluxo do avaliador, passo 6: "Aplique os exemplos de violação das regras próprias, como o README explica, e confira que os gates falham" | README com o comando de aplicação | Trecho do README (Passo 18) | Explícito |
| Comportamento com violação | Gates falham (código ≠ 0) | Código 1 e linha da regra na lista final | Log da aplicação | Explícito |
| Comportamento após restauração | Não explicitado para as próprias; o kit oficial desfaz e exige linha de base verde | Restauração volta ao código 0 | Log após restauração | **Recomendação** (coerência com o kit) |
| Formato da linha | Explícito só para G1–G10 (`ID arquivo`) | `B<n> <arquivo>` pelo mesmo executor | Lista final | Derivado (Q-13) |
| Generalização | Explícita só para G1–G10 ("outras violações das mesmas regras") | Recomenda-se que as próprias também barrem variações | Cenários GEN | **Recomendação** (REC-04) |
| README | "Gates: as regras (G1 a G10 e as suas), a ferramenta de cada uma e como aplicar o exemplo de violação de cada regra própria" | Seção do README por regra | README final (Passo 18) | Explícito |
| Ferramentas | "as ferramentas são escolha sua"; "Ferramentas de desenvolvimento você adiciona à vontade" | Livre; preferir as já instaladas | ADR-016 | Explícito (liberdade) |
| Originalidade | Não há exigência formal além de "regras suas" e "algo que descobriu no Balcão" | Não duplicar G1–G10 | [09](09-overlap-and-eligibility-analysis.md) | Interpretação |

**Decisões propostas (não estão no brief):** identificadores `B1, B2, ...` (já validados por `OWN_RULE_RE` no executor desde o Passo 7 — o roteiro sugeria `CG-xxx`, mas a convenção do projeto prevalece); spec em `docs/specifications/gates/B<n>.md` (não `custom/CG-xxx.md`); exemplos em `harness/violacoes/B<n>-*/` no formato do kit (ADR-012); toda regra registrada é obrigatória no veredito (docs/gates/07 §5). Registradas no [ADR-016](../architecture/adr/ADR-016-regras-proprias-do-harness.md).

## 3. Referência atual do harness (6.3)

Executado **sem alterar** ferramentas ou configurações, sobre `b4a85c6`:

| Verificação | Resultado | Evidência |
|---|---|---|
| `npm run gates` | **APROVADO, código 0**; 10/10 PASS; 0 violações; 10 unidades (tsc-api, tsc-web, eslint, config-eslint, vitest-api, depcruise, config-depcruise, knip-api, knip-web, config-knip); "próprias: 0" | EVD-P10-001 |
| `bash kit-gates/verificar.sh . "npm run gates"` | **19/19 barradas**, linha de base verde, código 0 | EVD-P10-002 |
| `npm run test:gates` | 77/77 | EVD-P10-003 |
| `npm run test:mandatory` | 131/131 | EVD-P10-004 |
| Testes unitários da API (`api: npm test`) | 52/52 (8 arquivos) | EVD-P10-005 |

| Item | Valor |
|---|---|
| Regras obrigatórias implementadas | G1–G10 (todas `implemented`) |
| Ferramentas | typescript 5.9.3 (tsc das apps), eslint 10.16.0 + typescript-eslint 8.74.0 + plugin local `harness/gates/eslint-plugin-balcao`, vitest 5.0.3 (API), dependency-cruiser 18.9.0, knip 6.50.0 |
| Configurações efetivas | `eslint.config.mjs` (G2, G5; `noInlineConfig`), `.dependency-cruiser.cjs` (G4, G6–G9; `tsPreCompilationDeps: true`), `api/knip.json`, `web/knip.json` (G10), tsconfigs das apps (G1), `api/vitest.config.mts` (G3, `--allowOnly=false`) |
| Escopos | `api/` e `web/` inteiros (G2, G4–G10); `api/src/**/*.test.ts` (G3); tsconfigs (G1) |
| Reprovados / erros operacionais | 0 / 0 |
| Limitações conhecidas | L-G1-01..L-DC-01 ([mandatory/09](../gates/mandatory/09-known-limitations.md)) |
| Efetividade / generalização | 131 cenários no Passo 8 (21 POS, 19 NEG, 61 GEN, 30 ERR) e 10 variações pós-correção no Passo 9 |
| Kit oficial | 19/19, linha de base verde |

A análise partiu desse funcionamento real e de **sondas descartáveis** (configurações temporárias numa cópia `git archive` fora do repositório, apagadas em seguida) para medir a conformidade atual e a viabilidade das regras candidatas — ver [10](10-tooling-and-feasibility-assessment.md). Sondas não são implementação: nada foi registrado no catálogo.
