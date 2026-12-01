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
