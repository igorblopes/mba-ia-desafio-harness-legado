# ADR-006 — Configuração gerada e ligação front–API

## Status

Proposto (2026-12-01). Validação no Passo 6.

## Contexto

O front aponta para `http://localhost:4000` (padrão de `VITE_API_URL`) e a API aceita só a origem `http://localhost:5173` (CORS fixo, VIO-037, Q-30). Com portas por cópia, os dois precisam saber o endereço um do outro.

## Requisitos relacionados

RF-17, RO-05, RA-02, CA-AMB-03.

## Forças arquiteturais

Sem mudar o comportamento HTTP; leitura de ambiente só em `config/` (G5).

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Proxy do Vite (`/api` → API) | Muda o caminho das chamadas do front e o comportamento de anexos |
| CORS liberado para `*` | Muda o comportamento de segurança |
| **`api/.env` gerado (com nova chave `CORS_ORIGIN`) + `VITE_API_URL` no ambiente do Vite** | Mínimo e explícito |

## Decisão

A subida gera/atualiza `api/.env` com as chaves gerenciadas de [06 §3](../06-operational-contracts.md) (preservando as demais) e inicia o Vite com `VITE_API_URL=http://localhost:<P_api>`. `CORS_ORIGIN` passa a ser lida em `api/src/config/`, com padrão igual ao valor fixo atual.

## Justificativa

Preserva o contrato HTTP e os padrões atuais para quem não usa o harness.

## Consequências positivas

- Login pelo front funciona em todas as cópias.
- Uso manual antigo continua funcionando.

## Consequências negativas

- Uma variável nova (documentada no `.env.example`).
- O front precisa ser aberto por `localhost` (como hoje).

## Riscos

R-26 (CORS por cópia × contrato HTTP), R-40 (chaves do usuário sobrescritas — mitigado pelo merge).

## Estratégia de validação

ISO-05, REP-08, CA-V2.3.

## Referências

[06 §3](../06-operational-contracts.md), [07](../07-isolation-design.md).

## Atualização do Passo 6 (2026-12-02) — implementado, com uma decisão nova

Status: **Implementado e validado** (ISO-005, ISO-011, ISO-012, ISO-019).

- `CORS_ORIGIN` criada em `api/src/config/env.ts` (padrão `http://localhost:5173`, o valor fixo histórico) e usada em `api/src/http/app.ts`; `api/.env.example` atualizado. Contrato HTTP inalterado (caixa-preta 51/51 nas duas cópias).
- A subida só declara READY depois de conferir que a API responde `Access-Control-Allow-Origin` igual à origem do front da cópia.
- `UPLOAD_DIR` virou chave gerenciada com política (derivada se ausente, igual ao modelo ou de qualquer `…/.balcao/uploads`; caminho do usuário preservado com aviso).
- **Nova decisão (sem determinação direta no brief)**: `JWT_SECRET` por cópia (`dev-secret-<id>`), com a mesma política de preservação do valor do usuário. Evidência: `requireAuth` só verifica a assinatura e usa `sub`/`role` do token sem consultar o banco; com o segredo comum, um token de admin emitido por A era aceito pela API de B. Alternativas: manter compartilhado e documentar (descartada: interferência real entre cópias), conferir o usuário no middleware (descartada: muda código de negócio/comportamento HTTP, fora do escopo). Consequência: tokens emitidos antes da 1ª subida do Passo 6 deixam de valer (8 h de validade, basta entrar de novo).
- Política de `.env` copiado de outra cópia: chaves gerenciadas regravadas, `UPLOAD_DIR`/`JWT_SECRET` no formato gerado de outra cópia regenerados (ISO-019b).
- Detalhes: [docs/isolation/01 §4](../../isolation/01-isolation-implementation.md).
