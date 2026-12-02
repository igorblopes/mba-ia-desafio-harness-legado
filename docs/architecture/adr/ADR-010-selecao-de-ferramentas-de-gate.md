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

## Atualização do Passo 8 (2026-12-02)

**Status: Aceito e implementado** (o texto acima fica como registro da proposta). Nenhuma ferramenta foi substituída. Detalhe: [gates/mandatory/02](../../gates/mandatory/02-tooling-and-configuration.md).

### Implementado como planejado

G1 `tsc` (de cada app), G2 ESLint 10.16.0 + typescript-eslint 8.74.0 com `noInlineConfig`, G3 Vitest 5.0.3, G4/G6–G9 dependency-cruiser 18.9.0 com `tsPreCompilationDeps: true`, G5 regra ESLint local, G10 knip 6.50.0. Import só de tipo conta em todas as regras de import.

### Fatos TV confirmados por execução

| Fato | Resultado | Cenário |
|---|---|---|
| TV-01 `import type` / `{ type X }` como `type-only` | Confirmado | G4-GEN-001/002, G6-GEN-001/002, G8-GEN-001, kit G06-a |
| TV-02 `express` × `@types/express` | Confirmado: import de tipo de `express` resolve para `api/node_modules/express/index.js` (`type-only`); o padrão cobre os dois | G6-GEN-002/004, VIO-015 |
| TV-03 `typeof import('express')` | Confirmado | G6-GEN-003, G4-GEN-007 |
| TV-04 knip e dependência só no `package.json` | Confirmado (sem instalar) | G10-GEN-001/002, kit G10-b |
| TV-05 knip e arquivo novo não importado | Confirmado | G10-NEG-001, G10-GEN-003/005, kit G10-a |
| TV-06 supressões sem efeito | Confirmado: com `noInlineConfig` o comentário é ignorado e a violação aparece | G2-GEN-004/005 |
| TV-07 Vitest identifica arquivo que não carrega | Confirmado | G3-NEG-002 |
| TV-08 tempos | Integral ~9–10 s no container (unidades de 0,5 a 2,1 s); perfil do hook ainda não criado | EVD-P8-020 |

### Ajustes e decisões novas

| Decisão | Contexto / evidência | Alternativas | Justificativa | Consequências e riscos | Validação |
|---|---|---|---|---|---|
| Ferramentas novas como devDependencies exatas da **raiz** (lock próprio) | Uma config para `api/` e `web/` | Instalar em cada app | Uma execução, uma versão; lockfiles das apps intactos | Manifesto e lock novos na raiz (Q-P8-04) | `npm ci` em 2 cópias, hashes iguais |
| **Proibir `exclude`** e afins no dependency-cruiser | OC-P8-04: `exclude` de `node_modules` apagava as arestas para `@prisma/client` (falso negativo total da G4) | Manter `exclude` e testar | A opção parece inofensiva e apaga achados | Análise um pouco mais lenta (desprezível) | G4-ERR-002 |
| Invólucro `checks/depcruise.mjs` | OC-P8-05: o reporter JSON sai sempre 0 | `--output-type err` + segundo passo | Código coerente com o relatório (0/1/2) sem rodar duas vezes | Script próprio a manter | Cenários G4–G9 |
| Unidades de **integridade com canário** (`config-eslint`, `config-depcruise`, `config-knip`) | Configuração desligada não pode virar aprovação (R-04) | Só testes do harness | Protege a cada execução, inclusive em cópias editadas | ~1,7 s a mais por execução | 30 cenários `err` |
| Mensagens das regras sem `G<n>` maiúsculo | R-63 (kit conta IDs citados) | — | Evita "cita N regras" no kit | — | kit 19/19 |
| `it.skip` não é G3 | OC-P8-03: Vitest sai 0 com skip | Tratar skip como achado | Evita resultado incoerente; letra da regra é "rodam e passam" | Limite L-G3-01 (Q-P8-01) | G3-POS-003 |
| G10 estrita para exports usados no próprio arquivo | Padrão do knip | `ignoreExportsUsedInFile: true` | Regra diz "nenhum export sem uso"; afrouxar seria exceção | Mais itens no Passo 9 (Q-P8-02) | Execução integral |

### Descartado

Regras do ESLint com informação de tipo (`recommendedTypeChecked`) e `eslint-plugin-react-hooks`: não exigidas pela G2 e ampliariam o Passo 9 sem relação com o enunciado.
