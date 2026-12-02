# ADR-009 — Executor de gates

## Status

Proposto (2026-12-01). Validação nos Passos 7 e 8.

## Contexto

O kit executa um único comando e procura, numa mesma linha, o ID da regra e o arquivo; exige que todas as verificações rodem antes de sair (T4). Há cinco ferramentas diferentes, cada uma com saída própria.

## Requisitos relacionados

RF-07..RF-12, CA-GAT-01..03, QA-08, QA-11, QA-17.

## Forças arquiteturais

Generalização, feedback acionável, distinção violação × erro, extensibilidade.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Encadear comandos com `&&` | Para na primeira falha (viola T4); sem lista final |
| `npm-run-all --continue-on-error` + grep | Sem mapeamento para IDs; frágil |
| **Executor próprio fino: catálogo + adaptadores JSON + lista final normalizada** | Controle do formato e dos códigos |

## Decisão

`harness/gates/run.mjs` com catálogo `registry.mjs`, adaptadores por ferramenta e reporter; códigos 0/1/2; lista final `G<n> arquivo [detalhe]` por último; perfis `completo` e `pre-commit`; `--only`, `--list`.

## Justificativa

É a menor peça que garante o formato do kit, roda tudo e separa erro operacional de violação.

## Consequências positivas

- Regra nova = entrada no catálogo + config + exemplo.
- Falha de ferramenta nunca vira sucesso.

## Consequências negativas

- Código próprio a testar (adaptadores).

## Riscos

R-04 (regra desligada), R-38.

## Estratégia de validação

Kit 19/19; ADV-MULTI; ADV-CFG-03; CFG-07/08.

## Referências

[09](../09-gates-architecture.md), T-08.

## Atualização do Passo 7 (2026-12-02)

Status: **Implementado parcialmente** — executor implementado e validado com catálogos controlados; nenhuma regra registrada como implementada (Passo 8). Detalhe: [gates/01](../../gates/01-executor-implementation.md) e [gates/08](../../gates/08-executor-summary.md).

| Item da decisão original | Situação | Justificativa / evidência |
|---|---|---|
| `harness/gates/run.mjs` + `registry.mjs` | Implementado como planejado | EXEC-001..030 |
| Códigos 0/1/2, 2 prevalece sobre 1 | Implementado; **acréscimo**: 130/143 para interrupção (mesma convenção de `up`); regra obrigatória pendente = 2 (`INCOMPLETO`) | Q-46 (nova) para o Igor confirmar |
| Lista final `G<n> arquivo [detalhe]` por último | Implementado | EXEC-010, EVD-P7-070 |
| `--only`, `--list` | Implementados | EXEC-020, EXEC-021 |
| Perfis (`--profile pre-commit`) | **Adiado** para o Passo 8.11 (hook): o hook proposto em architecture/09 §8 já usa `--only`; um perfil seria só um apelido | Simplicidade (§5.11 do pedido do Passo 7) |
| Módulos `executor.mjs`, `normalize.mjs`, `report.mjs`, `adapters/*.mjs` | **Ajustado**: `lib/{context,catalog,tools,process,results,report,engine}.mjs`; `adapters/` nasce no Passo 8 com o primeiro adaptador real | Responsabilidades do pedido do Passo 7 (Context Resolver, Preflight, Process Runner...) |
| Independentes em paralelo limitado (architecture/09 §2) | **Ajustado**: execução sequencial | Determinismo e diagnóstico; ganho não medido sem as ferramentas (Q-23); a troca fica restrita a `engine.mjs` |
| Ferramentas instaladas na raiz no P7 (planning/01) | **Adiado** para o Passo 8: nenhuma dependência nova no P7 | O pedido do Passo 7 proíbe antecipar as ferramentas das regras |
| `harness/validation/run-suite.mjs` (ADR-012) | **Adiado** para os Passos 11/15, onde é usado | Sem consumidor no P7 |
| Nova decisão: `OFFICIAL_RULES` fora do catálogo | Implementado | Remover uma regra do catálogo invalida o catálogo (EXEC-005) |
| Nova decisão: ferramentas executadas com o Node do executor sobre o `bin` do pacote local | Implementado | Sem PATH/npx/shell; ferramenta de outra cópia recusada (`realpath`) |
| Nova decisão: testes do executor com `node:test` (embutido) | Implementado | Sem framework novo; Vitest fica restrito à API |

Hipóteses confirmadas: o kit aceita o comando sem interação e o executor não suja o working tree (EVD-P7-070). Hipótese ainda aberta: formato de saída das ferramentas reais (TV-01..08, Passo 8).

## Atualização do Passo 8 (2026-12-02)

O executor não mudou. O catálogo passou a ter 10 unidades reais (inclusive três unidades de integridade `config-*`, que usam o contrato existente de `tool.script`). Tempo medido da execução integral sequencial: ~9–10 s no container, o que mantém a execução sequencial (Q-47) sem necessidade de paralelismo.

## Atualização do Passo 11 (2026-12-02)

O executor passou a exigir as regras próprias selecionadas além de G1–G10: `REQUIRED_RULES = [...OFFICIAL_RULES, ...REQUIRED_OWN_RULES]` com `REQUIRED_OWN_RULES = ['B1','B2','B3']` ([`lib/catalog.mjs`](../../../harness/gates/lib/catalog.mjs)). Regra própria ausente do catálogo → `ERRO [catálogo]` (código 2, mensagem cita ADR-016); regra `pending` → `INCOMPLETO` (código 2). O resumo mostra "Regras próprias exigidas ..... 3 (B1, B2, B3)". Os adaptadores mapeiam `balcao/b<n>-…` e `b<n>-…` para `B<n>`; nome sem prefixo continua erro. DEC-P11-01: regra sem achados numa unidade compartilhada que reprovou aparece `PASS` (EXEC-032). Testes: EXEC-031, EXEC-032; `test:gates` 79/79.
