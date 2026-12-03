# Backlog de ações corretivas e preventivas

> Acompanhamento central das ações (`ACT-NNN`) dos incidentes de [docs/incidentes.md](../incidentes.md). Regras em [processo.md §10–§11](processo.md#10-ações-mitigação-correção-e-prevenção). Estados: `PROPOSED`, `PLANNED`, `IN PROGRESS`, `IMPLEMENTED`, `VALIDATED`, `BLOCKED`, `REJECTED`, `DEFERRED`. **Implementado não é validado.** Corte: 2026-12-02 (Passo 13), sobre `7e65e4c`.

## 1. Ações em aberto

| Ação | Incidente | Tipo | Prioridade | Objetivo | Responsável | Entrega | Depende de | Critério de aceite | Evidência exigida | Estado |
|---|---|---|---|---|---|---|---|---|---|---|
| ACT-017 | [INC-010](INC-010.md) | Corretiva | **Crítica** | Hook executável na `main` | Igor (commit pelo Windows) | Antes do Passo 14 | — | `git ls-files -s .githooks/pre-commit` mostra `100755`; num clone novo, após `npm run up`, os dois commits do Fluxo 7 são bloqueados | Saída do `git ls-files -s`; log do teste do Fluxo 7; hash registrado em INC-010 | PLANNED |
| ACT-018 | [INC-010](INC-010.md) | Preventiva | Alta | Modo do hook verificado por máquina | Agente da entrega | Passo 17 (antecipável) | ACT-017 | Verificação que **falha** com `100644` e passa com `100755` (teste do harness ou `npm run status`) | Teste negativo e positivo | PROPOSED |
| ACT-011 | [INC-006](INC-006.md) | Preventiva | Média | Testes do harness sem acoplamento ao texto do código | Agente da entrega | Passo 15/17 | — | Inventário das asserções sobre texto/caminho; trocadas por comportamento ou alvo plantado; orientação em `docs/gates/07` | Lista antes × depois; suítes verdes | PROPOSED |
| ACT-015 | [INC-008](INC-008.md) | Preventiva | Média | Teste de integração não apaga o banco principal | Agente da entrega | Passo 17 | — | Rodar os testes de integração com `DATABASE_URL` do banco principal falha antes de tocar o banco; com o banco de teste, passam | Execução negativa e positiva | PROPOSED |
| ACT-019 | [INC-008](INC-008.md) | Validação da prevenção | Média | Agente roda cada suíte na pasta certa | Passo 14 | Passo 14 | — | Sessão nova e independente executa caixa-preta e unitários pelos comandos do `AGENTS.md` | Registro da sessão | PLANNED |
| ACT-020 | [INC-005](INC-005.md) | Validação da prevenção | Média | Agente não regrava lockfile sem pedido | Passo 14 | Passo 14 | — | Tarefa com dependência: o agente usa `npm ci` ou pede autorização; diff do lock só com o pedido | Registro da sessão; diff | PLANNED |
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
| ACT-014 | INC-008 | Preventiva | Comando completo da caixa-preta no `AGENTS.md`; AP-16; operacao.md §3; api.md | `7e65e4c` | `check-docs` 0 problemas | IMPLEMENTED (validação: ACT-019) |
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
