# ADR-013 — Governança e documentação para agentes

## Status

Proposto (2026-12-01). Implementação no Passo 12; validação no Passo 14.

**Passo 12 (2026-12-02):** implementado com os ajustes do [ADR-017](ADR-017-arquitetura-de-contexto-para-agentes.md) (`CLAUDE.md` com `@AGENTS.md`; detalhe em `docs/context/`; conferência por `harness/validation/check-docs.mjs`).

## Contexto

O `CLAUDE.md` atual tem comandos e caminhos falsos e regras nocivas (VIO-040). O brief exige `AGENTS.md` ≤ 60 linhas e `CLAUDE.md` apontando para ele.

## Requisitos relacionados

RG-01..RG-05, RG-09, CA-DOC-01..03.

## Forças arquiteturais

Prevenção × detecção × aprendizado; fonte única; instruções verificáveis.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Manter `CLAUDE.md` e corrigir | Viola RG-05 |
| `AGENTS.md` longo com tudo | Viola RG-01 |
| **`AGENTS.md` índice + `CLAUDE.md` apontando + detalhe em `docs/`** | Progressive disclosure |
| Instruções por pasta | Segunda fonte; adiado |

## Decisão

Estrutura de [12 §2](../12-agent-governance-design.md); fluxo de trabalho de [12 §4](../12-agent-governance-design.md); testes GOV-01..08 em sessões novas.

## Justificativa

Atende ao brief e reduz contradição.

## Consequências positivas

- Agente acha comandos e regras em uma página.

## Consequências negativas

- Limite de 60 linhas exige disciplina.

## Riscos

R-10 (instruções erradas), R-42 (divergência instrução × enforcement), R-43 (documentação excessiva).

## Estratégia de validação

GOV-01..GOV-08.

## Referências

[12](../12-agent-governance-design.md).
