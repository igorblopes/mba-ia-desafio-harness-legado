# Documentação do Balcão e do harness

> Índice por finalidade (Passo 18, 2026-12-03). Ponto de entrada para pessoas: o [README](../README.md). Para agentes: o [AGENTS.md](../AGENTS.md) e o [mapa de contexto](context/README.md). Fonte de verdade dos requisitos: [`ENUNCIADO.md`](../ENUNCIADO.md).

Cada assunto tem uma fonte canônica (coluna "Canônico"); os demais documentos resumem e apontam para ela. Documentos marcados como **histórico** descrevem o estado de quando foram escritos (plano, código antigo, números da época) e não valem como instrução: quando contradizem um canônico, vale o canônico.

## 1. Primeiros passos

| Documento | Para quê | Canônico? |
|---|---|---|
| [README](../README.md) | Como rodar, contas, gates, exemplos de violação, decisões, incidentes, limitações | Sim (para pessoas) |
| [delivery/03 — guia do avaliador](delivery/03-evaluator-guide.md) | Os 11 passos do fluxo oficial, com comando, resultado esperado e evidência | Sim |
| [context/operacao.md](context/operacao.md) | Comandos, códigos de saída, isolamento, lockfiles, kit, Git, diagnóstico | Sim (comandos e diagnóstico) |
| [infrastructure/06](infrastructure/06-troubleshooting.md) | Mais casos de diagnóstico do ambiente | Complementar |

## 2. Arquitetura e decisões

| Documento | Para quê | Canônico? |
|---|---|---|
| [context/arquitetura.md](context/arquitetura.md) | Camadas e fronteiras do código atual (conferido com o código) | Sim |
| [architecture/adr/](architecture/adr/README.md) | ADR-001 a ADR-019 e o estado de cada um | Sim (decisões) |
| [architecture/01..16](architecture/01-architecture-drivers.md) | Arquitetura planejada no Passo 3 | Histórico (plano); ajustes registrados nos ADRs |
| [remediation/06](remediation/06-architecture-after-remediation.md) | Arquitetura da API depois da remediação | Complementar |
| [infrastructure/03](infrastructure/03-operational-lifecycle.md), [architecture/06](architecture/06-operational-contracts.md) | Ciclo de vida e contratos operacionais | Sim (contrato do ciclo de vida) |

## 3. Harness

| Documento | Para quê | Canônico? |
|---|---|---|
| [delivery/04 — catálogo de gates](delivery/04-gate-catalog.md) | G1–G10 e B1–B3: ferramenta, configuração, escopo, exceções, evidência | Sim (visão consolidada) |
| [specifications/gates/](specifications/gates/README.md) | Semântica, exemplos e correção de cada regra | Sim (por regra) |
| [gates/02](gates/02-gate-execution-contract.md), [gates/04](gates/04-result-and-exit-code-policy.md) | Contrato do executor e política de códigos | Sim |
| [gates/03](gates/03-gate-registry.md), [gates/07](gates/07-gate-extension-guide.md) | Catálogo do executor (histórico por passo) e como acrescentar um gate | Complementar |
| [gates/mandatory/](gates/mandatory/01-mandatory-gates-overview.md), [gates/custom/](gates/custom/01-custom-gates-overview.md) | Implementação e validação de G1–G10 (Passo 8) e B1–B3 (Passo 11) | Histórico com números da época; [gates/custom/06](gates/custom/06-violation-demonstrations.md) é canônico para as demonstrações |
| [isolation/10](isolation/10-isolation-summary.md), [isolation/03](isolation/03-resource-isolation-matrix.md) | Estratégia de isolamento e matriz de recursos | Sim |
| [infrastructure/](infrastructure/01-infrastructure-implementation.md) | Implementação da subida (Passo 5) | Complementar |

## 4. Governança dos agentes

| Documento | Para quê | Canônico? |
|---|---|---|
| [AGENTS.md](../AGENTS.md), [CLAUDE.md](../CLAUDE.md) | Instruções de nível 0 | Sim |
| [context/](context/README.md) | Mapa e contexto por área | Sim |
| [context-engineering/](context-engineering/README.md) | Diagnóstico e mudanças nas instruções (Passo 12), com o log em [06](context-engineering/06-instruction-change-log.md) | Sim (o que mudou e por quê) |
| [incidentes.md](incidentes.md), [incidentes/processo.md](incidentes/processo.md) | Registro de incidentes e processo | Sim |
| [incident-management/](incident-management/01-requisitos-e-fontes.md) | Como o registro foi montado (Passo 13) | Histórico |

## 5. Validações e evidências

| Documento | Para quê | Canônico? |
|---|---|---|
| [final-audit/](final-audit/README.md) | Auditoria final dos critérios de aceite e decisão de publicação (Passo 20) | Sim (aceite final) |
| [delivery/06 — índice de evidências](delivery/06-evidence-index.md) | Onde está cada evidência, por requisito e revisão | Sim |
| [homologation/](homologation/README.md) | Homologação em clones completamente novos e baseline de reprodutibilidade (Passo 19) | Sim (reprodutibilidade) |
| [regression/](regression/README.md) | Regressão integrada e baseline do Passo 17 | Sim (baseline integrada) |
| [adversarial-validation/](adversarial-validation/README.md) | Validação adversarial dos gates (Passo 15) | Sim |
| [isolation-validation/](isolation-validation/README.md) | Validação adversarial do isolamento (Passo 16) | Sim |
| [agent-evaluation/](agent-evaluation/README.md) | Avaliação prática com agentes (Passo 14) | Sim |
| [delivery/05](delivery/05-documentation-validation.md) | Validação desta documentação (comandos, exemplos, links, Quick Start) | Sim |
| [baseline/](baseline/13-baseline-summary.md) | Estado original antes do harness (Passo 4) | Histórico (referência de comparação) |

## 6. Requisitos, riscos e rastreabilidade

| Documento | Para quê | Canônico? |
|---|---|---|
| [requirements/02](requirements/02-requirements-catalog.md), [03](requirements/03-mandatory-gates.md), [04](requirements/04-acceptance-criteria.md) | Requisitos e critérios derivados do enunciado | Sim |
| [requirements/05](requirements/05-traceability-matrix.md) | Matriz de rastreabilidade | Sim |
| [requirements/06](requirements/06-open-questions.md) | Questões e decisões pendentes | Sim |
| [requirements/07](requirements/07-risk-register.md) | Registro de riscos | Sim |
| [delivery/02](delivery/02-official-delivery-requirements.md) | Requisitos documentais do enunciado × README | Sim |
| [delivery/07](delivery/07-limitations-risks-and-pending.md) | Limitações, bloqueios e pendências consolidados | Sim (visão de entrega) |
| [gap-analysis/](gap-analysis/17-gap-analysis-summary.md) | Gaps e escolha das regras próprias (Passo 10); catálogo vivo em [05](gap-analysis/05-gap-catalog.md) | Sim (catálogo de gaps) |

## 7. Histórico

| Pasta | Conteúdo |
|---|---|
| [discovery/](discovery/01-repository-assessment.md) | Engenharia reversa do Balcão original (Passo 2), inclusive o catálogo de violações VIO-001..049 |
| [planning/](planning/01-implementation-plan.md) | Plano dos Passos 4–20 (Passo 3) |
| [baseline/](baseline/01-repository-baseline.md) | Baseline original (Passo 4) |
| [remediation/](remediation/12-remediation-summary.md) | Correção das violações preexistentes (Passo 9) |
| [gates/mandatory/07](gates/mandatory/07-existing-violations-backlog.md), [remediation/02](remediation/02-violations-backlog.md) | Backlog e resolução das violações |
| [delivery/01](delivery/01-documentation-audit.md) | Auditoria documental do Passo 18 (inventário, inconsistências, decisões) |
| [delivery/08](delivery/08-summary-and-next-step.md) | Resumo do Passo 18 e preparação da homologação em clone limpo |
