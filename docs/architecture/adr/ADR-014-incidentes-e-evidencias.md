# ADR-014 — Incidentes e evidências

## Status

Proposto (2026-12-01). Resolve DP-08 como proposta (Q-24/Q-25 seguem abertas).

## Contexto

RG-06..RG-08 exigem um arquivo com pelo menos três erros reais de agentes, cada um com o hash de um commit do harness existente no histórico. A conformidade com os CAs precisa de evidência reproduzível.

## Requisitos relacionados

RG-06..RG-08, RE-07, CA-DOC-04, REC-07, REC-08.

## Forças arquiteturais

Rastreabilidade; nada fabricado; nada sensível versionado.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Issues do GitHub | Fora do repositório; o avaliador lê arquivo |
| Um arquivo por incidente | Diverge de "um arquivo" |
| **`docs/incidentes.md` + `docs/evidence/` com resumos** | Simples e versionado |

## Decisão

Registro único em `docs/incidentes.md` com a estrutura de [13 §2](../13-incident-management-design.md); evidências como resumos por marco em `docs/evidence/` ([planning/04](../../planning/04-evidence-strategy.md)); sem reescrever histórico da `main` após registrar hashes.

## Justificativa

Segue o exemplo do brief e mantém a ligação erro → mudança → commit.

## Consequências positivas

- O avaliador confere com `git show --stat`.

## Consequências negativas

- Hash exige um commit posterior de documentação.
- Três incidentes reais não são garantidos.

## Riscos

R-11 (hashes de incidentes inválidos), R-36 (menos de três incidentes reais).

## Estratégia de validação

CA-V10.4; revisão das evidências por marco.

## Referências

[13](../13-incident-management-design.md), [planning/04](../../planning/04-evidence-strategy.md), T-13.
