# ADR-014 — Incidentes e evidências

## Status

Proposto (2026-12-01). Resolve DP-08 como proposta (Q-24/Q-25 seguem abertas).

## Contexto

RG-06..RG-08 exigem um arquivo com pelo menos três erros reais de agentes, cada um com o hash de um commit do harness existente no histórico. A conformidade com os CAs precisa de evidência reproduzível.

## Requisitos relacionados

RG-06..RG-08, RE-07, CA-DOC-04, REC-07, REC-08.

## Forças arquiteturais

Rastreabilidade; nada fabricado; nada sensível versionado.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Issues do GitHub | Fora do repositório; o avaliador lê arquivo |
| Um arquivo por incidente | Diverge de "um arquivo" |
| **`docs/incidentes.md` + `docs/evidence/` com resumos** | Simples e versionado |

## Decisão

Registro único em `docs/incidentes.md` com a estrutura de [13 §2](../13-incident-management-design.md); evidências como resumos por marco em `docs/evidence/` ([planning/04](../../planning/04-evidence-strategy.md)); sem reescrever histórico da `main` após registrar hashes.

## Justificativa

Segue o exemplo do brief e mantém a ligação erro → mudança → commit.

## Consequências positivas

- O avaliador confere com `git show --stat`.

## Consequências negativas

- Hash exige um commit posterior de documentação.
- Três incidentes reais não são garantidos.

## Riscos

R-11 (hashes de incidentes inválidos), R-36 (menos de três incidentes reais).

## Estratégia de validação

CA-V10.4; revisão das evidências por marco.

## Referências

[13](../13-incident-management-design.md), [planning/04](../../planning/04-evidence-strategy.md), T-13.

## Implementação (Passo 13, 2026-12-02)

Status continua **Proposto** até a aprovação do Igor (Q-P13-01). O que foi implementado e o que mudou em relação à decisão acima:

| Item | Decisão original | Implementado | Motivo |
|---|---|---|---|
| Local | `docs/incidentes.md`, arquivo único | `docs/incidentes.md` continua sendo **o** registro (índice + as três informações do brief por entrada); o detalhe de cada incidente fica em `docs/incidentes/INC-NNN.md` | Com 10 incidentes e análise de causa e barreiras, um arquivo único passaria de 1.500 linhas; o avaliador acha tudo o que o brief pede no arquivo principal. Resolve Q-P12-02 como recomendado |
| Formato da entrada | Bloco YAML + texto | Tabela de identificação + seções do [modelo](../../incidentes/modelo.md) | Legível no GitHub sem renderizar YAML; os mesmos campos do [13 §2](../13-incident-management-design.md) estão presentes |
| Estados | aberto / em análise / resolvido / descartado | OPEN, TRIAGED, INVESTIGATING, MITIGATED, ACTIONS DEFINED, VALIDATING, RESOLVED, CLOSED, REOPENED ([processo §6](../../incidentes/processo.md#6-ciclo-de-vida)) | Separar "corrigido" (RESOLVED, com hash) de "prevenção validada" (CLOSED) |
| Classificação | `kind: agente/harness/ambiente` | Taxonomia de 12 categorias + SEV-1..SEV-4 com justificativa | Identificar padrões e dosar a análise |
| Ações | Campo `prevention` | Backlog `ACT-NNN` em [acoes.md](../../incidentes/acoes.md) | Acompanhar ações pendentes e sua validação |
| Evidências | `docs/evidence/` | Referências rastreáveis no próprio registro (commit, arquivo, documento da época) + IDs `EVD-P*` dos pacotes de cada passo, fora do repositório | `docs/evidence/` não existe (Q-P12-03); evitar logs no fork público |
| Hash | Commit que introduziu a prevenção, completado num commit seguinte | Igual. Registros retrospectivos citam os commits dos Passos 6–12 que já contêm a prevenção | — |
| Histórico | Sem squash/rebase/force push após registrar hashes | Igual | R-11 |

Decisões tomadas sem determinação direta no brief: severidade, taxonomia, ciclo de vida, `ACT-*`, documentos individuais, indicadores, regra de encerramento (prevenção só por instrução fica RESOLVED até a validação comportamental). Política de aceitação de risco: só com justificativa escrita no incidente e sem contrariar requisito obrigatório; SEV-1/SEV-2 não fecham com prevenção só no backlog.
