# ADR-003 — Gerenciamento de portas

## Status

Proposto (2026-12-01). Validação no Passo 6.

## Contexto

API (4000), front (5173, `strictPort`) e Postgres (5432) são fixos (VIO-036). Duas cópias não sobem juntas.

## Requisitos relacionados

RO-01, RF-02, RF-05, CA-AMB-03.

## Forças arquiteturais

Sem configuração manual; estabilidade entre subidas; condições de corrida.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Faixas fixas por índice/hash | Colisões entre hashes; esgotamento |
| Porta definida pelo usuário | Passo extra (viola CA-AMB-01) |
| Porta 0 (SO escolhe) a cada subida | Endereço muda sempre; front perde a URL |
| **Porta livre escolhida pelo SO na 1ª subida, persistida e revalidada** | Estável e automática |

## Decisão

Na primeira subida, cada serviço recebe uma porta livre obtida abrindo um socket em porta 0 em `127.0.0.1` e fechando-o; as portas são gravadas em `instance.json`. Nas subidas seguintes reutiliza-as se livres (ou ocupadas pelos próprios processos da cópia); senão realoca e informa. Vite com `--strictPort`; Postgres publicado em `127.0.0.1`.

## Justificativa

Automático, estável e sem coordenação global.

## Consequências positivas

- Nenhuma configuração; mesma URL entre subidas.

## Consequências negativas

- Janela de corrida entre testar e usar a porta (tratada por detecção de `EADDRINUSE` e uma realocação).

## Riscos

R-34 (corrida de portas).

## Estratégia de validação

ISO-01, ISO-07, ISO-08, ISO-09.

## Referências

[07](../07-isolation-design.md), [05 §7](../05-operational-architecture.md), T-04.

## Atualização do Passo 5 (2026-12-02)

Ainda **não implementado** (Passo 6). As três portas estão centralizadas em `harness/env/lib/context.mjs` e são parametrizáveis por `BALCAO_API_PORT`, `BALCAO_WEB_PORT`, `BALCAO_DB_PORT` (padrões 4000/5173/5432). Porta ocupada por terceiros hoje gera falha com mensagem (OP-19), sem realocação. O Vite já roda com `--strictPort`.

## Atualização do Passo 6 (2026-12-02) — decisão ajustada

Status: **Implementado com ajuste e validado** (ISO-004, ISO-005, ISO-018, ISO-022). Implementação: `harness/env/lib/ports.mjs` + `up.mjs`.

**O que mudou**: em vez de pedir a porta 0 ao sistema operacional, cada serviço usa a primeira porta livre de uma **sequência determinística por cópia** na faixa 20000–32767: `20000 + (sha256("<id>:<serviço>:<i>") mod 12768)`, i = 0..63. Precedência mantida: `BALCAO_*_PORT` > porta gravada (livre ou da própria cópia) > sequência.

**Evidência que motivou**: a porta 0 entrega portas da faixa efêmera (Linux 32768–60999, Windows 49152–65535). Persistir uma porta efêmera para reuso a faz competir depois com conexões de saída e, no Windows/WSL, com faixas reservadas pelo Hyper-V/Docker Desktop. A faixa escolhida está fora das duas.

**Alternativas reavaliadas**: porta 0 (descartada pelo motivo acima); faixas fixas por índice (descartada no Passo 3: lista fixa, colisões); sequência por id (escolhida: determinística, diferente entre cópias, sem lista fixa).

**Corrida**: a verificação (conexão + bind em 127.0.0.1 e ::) não reserva; a colisão no uso (`EADDRINUSE`, Vite `--strictPort`, "port is already allocated" do Compose) dispara realocação, **até 3 tentativas por serviço**. Porta explícita ocupada nunca é realocada (código 1). Nenhum processo externo é encerrado. Validado com janela de corrida injetada (`BALCAO_TEST_RACE`, só testes) — ISO-018c.

**Consequências**: mesmas URLs entre subidas; primeira subida não usa mais 4000/5173/5432 (o uso manual sem harness continua com esses padrões). Contratos afetados: [architecture/05 §7](../05-operational-architecture.md) (tratamento de corrida: agora ≤ 3 realocações, não 1), [infrastructure/02](../../infrastructure/02-environment-configuration.md). Detalhes: [docs/isolation/04](../../isolation/04-network-and-port-management.md).

## Atualização do Passo 16 (2026-12-03)

Sem mudança de estratégia. A validação adversarial confirmou a sequência por cópia e a realocação no uso, inclusive com porta gravada tomada por outra cópia (ISO-ADV-PRT-003) e com a mesma porta explícita disputada por duas subidas sobrepostas (CON-004: em 3/3 tentativas uma cópia subiu e a outra falhou citando `BALCAO_WEB_PORT`). A detecção da corrida passou a usar também o dono do socket em escuta (ADR-005, DEF-ISO-01), porque um processo que **responde** na porta fazia a sondagem passar antes de o processo da cópia morrer.
