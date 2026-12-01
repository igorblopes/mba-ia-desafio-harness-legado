# ADR-010 — Seleção de ferramentas de gate

## Status

Proposto (2026-12-01). Resolve DP-03 como proposta. Fatos TV-01..TV-08 a confirmar no Passo 8.

## Contexto

O brief deixa as ferramentas livres, mas exige que imports só de tipo contem (G6, G8) e que violações novas sejam pegas.

## Requisitos relacionados

RT-01..RT-07, RA-01..RA-06, F-AR-25.

## Forças arquiteturais

Fidelidade à regra, supressões impossíveis, saída estruturada, custo.

## Alternativas consideradas

Matriz em [10 §2](../10-tool-selection.md) (tsc; ESLint × Biome × oxlint; Vitest; dependency-cruiser × eslint-plugin-import × madge × Semgrep × AST própria; knip × ts-prune × depcheck).

## Decisão

G1 `tsc --noEmit`; G2 ESLint + typescript-eslint com `noInlineConfig`; G3 Vitest; G4/G6/G7/G8/G9 dependency-cruiser com `tsPreCompilationDeps: true`; G5 regra ESLint local AST; G10 knip. Import só de tipo conta em todas as regras de import (T-07).

## Justificativa

Cobre as regras com o menor número de ferramentas maduras; supressões bloqueáveis por configuração.

## Consequências positivas

- Uma ferramenta para cinco regras de import.
- Comentários de supressão ignorados.

## Consequências negativas

- Mais devDependencies; casos-limite por ferramenta.

## Riscos

R-04, R-05, R-06 (falsos positivos/negativos).

## Estratégia de validação

Kit + bateria adversarial por gate (Passo 8) e completa (Passo 15).

## Referências

[10](../10-tool-selection.md), [especificações](../../specifications/gates/README.md), T-07, T-08.
