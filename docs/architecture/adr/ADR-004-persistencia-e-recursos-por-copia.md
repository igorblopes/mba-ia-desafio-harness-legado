# ADR-004 — Persistência e recursos por cópia

## Status

Proposto (2026-12-01). Resolve DP-01 como proposta. Validação nos Passos 6 e 16.

## Contexto

Banco, volume e pasta de anexos são compartilhados hoje (I-06..I-11, I-16). Q-02 pergunta se um Postgres compartilhado é aceitável.

## Requisitos relacionados

RO-02, RO-03, RF-04, RF-05, CA-AMB-03, CA-AMB-04.

## Forças arquiteturais

Isolamento completo × consumo de recursos; "derrubar tudo que a subida iniciou" sem afetar a outra cópia.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Postgres compartilhado, banco por cópia | Derrubar uma cópia não pode parar o servidor comum; quem sobe o servidor? |
| Schema por cópia | Mesmo problema + Prisma/migrations por schema |
| **Um container Postgres por cópia (projeto Compose próprio)** | Encerramento trivial e independente |

## Decisão

Um projeto Compose `balcao-<id>` por cópia, com volume próprio; banco `balcao_<slug>_<hash>` e banco de testes `<db>_test` no mesmo servidor; anexos em `<raiz>/.balcao/uploads`. `docker-compose.yml` parametrizado por variáveis com os padrões atuais (uso manual continua igual).

## Justificativa

É a única opção em que "derrubar tudo que a subida iniciou" e "não afetar a outra" são compatíveis sem lógica extra.

## Consequências positivas

- Isolamento de dados total.
- `down` simples (`docker compose -p ... down`).

## Consequências negativas

- Um container por cópia (memória, porta extra).

## Riscos

R-01 (isolamento insuficiente), R-16 (derrubada afeta outra cópia), R-25 (caixa-preta frágil a dados compartilhados), R-28 (integração apaga o banco configurado). Trade-off T-02.

## Estratégia de validação

ISO-01, ISO-03, ISO-04, ISO-06, OP-05.

## Referências

[07](../07-isolation-design.md), T-02.

## Atualização do Passo 6 (2026-12-02) — implementado conforme planejado

Status: **Implementado e validado** (ISO-006, ISO-007, ISO-008, ISO-013, ISO-015, ISO-016, ISO-017). Um Postgres por cópia (projeto `balcao-<id>`), banco `balcao_<slug>_<hash>` + `_test`, volume próprio com rótulo `dev.balcao.instance`, anexos em `<raiz>/.balcao/uploads` (chave gerenciada `UPLOAD_DIR`).

- Propriedade verificável: containers com `com.docker.compose.project.working_dir` = raiz; `--purge` só apaga volume com o rótulo desta instância.
- `down --purge` passou a apagar também `.balcao/uploads` (era previsto no Passo 3; o Passo 5 apagava só o volume).
- Independência comprovada por operações reais (registros distintos, consulta direta a cada banco), não por nomes diferentes.
- Detalhes: [docs/isolation/05](../../isolation/05-data-and-worker-isolation.md).
