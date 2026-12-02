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

## Atualização do Passo 11 (2026-12-02) — implementado

Status: **Implementado** (era a pendência obrigatória R-41/GAP-021). Arquivo [`.githooks/pre-commit`](../../../.githooks/pre-commit) (sh, modo 100755) que roda `node harness/gates/run.mjs --only G1,G2,G4,G5,G6,G7,G8,G9,B1,B2,B3` e, se o código não for 0, imprime "pre-commit: commit BLOQUEADO pelos gates" e sai com 1. A subida (`harness/env/up.mjs`, etapa `[HOOK]`, via [`harness/env/lib/hooks.mjs`](../../../harness/env/lib/hooks.mjs)) grava `core.hooksPath=.githooks` de forma idempotente e avisa se o arquivo não tiver permissão de execução (não altera o modo, para não sujar o `git status`).

Ajustes em relação à decisão original: (1) o hook inclui B1–B3 (regras exigidas e baratas, mesmas execuções do ESLint e do dependency-cruiser); (2) G3 e G10 ficam fora, como previsto: G10 acusaria trabalho em andamento e G3 é a parte lenta; (3) o hook analisa a árvore de trabalho, não só o índice (decisão de simplicidade; L-HOOK-02).

Validação (Fluxo 7, EVD-P11-130/131): numa cópia nova, `npm run up` mostrou o hook ativo; commit com erro de tipo bloqueado (`G1`), com variável sem uso bloqueado (`G2`), com URL fixa bloqueado (`B1`), commit válido aceito; na worktree o hook também bloqueou (`core.hooksPath` vale para todas as worktrees). Risco restante: `--no-verify` (R-19).
