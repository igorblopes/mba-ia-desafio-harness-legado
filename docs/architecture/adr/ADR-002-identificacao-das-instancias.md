# ADR-002 — Identificação das instâncias

## Status

Proposto (2026-12-01). Validação no Passo 6 (ISO-01, ISO-02).

## Contexto

Hoje o Compose usa o nome da pasta como projeto e todos os recursos são fixos (I-07, VIO-039). Duas cópias com o mesmo nome de pasta em lugares diferentes colidiriam. O avaliador cria a segunda cópia com `git worktree add ../copia-b`.

## Requisitos relacionados

RO-01..RO-05, RF-05, RF-06, CA-AMB-03, CA-AMB-04.

## Forças arquiteturais

Determinismo, ausência de configuração manual, diagnóstico legível, encerramento seguro.

## Alternativas consideradas

Sete alternativas avaliadas em [07 §1.1](../07-isolation-design.md): nome da pasta, hash do caminho, nome + hash, variável, UUID persistido, namespace por usuário, alocação sem ID.

## Decisão

`id = <slug(basename da raiz)>-<primeiros 8 hex de sha256(realpath da raiz)>`; sobrescrevível por `BALCAO_INSTANCE`; gravado em `.balcao/instance.json` e conferido a cada subida. Projeto Compose `balcao-<id>`; banco `balcao_<slug>_<hash>`.

## Justificativa

Único esquema que é ao mesmo tempo determinístico, sem colisão para pastas homônimas, legível e sem configuração.

## Consequências positivas

- Cada worktree/clone tem ID próprio automaticamente.
- `down` acha os recursos mesmo sem `.balcao/` (recalcula).

## Consequências negativas

- Mover a pasta muda o ID (instância antiga órfã até ser derrubada).

## Riscos

R-33 (pasta movida), R-39 (colisão de identificação, probabilidade desprezível).

## Estratégia de validação

ISO-01, ISO-02, ISO-14; teste unitário do cálculo do ID.

## Referências

[07](../07-isolation-design.md), T-11.

## Atualização do Passo 5 (2026-12-02)

Ainda **não implementado** (Passo 6). Ajuste provisório registrado: no Passo 5 o projeto Compose é o nome da pasta normalizado (igual ao padrão do Compose, preservando o volume `<pasta>_pgdata` da baseline), sempre passado com `-p`, e sobrescrevível por `BALCAO_COMPOSE_PROJECT`. `.balcao/instance.json` já existe e já é a fonte de `down`/`status`; o Passo 6 acrescenta `id`/`slug`. Decisão original preservada; nada validado. Ver [infrastructure/07](../../infrastructure/07-isolation-readiness.md).
