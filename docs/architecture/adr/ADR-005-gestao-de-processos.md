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

## Atualização do Passo 5 (2026-12-02)

Implementado e **validado para uma cópia** (status mantido Proposto até a validação adversarial do Passo 16). Ajustes: (1) a propriedade é validada por PID vivo + líder do próprio grupo + linha de comando registrada contendo o caminho da cópia; (2) processos da cópia sem registro são reportados e bloqueiam a subida, nunca são sinalizados; (3) a readiness do worker passou de "vivo após 3 s" para "linha de início + 2 intervalos de triagem sem erro"; (4) API/worker são reiniciados quando `api/.env` muda. API e worker ganharam tratamento de `SIGTERM`/`SIGINT`. Validação: OP-04, OP-07, OP-11, OP-23, OP-24 ([infrastructure/04](../../infrastructure/04-operational-validation.md)).

## Atualização do Passo 6 (2026-12-02)

Status: **Implementado e validado com duas e três cópias** (ISO-010, ISO-015, ISO-016, ISO-019, ISO-020).

- Ajuste: a propriedade de um processo exige que o binário registrado esteja **dentro** de `<raiz>/` (com separador). Antes bastava a linha de comando conter o texto da raiz — `/x/copia` aceitaria processos de `/x/copia-2` (prefixo comum). Encontrado na revisão do Passo 6, antes de causar dano.
- Trava local `.balcao/lock` (O_EXCL) impede `up`/`up` e `up`/`down` simultâneos na mesma cópia; dono morto ou PID reutilizado → trava abandonada. Sem trava global.
- Registros de PID vindos de outra cópia (diretório copiado) são classificados como "não pertence a esta cópia" e descartados sem sinal (ISO-019b).

## Atualização do Passo 16 (2026-12-03)

Status: **Implementado e validado adversarialmente** em Linux com três cópias simultâneas (A clone, B worktree com o mesmo nome de pasta, C com caminho que tem A como prefixo) — [isolation-validation](../../isolation-validation/README.md).

- **Readiness pelo dono do socket** (DEF-ISO-01, [INC-013](../../incidentes/INC-013.md)): a sondagem HTTP só conta se todo socket em escuta na porta for do grupo de processos do serviço (`portListener` em `harness/env/lib/processes.mjs`: `/proc/net/tcp{,6}` + descritores do grupo no Linux, `lsof` no macOS). Resposta de outro processo = conflito de porta: a subida encerra o processo que ela iniciou e realoca (ou falha, com porta definida por variável). `npm run status` marca FAILED. Alternativas descartadas: alterar `/api/health` para devolver o id da cópia (muda a resposta da API, proibido pelo brief); esperar um tempo fixo e reconferir o processo (frágil, depende de velocidade). Sem `/proc` nem `lsof` o resultado é "desconhecido" e vale o critério anterior (L-ISO-02).
- **Trava** (DEF-ISO-02, [INC-014](../../incidentes/INC-014.md)): o dono vivo da trava precisa estar em `<raiz>/` com separador, a mesma regra dos processos.
- Validado: registros forjados com PID de outra cópia e de processo externo, subida morta com SIGKILL, worker interrompido, banco parado por fora — nenhum processo de outra cópia ou externo foi sinalizado (ISO-ADV-PRC-001/003, JOB-002, FLT-001, EXT-001).
