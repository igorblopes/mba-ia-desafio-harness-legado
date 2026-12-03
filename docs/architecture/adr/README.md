# Architecture Decision Records

> Formato: o modelo do roteiro do Passo 3 (Status, Contexto, Requisitos, Forças, Alternativas, Decisão, Justificativa, Consequências, Riscos, Validação, Referências).
> **Todas as decisões estão com status "Proposto".** Nenhuma foi aceita: dependem de validação técnica (Passos 4–8) e, quando indicado, de resposta do Igor.

| ADR | Título | Status |
|---|---|---|
| [ADR-001](ADR-001-arquitetura-geral-do-harness.md) | Arquitetura geral do harness | Proposto (2026-12-01) |
| [ADR-002](ADR-002-identificacao-das-instancias.md) | Identificação das instâncias | Proposto (2026-12-01) |
| [ADR-003](ADR-003-gerenciamento-de-portas.md) | Gerenciamento de portas | Proposto (2026-12-01) |
| [ADR-004](ADR-004-persistencia-e-recursos-por-copia.md) | Persistência e recursos por cópia | Proposto (2026-12-01) |
| [ADR-005](ADR-005-gestao-de-processos.md) | Gestão de processos | Proposto (2026-12-01) |
| [ADR-006](ADR-006-configuracao-gerada-e-ligacao-front-api.md) | Configuração gerada e ligação front–API | Proposto (2026-12-01) |
| [ADR-007](ADR-007-instalacao-reproduzivel-e-lockfiles.md) | Instalação reproduzível e lockfiles | Proposto (2026-12-01) |
| [ADR-008](ADR-008-politica-de-fim-de-linha.md) | Política de fim de linha | **Proposto — bloqueado por Q-27** (WSL ou Windows) |
| [ADR-009](ADR-009-executor-de-gates.md) | Executor de gates | Proposto (2026-12-01); executor implementado no Passo 7 com ajustes registrados no próprio ADR (sequencial, perfis adiados, 130/143) |
| [ADR-010](ADR-010-selecao-de-ferramentas-de-gate.md) | Seleção de ferramentas de gate | Proposto (2026-12-01) |
| [ADR-011](ADR-011-hook-pre-commit.md) | Hook de pre-commit | Proposto (2026-12-01) |
| [ADR-012](ADR-012-validacao-dos-gates.md) | Validação dos gates (kit e bateria adversarial) | Proposto (2026-12-01) |
| [ADR-013](ADR-013-governanca-e-documentacao-para-agentes.md) | Governança e documentação para agentes | Proposto (2026-12-01) |
| [ADR-014](ADR-014-incidentes-e-evidencias.md) | Incidentes e evidências | Proposto (2026-12-01); implementado no Passo 13 com ajustes registrados no próprio ADR (detalhe em `docs/incidentes/`, severidade, ciclo de vida, `ACT-*`) |
| [ADR-015](ADR-015-camadas-da-api-composicao-e-erros-de-dominio.md) | Camadas da API: raiz de composição, erros de domínio e configuração | Proposto (2026-12-02); implementado e validado no Passo 9 |

Ciclo de vida: Proposto → Aceito (após validação registrada em `docs/evidence/`) → Substituído (por ADR novo que o referencia). Um ADR aceito não é editado; muda-se com um novo.

Decisões **não** tomadas nesta etapa: regras próprias (DP-05, Passo 10); prompt da sugestão de resposta (DP-10: decidido provisoriamente no Passo 9, DEC-P9-03); fim de linha (aguarda Q-27); aprovação dos requisitos derivados e "nove passos" × 11 (Q-01).

## Atualização do Passo 10 (2026-12-02)

| ADR | Título | Status |
|---|---|---|
| [ADR-016](ADR-016-regras-proprias-do-harness.md) | Regras próprias do harness (B1, B2, B3) | Proposto (2026-12-02); especificadas, não implementadas — Passo 11 |

DP-05 deixa de estar "não tomada": está **proposta** no ADR-016, aguardando aprovação do Igor (Q-P10-01).

## Atualização do Passo 12 (2026-12-02)

| ADR | Título | Status |
|---|---|---|
| [ADR-017](ADR-017-arquitetura-de-contexto-para-agentes.md) | Arquitetura de contexto para agentes (`AGENTS.md` como nível 0, `CLAUDE.md` com `@AGENTS.md`, `docs/context/`) | Proposto (2026-12-02); implementado e validado estruturalmente no Passo 12; validação comportamental no Passo 14 |

ADR-013 recebeu nota de implementação. Observação: a pasta `docs/evidence/` citada no ciclo de vida acima não existe; as evidências de cada passo ficam fora do repositório e nos documentos de validação de cada pasta (Q-P12-03).

## Atualização do Passo 15 (2026-12-03)

| ADR | Título | Status |
|---|---|---|
| [ADR-018](ADR-018-validacao-adversarial-e-unidades-obrigatorias.md) | Validação adversarial do enforcement, escopo pela regra e unidades obrigatórias | Proposto (2026-12-03); implementado e validado no Passo 15, sem commit |

## Atualização do Passo 17 (2026-12-03)

| ADR | Título | Status |
|---|---|---|
| [ADR-019](ADR-019-regressao-funcional-integrada.md) | Regressão funcional integrada fora dos gates, com oráculo independente (`harness/regression/`, `npm run test:regression`) | Proposto (2026-12-03); implementado e executado no Passo 17, sem commit |

## Consolidação do Passo 18 (2026-12-03)

Nenhum ADR mudou de status neste passo: aceitar uma decisão é escolha do Igor (Q-P12-03). A tabela abaixo diz, para cada um, o que de fato existe na revisão `11c9c48`, para que "Proposto" não seja lido como "não implementado". Nenhuma justificativa histórica foi reescrita.

| ADR | Decisão | Na implementação atual | Validação | Status formal |
|---|---|---|---|---|
| 001 | Arquitetura geral (`harness/`, comandos na raiz) | Implementado | P5–P17 | Proposto |
| 002 | Identidade por caminho | Implementado como decidido | `test:isolation`, P16 | Proposto |
| 003 | Portas | Implementado **com ajuste** (sequência por cópia na faixa 20000–32767 no lugar da porta 0; ver o próprio ADR e isolation/10) | ISO-005, ISO-018, P16 | Proposto (ajustado no P6) |
| 004 | Um Postgres por cópia | Implementado | ISO-006..008 | Proposto |
| 005 | Gestão de processos | Implementado; readiness pelo dono da porta (P16, INC-013) | ISO-019, ISO-ADV-PRT | Proposto |
| 006 | Configuração gerada | Implementado; JWT por cópia (decisão nova do P6) | ISO-012 | Proposto |
| 007 | `npm ci` e lockfiles | Implementado | P4–P18 (lockfiles preservados) | Proposto |
| 008 | Fim de linha | **Não decidido** (bloqueado por Q-27); repositório sem `.gitattributes` | — | Proposto — bloqueado |
| 009 | Executor de gates | Implementado com ajustes registrados | `test:gates` 80/80 | Proposto |
| 010 | Ferramentas de gate | Implementado (tsc, ESLint, Vitest, dependency-cruiser, knip) | kit 19/19 | Proposto |
| 011 | Hook de pre-commit | Implementado, **mas ignorado pelo Git no Linux/macOS** enquanto o modo for `100644` (ACT-017) | EVD-P18-040 | Proposto |
| 012 | Validação dos gates | Implementado (kit, `test:mandatory`, `test:custom`, `test:adversarial`) | P8, P11, P15 | Proposto |
| 013 | Governança e documentação para agentes | Implementado (refinado pelo ADR-017) | P12, P14 | Proposto |
| 014 | Incidentes | Implementado com ajustes registrados | P13–P18 | Proposto |
| 015 | Camadas da API | Implementado | P9, P17 | Proposto |
| 016 | Regras próprias B1–B3 | Implementado | P11, P15 | Proposto |
| 017 | Arquitetura de contexto | Implementado | P12, P14 | Proposto |
| 018 | Validação adversarial e unidades obrigatórias | Implementado | P15 | Proposto |
| 019 | Regressão integrada fora dos gates | Implementado | P17 | Proposto |

Nenhum ADR foi substituído ou rejeitado; os ajustes feitos durante a implementação estão registrados dentro de cada ADR. A pasta `docs/evidence/` citada no ciclo de vida acima não existe: as evidências ficam nos pacotes de cada passo e são indexadas em [delivery/06](../../delivery/06-evidence-index.md).
