# Especificações dos Gates

> **Para agentes:** em cada especificação, vale a seção "Implementação efetiva" (G1–G10) ou §0 e §7 (B1–B3). As colunas "Violações atuais" abaixo e as seções "Planejamento original", "planejado" e de sondagem são histórico: hoje `npm run gates` não acusa nenhuma violação. Resumo preventivo de todas as regras: [docs/context/gates.md](../../context/gates.md).

> Uma especificação por regra obrigatória. **Passo 8: as dez estão implementadas e validadas**; cada arquivo começa pela "Implementação efetiva" e preserva abaixo o planejamento do Passo 3. Contrato comum e formato de saída: [architecture/09](../../architecture/09-gates-architecture.md). Regras próprias (`B<n>`): B1, B2, B3, implementadas no Passo 11 (seção no fim).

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

## Estado no Passo 8 (2026-12-02)

| Gate | Unidade(s) reais | Cenários | Kit | Violações detectadas na execução integral |
|---|---|---|---|---|
| G1 | `tsc-api`, `tsc-web` | 11 | 2/2 | Nenhuma |
| G2 | `eslint`, `config-eslint` | 21 | 3/3 | 36 mensagens, 16 arquivos (VIO-031..033, VIO-050) |
| G3 | `vitest-api` | 12 | 1/1 | Nenhuma (33/33) |
| G4 | `depcruise`, `config-depcruise` | 17 | 2/2 | 5 arquivos (VIO-001..005) |
| G5 | `eslint`, `config-eslint` | 19 | 2/2 | 9 arquivos (VIO-006..014) |
| G6 | `depcruise`, `config-depcruise` | 12 | 2/2 | 4 arquivos (VIO-015..018) |
| G7 | `depcruise`, `config-depcruise` | 9 | 1/1 | 1 (VIO-019) |
| G8 | `depcruise`, `config-depcruise` | 7 | 1/1 | 2 (VIO-020, VIO-021) |
| G9 | `depcruise`, `config-depcruise` | 9 | 2/2 | 2 arquivos (VIO-022) |
| G10 | `knip-api`, `knip-web`, `config-knip` | 14 | 3/3 | 16 linhas (VIO-023..030, VIO-051) |

Consolidado: [gates/mandatory](../../gates/mandatory/01-mandatory-gates-overview.md). As unidades U1..U6 do planejamento viraram as unidades acima; as de integridade (`config-*`) são acréscimo do Passo 8 (ADR-010, atualização).

## Regras próprias (Passo 10, 2026-12-02)

**Implementadas e validadas no Passo 11** (estado abaixo é o da sonda do Passo 10; as violações foram corrigidas; detalhes em [gates/custom](../../gates/custom/01-custom-gates-overview.md)). Aprovação formal pendente (Q-P10-01). Seleção: [gap-analysis/12](../../gap-analysis/12-selected-custom-gates.md); decisão: [ADR-016](../../architecture/adr/ADR-016-regras-proprias-do-harness.md).

| Regra | Nome | Ferramenta | Subentrega | Violações atuais (sonda) |
|---|---|---|---|---|
| [B1](B1.md) | Sem valor de instância fixo fora de `config/` | ESLint, regra local `balcao/b1-valor-de-instancia-fixo` | 11.2 | Nenhuma |
| [B2](B2.md) | Banco só pelos repositórios, ligados nas raízes de composição | dependency-cruiser, regras `b2-*` | 11.3 | `api/src/jobs/triage-worker.ts` (VIO-041) |
| [B3](B3.md) | Rede e sessão do front só em `web/src/api/` | ESLint, regra local `balcao/b3-rede-fora-da-camada-api` | 11.4 | `web/src/pages/TicketDetailPage.tsx` (VIO-047) |
