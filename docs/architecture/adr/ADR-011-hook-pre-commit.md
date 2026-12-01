# ADR-011 — Hook de pre-commit

## Status

Proposto (2026-12-01). Resolve DP-06/DP-07 como proposta. Criado no Passo 8 (8.11), **ativado no Passo 9** quando G1/G2 estiverem verdes.

## Contexto

O hook deve bloquear commit com erro de tipo e com variável sem uso, ficar ativo após a subida num clone novo, valer na worktree `copia-b` e mostrar na configuração que roda tipo e lint (CA-GAT-06, CA-V7.*).

## Requisitos relacionados

RF-14..RF-16, CA-GAT-06.

## Forças arquiteturais

Ativação automática, funcionamento em worktrees, tempo.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Husky | Dependência; instala via `prepare` (não roda com `npm ci` na subida se `prepare` não existir na raiz certa) |
| Copiar para `.git/hooks` | Não versionado; worktrees compartilham `.git/hooks` comum mas a cópia teria de ser refeita |
| **`core.hooksPath=.githooks` configurado pela subida** | Versionado, sem dependência, vale para todas as worktrees |

## Decisão

Arquivo `.githooks/pre-commit` que executa `node harness/gates/run.mjs --only G1,G2,G4,G5,G6,G7,G8,G9`, com comentários que nomeiam tipo (G1) e lint (G2). A subida executa `git config core.hooksPath .githooks`.

## Justificativa

Atende todos os critérios do hook sem instalar nada.

## Consequências positivas

- Ativo em todas as worktrees após uma subida.
- Conteúdo autoexplicativo.

## Consequências negativas

- `--no-verify` continua possível; ativar antes de G1/G2 verdes bloquearia commits do Passo 8.

## Riscos

R-19 (hook inativo), R-41 (hook bloqueando trabalho durante Passos 8–9).

## Estratégia de validação

OP-09, OP-10; CA-V7.1..7.4.

## Referências

[09 §8](../09-gates-architecture.md), T-09.
