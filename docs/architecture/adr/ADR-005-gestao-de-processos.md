# ADR-005 — Gestão de processos

## Status

Proposto (2026-12-01). Resolve DP-04 como proposta. Validação nos Passos 5 e 16.

## Contexto

API, worker e front hoje são iniciados à mão em terminais separados, sem encerramento gracioso (VIO-044). A subida precisa devolver o terminal (RO-09*) e a derrubada precisa encerrar tudo da cópia e nada de outra.

## Requisitos relacionados

RF-01, RF-03, RF-04, RO-09*, CA-AMB-01, CA-AMB-04.

## Forças arquiteturais

Confiabilidade do encerramento; simplicidade; sem dependências.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Containers para API/worker/front | Ver T-03 |
| pm2/concurrently | Dependência a mais; pm2 tem daemon global (estado compartilhado entre cópias) |
| Processos em primeiro plano | Prende o terminal |
| **`spawn` destacado com grupo de processos, PID + linha de comando registrados** | Sem dependência; encerramento por grupo |

## Decisão

Cada serviço é iniciado com `spawn(cmd, {detached: true})`, saída em `.balcao/logs/<svc>.log`, e registrado em `.balcao/run/<svc>.pid` com a linha de comando esperada. A derrubada só sinaliza PIDs vivos cuja linha de comando contém o caminho da cópia: `SIGTERM` ao grupo, espera, `SIGKILL`. API e worker ganham tratamento de `SIGTERM` (VIO-044). API sem `watch`.

## Justificativa

Atende "nenhum órfão" e "não afeta a outra" com mecanismos do SO, sem daemon global.

## Consequências positivas

- Terminal liberado; logs por serviço.
- PID reciclado não é morto por engano.

## Consequências negativas

- Código próprio de supervisão (sem reinício automático em caso de queda: `status` mostra degradado e `up` reconcilia).

## Riscos

R-21 (órfãos), R-37 (PID reciclado).

## Estratégia de validação

ISO-06, ISO-10, ISO-11, OP-04, CA-V9.4.

## Referências

[05](../05-operational-architecture.md), T-03, T-05.
