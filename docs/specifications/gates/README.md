# Especificações dos Gates

> Uma especificação por regra obrigatória, suficiente para implementar cada gate no Passo 8 sem rediscutir decisões. Contrato comum e formato de saída: [architecture/09](../../architecture/09-gates-architecture.md). Regras próprias (`B<n>`) serão especificadas aqui a partir do Passo 10/11 (DP-05).

| Gate | Regra | Ferramenta | Subentrega | Violações atuais |
|---|---|---|---|---|
| [G1](G1.md) | Zero erro de tipo | `tsc` | 8.1 | Nenhuma conhecida (não verificado no Passo 2) |
| [G2](G2.md) | Lint sem erro e sem warning | ESLint + typescript-eslint | 8.2 | VIO-031, VIO-032 (033, 034 potenciais) |
| [G3](G3.md) | Testes unitários da API passam | Vitest | 8.3 | Nenhuma conhecida (não verificado no Passo 2) |
| [G4](G4.md) | Camada HTTP não acessa dados | dependency-cruiser | 8.4 | VIO-001..005 |
| [G5](G5.md) | Leitura de ambiente centralizada | ESLint, regra local `balcao/g5-env-access` | 8.5 | VIO-006..014 |
| [G6](G6.md) | Serviços independentes de HTTP | dependency-cruiser | 8.6 | VIO-015..018 |
| [G7](G7.md) | SDK de IA isolado | dependency-cruiser | 8.7 | VIO-019 |
| [G8](G8.md) | Front não importa código da API | dependency-cruiser | 8.8 | VIO-020, VIO-021 |
| [G9](G9.md) | Sem ciclos de import | dependency-cruiser | 8.9 | VIO-022 |
| [G10](G10.md) | Nada sem uso | knip | 8.10 | VIO-023..028 (029/030 conforme configuração) |

Mapeamento por unidade: U1/U2 `tsc` → G1 · U3 `eslint` → G2, G5 · U4 `vitest` → G3 · U5 `depcruise` → G4, G6, G7, G8, G9 · U6 `knip` → G10.

Regra transversal: o nome da regra na ferramenta começa com o ID (`g4-…`, `balcao/g5-…`); achado sem mapeamento é erro operacional, nunca descartado.
