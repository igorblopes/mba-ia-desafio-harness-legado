# 01 — Infraestrutura Implementada

> Passo 5 · 2026-12-02 · base `978dda6` (baseline commitada). Arquitetura de origem: [architecture/05](../architecture/05-operational-architecture.md), [06](../architecture/06-operational-contracts.md), [ADR-001](../architecture/adr/ADR-001-arquitetura-geral-do-harness.md), [ADR-005](../architecture/adr/ADR-005-gestao-de-processos.md), [ADR-007](../architecture/adr/ADR-007-instalacao-reproduzivel-e-lockfiles.md). Validação: [04](04-operational-validation.md), [05](05-reproducibility-evidence.md).

## 1. Visão geral

Três comandos na raiz substituem os seis passos manuais do README original (três terminais, `cp .env.example .env`, `npm install`, migrations e seed à mão):

| Comando | Script | Responsabilidade |
|---|---|---|
| `npm run up` | `harness/env/up.mjs` | Prepara e sobe Postgres, API, worker e front da cópia; idempotente |
| `npm run down` | `harness/env/down.mjs` | Encerra o que a subida iniciou; preserva os dados (`-- --purge` apaga o volume) |
| `npm run status` | `harness/env/status.mjs` | Estado observado de cada componente (`-- --json` para agentes) |
| `npm run test:env` | `harness/env/tests/lifecycle.mjs` | 29 cenários operacionais numa cópia descartável |

Os scripts são Node.js puro (`.mjs`), sem nenhuma dependência de runtime: `npm run up` funciona num clone sem `node_modules` (ADR-001). Não importam código de `api/` nem de `web/` (BND-11): só chamam os comandos oficiais do projeto (`npm ci`, `npm run db:migrate`, `npm run seed`, `tsx`, `vite`, `docker compose`).

```mermaid
flowchart TD
    UP[npm run up] --> PRE[Pré-requisitos<br/>Node ≥ 22.12, npm, Git, ps,<br/>Docker, Compose v2, daemon]
    PRE -->|falha| X2[[código 2<br/>nada criado]]
    PRE --> CFG[Configuração<br/>BALCAO_* + api/.env validados<br/>antes de qualquer escrita]
    CFG -->|inválida| X2
    CFG --> ORF[Processos da cópia<br/>sem registro?]
    ORF -->|sim| X1[[código 1]]
    ORF --> ENV[Gera/mescla api/.env<br/>chaves gerenciadas]
    ENV --> DEP[npm ci em api/ e web/<br/>só se o carimbo divergir]
    DEP --> GEN[prisma generate<br/>se instalou ou falta cliente]
    GEN --> DB[docker compose -p projeto up -d --wait<br/>healthcheck pg_isready]
    DB --> MIG[npm run db:migrate<br/>prisma migrate deploy]
    MIG --> TDB[balcao_test: cria se falta + migrate]
    TDB --> SEED[npm run seed<br/>idempotente]
    SEED --> API[API: tsx src/main.ts<br/>READY = /api/health 200 + db ok]
    API --> WK[Worker: tsx triage-worker.ts<br/>READY = linha de início + 2 ciclos sem erro]
    WK --> WEB[Front: vite --port --strictPort<br/>READY = GET / 200]
    WEB --> REP[Relatório da cópia] --> X0[[código 0]]
    DEP & DB & MIG & TDB & SEED & API & WK & WEB -->|falha| RB[Rollback: encerra só o que<br/>esta execução iniciou<br/>banco e dados mantidos] --> X1
    DOWN[npm run down] --> STOPP[SIGTERM no grupo de cada PID validado<br/>web → worker → API; SIGKILL após 10 s]
    STOPP --> CD[docker compose -p projeto down<br/>volume mantido; --purge: down --volumes]
    CD --> VER[Verifica recursos restantes] --> D0[[0 ou 1]]
```

## 2. Arquivos

| Arquivo | Tipo | Responsabilidade |
|---|---|---|
| `package.json` (raiz) | novo | Scripts `up`, `down`, `status`, `test:env`; `engines.node >= 22.12`; sem dependências (por isso sem lockfile na raiz neste passo) |
| `.nvmrc` | novo | `22` (orientação para quem usa nvm/fnm; a verificação real é a do pré-requisito) |
| `.gitignore` | alterado | `+ .balcao/` (estado local da cópia) |
| `docker-compose.yml` | alterado | Porta e nome do banco parametrizáveis (`BALCAO_DB_PORT`, `BALCAO_DB_NAME`, padrões 5432/`balcao`), publicação só em `127.0.0.1`, `healthcheck` com `pg_isready` |
| `api/package.json` | alterado | Scripts `db:generate` (`prisma generate`) e `db:migrate` (`prisma migrate deploy`). Dependências **inalteradas** |
| `api/prisma/seed.ts` | alterado | Seed idempotente (RO-06, BASE-FAIL-002): cria contas por e-mail e chamados de exemplo por título só se faltarem; não altera registros existentes |
| `api/src/main.ts` | alterado | Encerramento gracioso em `SIGTERM`/`SIGINT` (VIO-044, BASE-FAIL-013) |
| `api/src/jobs/triage-worker.ts` | alterado | Encerramento gracioso: conclui o ciclo em andamento, desconecta o Prisma e sai com 0 |
| `harness/env/up.mjs` | novo | Orquestração da subida, rollback, relatório |
| `harness/env/down.mjs` | novo | Derrubada segura |
| `harness/env/status.mjs` | novo | Estado observado |
| `harness/env/lib/context.mjs` | novo | Raiz, caminhos de `.balcao/`, configuração (único ponto de portas, banco, projeto Compose e timeouts) |
| `harness/env/lib/output.mjs` | novo | Códigos de saída, formato de erro acionável, mascaramento |
| `harness/env/lib/exec.mjs` | novo | Execução de subprocessos sem mascarar códigos |
| `harness/env/lib/preflight.mjs` | novo | Pré-requisitos executáveis |
| `harness/env/lib/envfile.mjs` | novo | Mescla e validação de `api/.env` |
| `harness/env/lib/install.mjs` | novo | `npm ci` com carimbo e verificação do lockfile |
| `harness/env/lib/compose.mjs` | novo | Postgres via Compose com projeto explícito |
| `harness/env/lib/database.mjs` | novo | Migrations, banco de testes e seed |
| `harness/env/lib/processes.mjs` | novo | Início, propriedade, readiness e encerramento dos processos |
| `harness/env/tests/lifecycle.mjs` | novo | Testes operacionais automatizados |
| `README.md` | alterado | Seções operacionais (subida, derrubada, testes, problemas comuns) |

Nenhum lockfile, dependência, migration, schema, rota, teste existente ou arquivo de `kit-gates/` foi alterado. O `CLAUDE.md` não foi tocado (Passo 12).

## 3. Componentes e responsabilidades

| Componente | Quem orquestra | Como sobe | Readiness | Como encerra | Log |
|---|---|---|---|---|---|
| Postgres 16 | Compose, projeto `-p <projeto>` | `up -d --wait --wait-timeout 90 db` | `healthcheck` `pg_isready` (`healthy`) | `down` (volume mantido) | `.balcao/logs/compose.log` + `docker compose logs` |
| Cliente Prisma | `npm run db:generate` | após instalação de `api/` | arquivo `node_modules/.prisma/client/index.js` | — | `.balcao/logs/prisma.log` |
| Migrations | `npm run db:migrate` | após banco saudável | código 0 | — | `.balcao/logs/migrate.log` |
| Banco de testes | `psql` no container + `db:migrate` | após migrations | código 0 | junto com o banco | `.balcao/logs/migrate-test.log` |
| Seed | `npm run seed` | após migrations | código 0 + linha `seed ok` | — | `.balcao/logs/seed.log` |
| API | `node api/node_modules/tsx/dist/cli.mjs --env-file=.env src/main.ts` (cwd `api/`) | `spawn` destacado | `GET http://127.0.0.1:<porta>/api/health` = 200 com `db: ok` | `SIGTERM` no grupo | `.balcao/logs/api.log` |
| Worker | idem com `src/jobs/triage-worker.ts` | `spawn` destacado, depois da API | linha `worker de triagem rodando` + vivo por 2 intervalos de triagem sem `erro no worker` | `SIGTERM` no grupo | `.balcao/logs/worker.log` |
| Front | `node web/node_modules/vite/bin/vite.js --port <p> --strictPort` (cwd `web/`, `VITE_API_URL` injetada) | `spawn` destacado | `GET http://localhost:<porta>/` = 200 | `SIGTERM` no grupo | `.balcao/logs/web.log` |

A infraestrutura não contém regra de negócio: ela só ordena e verifica os comandos que cada componente já oferece. As únicas mudanças em código de aplicação são a seed idempotente e o tratamento de sinais (planejados para o P5 em [planning/01](../planning/01-implementation-plan.md)).

## 4. Decisões aplicadas e ajustes

| Decisão | Origem | Situação |
|---|---|---|
| Comandos `npm run up/down/status` na raiz, Node sem dependências | ADR-001 | Implementada. `npm run gates` fica para o Passo 7 (não existe ainda) |
| `spawn(detached)`, PID + linha de comando, sinal ao grupo, API sem `watch` | ADR-005 | Implementada e validada (OP-07, OP-11, OP-23, OP-24) |
| `npm ci` com carimbo, processos parados antes de reinstalar | ADR-007 | Implementada e validada (OP-01, OP-10). Carimbo inclui também o hash do `package.json`, a versão do npm e a plataforma |
| Postgres por Compose com `--wait` e healthcheck | architecture/05 §3 | Implementada |
| Seed idempotente | architecture/11 §4, RO-06 | Implementada; critério por e-mail (contas) e título (chamados) |
| Projeto Compose explícito | ADR-002 (preparação) | **Ajuste**: no P5 o projeto é o nome da pasta normalizado (o mesmo que o Compose usaria sozinho, preservando o volume `<pasta>_pgdata` da baseline), sempre passado com `-p`. O ID `slug+hash` fica para o Passo 6 |
| Portas | ADR-003 | **Ainda fixas** (4000/5173/5432), parametrizáveis por `BALCAO_*_PORT`; alocação dinâmica no Passo 6 |
| `UPLOAD_DIR` por cópia, `CORS_ORIGIN` | ADR-004, ADR-006 | **Não implementado** (Passo 6). A subida informa a pasta efetiva (`/tmp/balcao/uploads`) |
| Hook `core.hooksPath` | ADR-011 | **Não implementado** (Passo 8.11/9) |
| Banco `balcao_test` criado e migrado pela subida | BASE-FAIL-001 | **Nova decisão** deste passo (elimina 3 comandos manuais do README) |
| Reinício de API/worker quando `api/.env` muda | — | **Nova decisão** (o README antigo pedia "reinicie a API depois de mudar o `.env`") |
| Recusa de subir com processos da cópia sem registro | — | **Nova decisão**: evita duplicação e `npm ci` sob processos ativos; o harness não encerra o que não registrou |

Detalhes e consequências: [08 §5](08-infrastructure-summary.md) e as notas acrescentadas aos ADRs.
