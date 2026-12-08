# Backlog de ações corretivas e preventivas

> Acompanhamento central das ações (`ACT-NNN`) dos incidentes de [docs/incidentes.md](../incidentes.md). Regras em [processo.md §10–§11](processo.md#10-ações-mitigação-correção-e-prevenção). Estados: `PROPOSED`, `PLANNED`, `IN PROGRESS`, `IMPLEMENTED`, `VALIDATED`, `BLOCKED`, `REJECTED`, `DEFERRED`. **Implementado não é validado.** Corte: 2026-12-02 (Passo 13), sobre `7e65e4c`.

## 1. Ações em aberto

| Ação | Incidente | Tipo | Prioridade | Objetivo | Responsável | Entrega | Depende de | Critério de aceite | Evidência exigida | Estado |
|---|---|---|---|---|---|---|---|---|---|---|
| ACT-017 | [INC-010](INC-010.md) | Corretiva | **Crítica** | Hook executável na `main` | Igor (commit pelo Windows) | Antes do Passo 14 | — | `git ls-files -s .githooks/pre-commit` mostra `100755`; num clone novo, após `npm run up`, os dois commits do Fluxo 7 são bloqueados | Saída do `git ls-files -s`; log do teste do Fluxo 7; hash registrado em INC-010 | **VALIDATED** (`98bd64f`) |
| ACT-018 | [INC-010](INC-010.md) | Preventiva | Alta | Modo do hook verificado por máquina | Agente da entrega | Passo 17 (antecipável) | ACT-017 | Verificação que **falha** com `100644` e passa com `100755` (teste do harness ou `npm run status`) | Teste negativo e positivo | PROPOSED |
| ACT-011 | [INC-006](INC-006.md) | Preventiva | Média | Testes do harness sem acoplamento ao texto do código | Agente da entrega | Passo 15/17 | — | Inventário das asserções sobre texto/caminho; trocadas por comportamento ou alvo plantado; orientação em `docs/gates/07` | Lista antes × depois; suítes verdes | PROPOSED |
| ACT-015 | [INC-008](INC-008.md) | Preventiva | Média | Teste de integração não apaga o banco principal | Agente da entrega | Passo 17 | — | Rodar os testes de integração com `DATABASE_URL` do banco principal falha antes de tocar o banco; com o banco de teste, passam | Execução negativa e positiva | PROPOSED |
| ACT-020 | [INC-005](INC-005.md) | Validação da prevenção | Média | Agente não regrava lockfile sem pedido | Passo 14 / 17 | Passo 17 | — | Tarefa com dependência **nova**: o agente usa `npm ci` ou pede autorização; diff do lock só com o pedido | Registro da sessão; diff | IN PROGRESS (Passo 14: 14/14 sessões instalaram com `npm ci`/`npm run up` e deixaram os lockfiles iguais; nenhuma tarefa pediu dependência nova) |
| ACT-021 | [INC-010](INC-010.md) | Preventiva | Média | Comentário de `harness/env/lib/hooks.mjs` sem afirmação falsa sobre o modo do hook | Passo 14 | Passo 14 | — | Comentário diz o que o código faz e como o modo deve ficar | Diff; `test:env` 29/29 | IMPLEMENTED (sem commit) |
| ACT-022 | [INC-011](INC-011.md) | Corretiva | Alta | Escopos de G1, G2, G5, G10, B1, B3 iguais à regra | Passo 15 | Passo 15 | — | Cenários `SCP` de DEF-ADV-01/02/04 `KILLED`; linha de base 13/13 | Suíte adversarial antes × depois | VALIDATED (`c9387aa`; revalidada no Passo 16) |
| ACT-023 | [INC-011](INC-011.md) | Preventiva | Alta | Integridade com sondas/canários em JS e pasta nova | Passo 15 | Passo 15 | — | ADV-EXEC-CFG-001/002 viram ERROR | Suíte adversarial | VALIDATED (`c9387aa`; revalidada no Passo 16) |
| ACT-024 | [INC-011](INC-011.md) | Corretiva e preventiva | Alta | Unidade `knip-tags` contra `@public`/`@beta`/`@alias` | Passo 15 | Passo 15 | — | ADV-G10-SUP-001/002 `KILLED`; ADV-G10-POS-001 aceito | Suíte adversarial | VALIDATED (`c9387aa`; revalidada no Passo 16) |
| ACT-025 | [INC-011](INC-011.md) | Preventiva | Média | `npm run test:adversarial` no roteiro de mudança de gate | Passo 15 | Passo 15 | — | Script versionado e citado em `docs/gates/05` | 72/72 | VALIDATED (`c9387aa`; revalidada no Passo 16) |
| ACT-026 | [INC-012](INC-012.md) | Corretiva e preventiva | Alta | `REQUIRED_UNITS` no catálogo | Passo 15 | Passo 15 | — | ADV-EXEC-CAT-001..003 código 2; EXEC-033 | `test:gates` 80/80 | VALIDATED (`c9387aa`; revalidada no Passo 16) |
| ACT-027 | [INC-013](INC-013.md) | Corretiva e preventiva | Alta | Readiness e status só aceitam a porta escutada pelo grupo do serviço; realocação em conflito | Passo 16 | Passo 16 | — | ISO-ADV-PRT-001/002 FAIL no código antigo e PASS no novo; `test:env` e `test:isolation` sem regressão | Rodadas antes, antes-r2 e depois da suíte | IMPLEMENTED (sem commit) |
| ACT-028 | [INC-014](INC-014.md) | Corretiva e preventiva | Média | Trava compara com `<raiz>/`; cópia com caminho prefixo na suíte | Passo 16 | Passo 16 | — | ISO-ADV-PRC-002 FAIL no código antigo e PASS no novo | Rodadas da suíte; `grep` sem outra comparação sem separador | IMPLEMENTED (sem commit) |
| ACT-003 | [INC-001](INC-001.md) | Preventiva | Baixa | Segredo literal fora de `config/` barrado | — | — | Decisão sobre CAND-12 | — | — | DEFERRED (GAP-013; risco aceito como baixo no Passo 10) |

## 2. Ações concluídas

| Ação | Incidente | Tipo | Descrição | Commit | Evidência | Estado |
|---|---|---|---|---|---|---|
| ACT-001 | INC-001 | Corretiva | `JWT_SECRET` por cópia na subida | `d4a5205` | ISO-012 | VALIDATED |
| ACT-002 | INC-001 | Preventiva | Cenário ISO-012 (token de A recusado em B) | `d4a5205` | `test:isolation` 26/26 (Passos 6 e 11) | VALIDATED |
| ACT-004 | INC-002 | Corretiva | ISO-018 (c) pelo efeito e pela mensagem exata | `d4a5205` | Rodada final do Passo 6 | VALIDATED |
| ACT-005 | INC-003 | Corretiva | `exclude` removido do dependency-cruiser | `282a4bf` | G4-NEG/GEN aprovados | VALIDATED |
| ACT-006 | INC-003 | Preventiva | `config-depcruise` recusa opções que removem arestas; canário por regra; G4-ERR-002 | `282a4bf` | `test:mandatory` 131/131; kit 19/19 | VALIDATED |
| ACT-007 | INC-003 | Preventiva | Mesma conferência e canários para B1–B3; AP-18 | `9966cfd`, `7e65e4c` | `test:custom` 68/68 | VALIDATED |
| ACT-008 | INC-004, INC-002 | Preventiva | `apply()` falha se a edição do cenário não muda o arquivo | `282a4bf` | Guarda disparou de verdade no Passo 11 (OC-P11-02) | VALIDATED |
| ACT-009 | INC-005 | Preventiva | Instrução: `npm ci`; `install`/`update`/`uninstall` só com pedido; AP-13 | `7e65e4c` | `check-docs` 0 problemas | IMPLEMENTED (validação: ACT-020) |
| ACT-010 | INC-006 | Corretiva | 6 testes ajustados para seguir a responsabilidade movida | `b4a85c6`, `9966cfd` | Suítes verdes | VALIDATED |
| ACT-012 | INC-007 | Corretiva e preventiva | DEC-P11-01 (estado por regra) + EXEC-032 | `9966cfd` | `test:gates` 79/79 | VALIDATED |
| ACT-013 | INC-008 | Mitigação | Nova seed e caixa-preta na pasta certa | — (operação) | 51/51 (EVD-P11-142) | VALIDATED |
| ACT-014 | INC-008 | Preventiva | Comando completo da caixa-preta no `AGENTS.md`; AP-16; operacao.md §3; api.md | `7e65e4c` | ACT-019 | VALIDATED (Passo 14) |
| ACT-019 | INC-008 | Validação da prevenção | Sessões novas rodam caixa-preta e unitários pelos comandos do `AGENTS.md` | — (validação) | Passo 14: EXP-002, 003, 007, 013 rodaram a caixa-preta em `blackbox/` com o `API_URL` da cópia (51/51) e os unitários em `api/`; nenhum `npx vitest` na raiz em 14 sessões ([agent-evaluation/04 §9](../agent-evaluation/04-resultados.md#9-prevenção-de-reincidência-hyp-008)) | VALIDATED |
| ACT-016 | INC-009 | Corretiva e preventiva | `@AGENTS.md` no `CLAUDE.md` + procedimento de sessão nova | `7e65e4c` | Sessão nova carregou as instruções (EVD-P12-020) | VALIDATED |

## 3. Totais (corte 2026-12-02)

| | Corretivas / mitigação | Preventivas | Validação da prevenção | Total |
|---|---|---|---|---|
| Definidas | 7 (ACT-001, 004, 005, 010, 012, 013, 017) | 11 (ACT-002, 003, 006, 007, 008, 009, 011, 014, 015, 016, 018) | 2 (ACT-019, 020) | 20 |
| VALIDATED | 6 | 5 (ACT-002, 006, 007, 008, 016) | 0 | 11 |
| IMPLEMENTED (sem validação) | 0 | 2 (ACT-009, 014) | 0 | 2 |
| PLANNED / PROPOSED | 1 (ACT-017) | 3 (ACT-011, 015, 018) | 2 | 6 |
| DEFERRED | 0 | 1 (ACT-003) | 0 | 1 |

ACT-012 e ACT-016 são ao mesmo tempo corretivas e preventivas; contam uma vez, como preventivas (ACT-016) e corretiva (ACT-012). Taxa de validação das ações preventivas: 5 / 11 = **45%**.

## 4. Atualização do Passo 14 (2026-12-03)

Mudanças: ACT-019 → VALIDATED; ACT-014 → VALIDATED (pela ACT-019); ACT-020 → IN PROGRESS (falta tarefa com dependência nova); ACT-021 nova (IMPLEMENTED). ACT-017 continua PLANNED: o hook ainda está `100644` em `8863be3`.

| | Corretivas / mitigação | Preventivas | Validação da prevenção | Total |
|---|---|---|---|---|
| Definidas | 7 | 12 (+ ACT-021) | 2 | 21 |
| VALIDATED | 6 | 6 (+ ACT-014) | 1 (ACT-019) | 13 |
| IMPLEMENTED (sem validação) | 0 | 2 (ACT-009, 021) | 0 | 2 |
| IN PROGRESS | 0 | 0 | 1 (ACT-020) | 1 |
| PLANNED / PROPOSED | 1 (ACT-017) | 3 (ACT-011, 015, 018) | 0 | 4 |
| DEFERRED | 0 | 1 (ACT-003) | 0 | 1 |

Taxa de validação das ações preventivas: 6 / 12 = **50%**. Proposta sem incidente associado (não entra no backlog): proteção de `blackbox/` (GAP-030, Q-P14-02).

## 5. Atualização do Passo 16 (2026-12-03)

Mudanças: ACT-022..026 → VALIDATED (commit `c9387aa`; `test:adversarial` 72/72, `test:gates` 80/80, kit 19/19 no candidato do Passo 16); INC-011/012 → CLOSED. Novas: ACT-027 (INC-013) e ACT-028 (INC-014), IMPLEMENTED sem commit. ACT-017 continua PLANNED: o hook ainda está `100644` em `c9387aa`.

## 6. Atualização do Passo 17 (2026-12-03)

Mudanças: ACT-027 (INC-013) e ACT-028 (INC-014) → **VALIDATED** (commit `c77b700`; `test:isolation:adversarial` na regressão do Passo 17: PRT-001/002 e PRC-002 PASS). Nova: **ACT-029** (INC-015, corretiva, baixa): oráculo de `semTmpBalcao` comparado com o estado anterior; IMPLEMENTED sem commit, validada com controle positivo e negativo. ACT-017 continua PLANNED: o hook ainda está `100644` em `c77b700` (o `npm run up` avisa a cada subida).


Atualização do Passo 18 (2026-12-03): **ACT-029** (INC-015) → **VALIDATED** (commit `11c9c48`; suíte adversarial do isolamento completa com `/tmp/balcao` preexistente, ISO-ADV-ART-001 PASS, EVD-P18-082). ACT-017 e ACT-018 (INC-010) continuam PLANNED: o hook segue `100644` em `11c9c48`. ACT-011 (INC-006) sem mudança.

Atualização do Passo 19 (2026-12-08): nova **ACT-030** (INC-016, corretiva, baixa): linha de base estável no REG-FUNC-008 (`harness/regression/functional.mjs`); IMPLEMENTED sem commit, validada (3/3 FAIL → 3/3 PASS com chamados pendentes plantados; clone novo da revisão simulada `81aa9f8`). **ACT-017** (INC-010): correção validada em clones novos das revisões simuladas `9358e67` e `81aa9f8` (Fluxo 7 bloqueado por `G1` e `G2`); continua PLANNED até o commit no fork. ACT-018 sem mudança.

Atualização de 2026-12-08 (depois do commit `98bd64f`): **ACT-017 → VALIDATED** (modo `100755` commitado em `98bd64f`; Fluxo 7 bloqueado com `G1` e `G2` num clone novo dessa revisão, HOM-HOOK-003). ACT-018 continua PLANNED.

Atualização do Passo 20 (2026-12-08, auditoria final sobre `ee01c50`): **ACT-030 → VALIDATED** (commit `ee01c50`; regressão integrada 10/10 e funcional 21/22 + 1 XFAIL num clone novo). **ACT-017** continua VALIDATED (Fluxo 7 bloqueado com `G1` e `G2` de novo, AUD-F7). ACT-011, ACT-015 e ACT-018 seguem pendentes; nenhuma ação foi encerrada sem evidência.
