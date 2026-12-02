# 03 — Marcos de Validação

> Nenhum marco está concluído por estar planejado. Status inicial: M1 **em revisão** (este passo); demais **não iniciados**.

| Marco | Entregas | Critérios de entrada | Critérios de saída | Evidências | Depende de | Condições de bloqueio |
|---|---|---|---|---|---|---|
| M1 — Arquitetura definida | P3 | Passos 1 e 2 entregues | Documentos de arquitetura, ADRs, especificações e plano revisados pelo Igor; pendências registradas | Este conjunto de documentos + relatório do Passo 3 | — | Q-01 e aprovação dos derivados podem alterar escopo; Q-27 bloqueia só ADR-008 |
| M2 — Baseline estabelecida | P4 | M1; pré-requisitos instalados | Baseline registrada (tsc, unitários, integração, caixa-preta no original); lockfiles intactos; G1/G3 deixam de ser NÃO VERIFICADOS | `docs/evidence/P4-baseline.md` | M1 | Q-27 sem resposta (afeta fim de linha); falha de rede |
| M3 — Ambiente operacional | P5 | M2 | REP-01..04, 06, 09..13 e OP-01..04 conformes numa cópia; caixa-preta 51/51 | `docs/evidence/P5-*.md` | M2 | Seed ou migrations falhando |
| M4 — Isolamento implementado | P6 | M3 | Duas worktrees no ar com recursos distintos; derrubada independente (smoke) | `docs/evidence/P6-*.md` | M3 | Corrida de portas não resolvida |
| M5 — Gates obrigatórios configurados | P7, P8 | M2 | G1–G10 implementados; kit por regra 100% `barrada`; bateria por regra 100%; violações atuais = catálogo VIO | `docs/evidence/P8-G*.md` | M2 | TV-* refutado sem alternativa |
| M6 — Violações corrigidas | P9 | M4, M5 | `npm run gates` = 0; kit completo 19/19 com linha de base verde; caixa-preta 51/51; hook ativo e bloqueando `§FLX-7` | `docs/evidence/P9-*.md` | M4, M5 | DP-10 sem decisão; regressão na caixa-preta |
| M7 — Gates próprios implementados | P10, P11 | M6 | ≥ 2 regras B* com motivação, exemplo versionado e barradas | `docs/evidence/P11-*.md` | M6 | — |
| M8 — Governança validada | P12, P13, P14 | M7 | `AGENTS.md` ≤ 60 linhas e verificável; `CLAUDE.md` aponta; registro de incidentes ativo; GOV-01..08 conformes | `docs/evidence/P12-*.md`, `P14-*.md` | M7 | < 3 incidentes reais (pendência para o Igor, não bloqueio técnico) |
| M9 — Validação integrada | P15, P16, P17 | M7 (P15), M4 (P16), M8 | Bateria adversarial completa; ISO-01..14; regressão completa | `docs/evidence/P15..P17-*.md` | M4, M7, M8 | Lacuna de regra encontrada (volta a P8/P11) |
| M10 — Entrega homologada | P18, P19, P20 | M9 | Roteiro do avaliador em clone novo sem falha; fork público; `main` final; hashes válidos | `docs/evidence/P19-homologacao.md` | M9 | Falha em qualquer passo 1–9 do fluxo |

## Estado em 2026-12-02 (Passo 6)

M3 (P5) e o isolamento entre cópias (P6) implementados e validados em Linux; validação no Windows/WSL do Igor pendente (Q-27, Q-41). Evidências e IDs: cenários ISO-001..ISO-024 em [isolation/07](../isolation/07-isolation-validation.md) (os ISO-01..14 de M9 continuam como homologação adversarial do P16). Próximo: P7 (executor de gates), com o contrato de [isolation/10 §5](../isolation/10-isolation-summary.md).
