# 13 — Arquitetura de Registro de Incidentes

> **Implementado no Passo 13 com ajustes** ([ADR-014 §Implementação](adr/ADR-014-incidentes-e-evidencias.md#implementação-passo-13-2026-12-02)). Vigente: registro em [docs/incidentes.md](../incidentes.md), processo em [docs/incidentes/processo.md](../incidentes/processo.md). Este documento é o plano do Passo 3 (histórico); a frase "nenhum incidente é registrado nesta etapa" vale só para o Passo 3.

> Requisitos: RG-06 (arquivo que registra **pelo menos três erros reais** de agentes), RG-07 (o que aconteceu, qual mudança no harness impede a repetição e **hash do commit** dessa mudança), RE-07 (README linka o registro), REC-07/REC-08, DP-08, Q-24, Q-25 ([requirements/06](../requirements/06-open-questions.md)). Decisão: [ADR-014](adr/ADR-014-incidentes-e-evidencias.md). Implementação: Passo 13.
> **Nenhum incidente é registrado nesta etapa.** O registro nasce vazio e só recebe ocorrências reais.

## 1. Localização e formato

| Item | Decisão proposta | Motivo |
|---|---|---|
| Local | **Um arquivo**: `docs/incidentes.md` (o exemplo do brief) | RG-06 fala em "um arquivo"; seguir o exemplo elimina dúvida para o avaliador (Q-24 continua aberta, mas a escolha atende às duas leituras) |
| Formato | Markdown: cabeçalho com processo e índice; uma seção `## INC-NNN — título` por incidente, começando por um bloco de metadados YAML e seguida de texto | Legível por humanos e agentes; sem serviço externo |
| Identificador | `INC-NNN`, sequencial | Simples |
| Concorrência | Trabalho paralelo em cópias/worktrees pode gerar o mesmo número; resolve-se no merge renumerando o mais novo (texto, sem impacto em código) | Volume pequeno |
| Hash do commit | O incidente cita o hash do commit que **introduziu a prevenção** (RG-07). Como o hash só existe depois do commit, a entrada é completada num commit seguinte de documentação | O hash não pode ser do próprio commit que o contém |
| Preservação dos hashes | Sem squash/rebase/force push na `main` depois de registrar hashes (REC-07, Q-25) | O avaliador precisa achar o commit no histórico (`§FLX-10`) |

Markdown estruturado **é suficiente**: o volume esperado é pequeno, sem SLA nem fluxo multiusuário. Ferramentas externas (issues, Jira) foram descartadas.

## 2. Estrutura de cada entrada

```yaml
id: INC-NNN
title: <título curto>
date: AAAA-MM-DD
kind: agente | harness | ambiente        # quem/o que falhou
context: <tarefa, passo, ferramenta/agente usado>
expected_behavior: <o que devia acontecer>
actual_behavior: <o que aconteceu>
related_rules: [G4, B2]
related_requirements: [RA-01]
related_adrs: [ADR-009]
root_cause: <causa raiz>
detection: gate | hook | teste | revisão | avaliador | humano
harness_gap: <por que o harness não preveniu ou detectou antes>
correction: <ação corretiva no código>
prevention: <mudança no harness: gate, hook, script ou documento>
prevention_commit: <hash>                # exigido por RG-07
evidence: [docs/evidence/...]
status: aberto | em análise | resolvido | descartado
```

## 3. O que é e o que não é incidente

| Categoria | Vai para | Exemplo |
|---|---|---|
| Violação preexistente | `discovery/11` (VIO-*), corrigida no Passo 9 | `any` no código original |
| **Incidente real** | `docs/incidentes.md` | Um agente usou `eslint-disable` para passar; uma regra deixou passar import de tipo; a subida derrubou o banco de outra cópia |
| Violação plantada para teste | `docs/evidence/` (resultado do teste), **não** é incidente | Arquivo do kit `G04-a` |
| Defeito do próprio harness | `docs/incidentes.md` com `kind: harness` | Parser ignorando um tipo de achado |
| Oportunidade de melhoria | `requirements/06` (pergunta) ou backlog do plano | Hook mais rápido |

Critérios de abertura: (a) um agente produziu um erro que chegou ao working tree e foi detectado (por gate, hook, teste ou revisão) ou não foi detectado e deveria; (b) um gate deu falso positivo/negativo comprovado; (c) um agente seguiu uma instrução e o resultado foi errado; (d) uma operação do harness afetou outra cópia ou dados do usuário.

Critério de resolução: correção feita **e** prevenção implementada e commitada (hash registrado), com evidência.

**RG-06 exige três erros reais de agentes.** O plano não garante que eles ocorram; prevê-se registrar no momento em que acontecem (REC-08) durante os Passos 5–17, quando agentes fazem a maior parte do trabalho. Se ao chegar ao Passo 18 houver menos de três, isso é registrado como **pendência para o Igor** (R-36) — **nunca** se fabrica incidente.

## 4. Ciclo de aprendizado

```mermaid
flowchart LR
    D[Detecção] --> R[Registrar INC na hora]
    R --> C[Causa raiz]
    C --> P{Prevenível por máquina?}
    P -->|Sim| G[Regra nova B n ou ajuste de regra<br/>+ exemplo em harness/violacoes]
    P -->|Não| I[Ajustar AGENTS.md / especificação / script]
    G & I --> K[Commit da prevenção]
    K --> H[Registrar hash no INC]
    H --> V[Validar: exemplo barrado, gates verdes]
    V --> F[Fechar INC com evidência]
```

| Relação | Como |
|---|---|
| Requisitos | `related_requirements`; requisito novo revelado entra em `requirements/02` com novo ID, marcado como derivado |
| Regras | `related_rules`; regra nova cita o INC de origem na especificação |
| ADRs | Se a prevenção muda uma decisão, novo ADR que substitui o anterior |
| Evidências | `evidence` aponta para `docs/evidence/` |
| Instruções | Alteração no `AGENTS.md` cita o INC na mensagem do commit; GOV-04..07 refeitos em sessão nova ([12 §6](12-agent-governance-design.md)) |
| Avaliação de novo enforcement | Pergunta fixa na análise: "um gate teria pegado isto?" Se sim e custo baixo, vira regra própria (decisão registrada no INC) |

## 5. Pendências

- Q-24 (nome obrigatório?) e Q-25 (hashes sobrevivem ao merge?) seguem abertas; a proposta acima atende à leitura mais restritiva das duas.
- DP-08 fica como **Proposto** até a confirmação do Igor.
