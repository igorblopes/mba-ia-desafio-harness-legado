# 02 — Requisitos documentais oficiais × README

> Passo 18, 2026-12-03. Fonte: [`ENUNCIADO.md`](../../ENUNCIADO.md), seções "3. Documentação que não mente", "4. Registro de incidentes", "Critérios de aceite", "Fluxo do avaliador" (passo 10) e "Entregável". IDs de requisito do catálogo [requirements/02](../requirements/02-requirements-catalog.md). Revisão: `11c9c48` + Passo 18.

## 1. Exigidos explicitamente pelo enunciado

| Requisito documental oficial | ID | Seção do README | Fonte canônica | Evidência | Status |
|---|---|---|---|---|---|
| Como rodar: pré-requisitos | RE-03 | [§2.1](../../README.md#21-pré-requisitos) | `package.json` (`engines`), `.nvmrc`, `harness/env/lib/preflight.mjs` | Pré-checagem real em EVD-P18-010 | ATENDIDO (versões validadas só em Linux) |
| Como rodar: comando de subir | RE-03 | [§2.2](../../README.md#22-instalação), [§2.3](../../README.md#23-subir) | `harness/env/up.mjs`, [context/operacao.md](../context/operacao.md) | EVD-P18-010/011 (clone limpo, 2 subidas) | ATENDIDO |
| Como rodar: comando de derrubar | RE-03 | [§2.8](../../README.md#28-derrubar) | `harness/env/down.mjs` | EVD-P18-070 (passos 8 e 10) | ATENDIDO |
| Como rodar: comando de gates | RE-03 | [§2.7](../../README.md#27-rodar-os-gates), [§5.3](../../README.md#53-executor-central) | `harness/gates/run.mjs`, [gates/02](../gates/02-gate-execution-contract.md) | EVD-P18-020/021 | ATENDIDO |
| Como rodar: o que a subida informa | RE-03 | [§2.4](../../README.md#24-o-que-a-subida-informa) | Saída de `npm run up` | EVD-P18-010 (saída real, caminho sanitizado) | ATENDIDO |
| Contas da seed | RE-04 | [§2.6](../../README.md#26-contas-da-seed) | `api/prisma/seed.ts` | EVD-P18-013 (login real das 3 contas) | ATENDIDO |
| Gates: G1–G10 e a ferramenta de cada | RE-05 | [§5.1](../../README.md#51-regras-e-ferramentas) | `harness/gates/registry.mjs`, configurações, [specifications/gates/](../specifications/gates/README.md) | EVD-P18-021 (`--list`), kit 19/19 | ATENDIDO |
| Gates: regras próprias e a ferramenta de cada | RE-05 | [§6](../../README.md#6-gates-próprios-b1b3) | [B1](../specifications/gates/B1.md), [B2](../specifications/gates/B2.md), [B3](../specifications/gates/B3.md), [ADR-016](../architecture/adr/ADR-016-regras-proprias-do-harness.md) | EVD-P18-021 | ATENDIDO |
| Motivação documentada de cada regra própria | RG-09 | [§6](../../README.md#6-gates-próprios-b1b3) (coluna "Por quê") | [gap-analysis/12](../gap-analysis/12-selected-custom-gates.md) | — | ATENDIDO |
| Como aplicar o exemplo de violação de cada regra própria | RE-05, RG-10 | [§7](../../README.md#7-como-aplicar-os-exemplos-de-violação) | `harness/violacoes/`, [gates/custom/06](../gates/custom/06-violation-demonstrations.md) | EVD-P18-030 (6/6 executados como escritos) | ATENDIDO |
| Decisões: como as cópias foram isoladas | RE-06 | [§4](../../README.md#4-isolamento-entre-cópias), [§8.1](../../README.md#81-como-as-cópias-foram-isoladas) | [isolation/10](../isolation/10-isolation-summary.md), ADR-002..006 | EVD-P18-070 | ATENDIDO |
| Decisões: como as violações existentes foram corrigidas | RE-06 | [§8.2](../../README.md#82-como-as-violações-que-já-existiam-foram-corrigidas) | [remediation/02](../remediation/02-violations-backlog.md), [remediation/04](../remediation/04-remediation-decisions.md) | Gates 13/13 (EVD-P18-020) | ATENDIDO |
| Decisões: o que mudou na documentação para agentes | RE-06 | [§8.4](../../README.md#84-o-que-mudou-na-documentação-para-agentes) | [context-engineering/06](../context-engineering/06-instruction-change-log.md) | — | ATENDIDO |
| Link para o registro de incidentes | RE-07 | [§10](../../README.md#10-registro-de-incidentes) | [docs/incidentes.md](../incidentes.md) | Link validado (EVD-P18-061) | ATENDIDO |
| README reescrito para humanos | RG (seção 3) | todo o README | — | Revisão do autor (não independente) | ATENDIDO, com a ressalva de revisão não independente |
| `AGENTS.md` ≤ 60 linhas, como índice (subir, derrubar, gates, contas, regras de camada, onde está o detalhe) | RG-01..03 | [§8.4](../../README.md#84-o-que-mudou-na-documentação-para-agentes), [§9](../../README.md#9-agentes-instruções-e-governança) | [AGENTS.md](../../AGENTS.md) | `wc -l` = 53; EVD-P18-050 | ATENDIDO (sem alteração no Passo 18) |
| `CLAUDE.md` aponta para o `AGENTS.md` | RG-05 | §8.4 | [CLAUDE.md](../../CLAUDE.md) | EVD-P18-050 | ATENDIDO |
| Todo comando e caminho do `AGENTS.md` existe e funciona | RG-04 | §9 | `harness/validation/check-docs.mjs` | `check-docs` 0 problemas (EVD-P18-050, EVD-P18-062) | ATENDIDO |
| Registro com ≥ 3 entradas, cada uma com hash de commit que existe e mexe no harness | RG-06..08 | §10 | [docs/incidentes.md](../incidentes.md) | 9 hashes distintos conferidos com `git show --stat` (EVD-P18-050) | ATENDIDO (13 de 15 entradas com hash) |

Total de requisitos documentais explícitos: **19**; atendidos: **19**; pendentes: **0**.

## 2. Requisito oficial não documental que a documentação precisa refletir

| Requisito | Situação real | Como o README trata |
|---|---|---|
| Hook bloqueia commit com erro de tipo e com variável sem uso num clone novo, depois da subida (Fluxo 7) | **NÃO ATENDIDO** na revisão `11c9c48`: `.githooks/pre-commit` com modo `100644`, ignorado pelo Git (EVD-P18-040). Com o bit de execução, bloqueia os dois (mesma evidência) | Bloqueio explícito no topo, em §1, §5.4, §12 e §13; não aparece como atendido. **Atualização 2026-12-08:** ATENDIDO desde `98bd64f` (bit commitado; dois commits bloqueados num clone novo, HOM-HOOK-003) |

## 3. Informações complementares de engenharia (não exigidas pelo enunciado)

Arquitetura (§3), acesso (§2.5), configurações (§2.9), executor e fail-closed (§5.3), efetividade dos gates (§5.2), ferramentas (§8.3), governança e sessões (§9), testes (§11), problemas comuns (§12), limitações (§13). Foram incluídas porque o roteiro do Passo 18 as pede para os públicos desenvolvedor, agente e mantenedor; nenhuma substitui uma seção exigida.
