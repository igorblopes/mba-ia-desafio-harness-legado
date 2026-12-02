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
