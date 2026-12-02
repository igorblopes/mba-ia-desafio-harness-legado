# ADR-008 — Política de fim de linha

## Status

**Proposto — bloqueado por Q-27** (WSL ou Windows). Não deve ser aceito antes da resposta do Igor.

## Contexto

124 arquivos estão com `i/lf w/crlf` no working tree Windows e não há `.gitattributes` (VIO-045, R-15). `kit-gates/verificar.sh` em CRLF quebra no Bash.

## Requisitos relacionados

RT-08, RO-11*, DP-09, Q-27.

## Forças arquiteturais

Funcionar em qualquer checkout; não alterar comportamento; não sujar o `git status`.

## Alternativas consideradas

Ver [08 §3](../08-reproducibility-strategy.md): E1 `.gitattributes` global LF; E2 só scripts; E3 exigir WSL com clone Linux.

## Decisão

Recomendação: E1 (`* text=auto eol=lf`), aplicada no Passo 4/5 **somente após Q-27**. Independentemente disso, o harness é escrito em Node e o hook é mínimo.

## Justificativa

Torna o resultado independente do `core.autocrlf` de quem clona.

## Consequências positivas

- Kit e hook funcionam em qualquer SO com Git.

## Consequências negativas

- No Windows, pode exigir uma renormalização local.

## Riscos

R-15.

## Estratégia de validação

REP-01 em clone Linux e (se aplicável) checkout Windows/WSL.

## Referências

[08](../08-reproducibility-strategy.md), T-12.

## Atualização do Passo 5 (2026-12-02)

Continua **Proposto / Bloqueado por Q-27**. Nenhum `.gitattributes` foi criado. Os scripts novos do harness são `.mjs` (indiferentes a CRLF).
