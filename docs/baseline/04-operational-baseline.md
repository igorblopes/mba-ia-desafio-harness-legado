# 04 — Baseline Operacional (Operational Baseline)

> Passo 4 · 2026-12-01 · ambiente B ([02](02-environment-inventory.md)) · procedimento do `README.md:14-54`, sem scripts novos.

## 1. Verificação prévia de segurança

| Pergunta | Resposta (antes de executar) | Fonte |
|---|---|---|
| Serviços iniciados | Postgres (Compose), API (`tsx watch`), worker (`tsx`), front (Vite) | README, `package.json` |
| Portas | 5432 (host, fixa), 4000, 5173 (`strictPort`) | `docker-compose.yml`, `.env.example`, `vite.config.ts` |
| Bancos acessados | `balcao` e, nos testes de integração, `balcao_test` | `.env.example` |
| Volumes / redes | `<projeto>_pgdata`, `<projeto>_default` (projeto = nome da pasta, aqui `baseline`) | `docker-compose.yml` |
| Arquivos fora do repo | `/tmp/balcao/uploads` (anexos) | `.env.example:6` |
| Migrations / seed | `prisma migrate deploy` e `npm run seed` (seed não idempotente) | README, `seed.ts` |
| Operações destrutivas | `cleanDatabase()` da integração apaga todas as tabelas do banco de teste | `api/test/integration/helpers.ts` |
| Outras cópias no mesmo ambiente | Nenhuma: portas livres, nenhum container ou volume, `/tmp/balcao` inexistente | EVD-BASE-040 |

Conclusão: execução segura no container B. **Não foi executada na máquina do Igor**, onde não se sabe se há Postgres local na 5432 ou outra cópia rodando.

## 2. Inicialização (ordem do README)

| # | Componente | Comando | Resultado | Tempo observado | Evidência |
|---|---|---|---|---|---|
| 1 | Postgres | `docker compose up -d` (raiz) | Criou volume `baseline_pgdata`, rede `baseline_default`, container `baseline-db-1`, porta `0.0.0.0:5432` | `pg_isready` OK ~1 s após o `up` | EVD-BASE-041 |
| 2 | Dependências + `.env` | `npm ci` (ver [03](03-dependency-installation.md)) e `cp .env.example .env` | `.env` criado (ignorado pelo Git; `git status` continua limpo) | — | EVD-BASE-042 |
| 3a | Migrations | `npx prisma migrate deploy` | 4 migrations aplicadas (`init`, `tickets`, `replies`, `attachments`) — código 0 | ~1 s | EVD-BASE-043 |
| 3b | Seed | `npm run seed` | `seed ok: admin@…, agente@…, cliente@…` — código 0; 3 usuários e 3 chamados | ~1 s | EVD-BASE-044 |
| 4 | API | `npm run dev` (em `api/`) | "API rodando em http://localhost:4000" | `/api/health` 200 em 1,1 s | EVD-BASE-050 |
| 5 | Worker | `npm run worker` (em `api/`) | "worker de triagem rodando a cada 2000ms"; triou o chamado aberto da seed (`billing/high`) | imediato | EVD-BASE-051 |
| 6 | Front | `npm run dev` (em `web/`) | Vite 8.3.2 em `http://localhost:5173/` | 168 ms (Vite); HTTP 200 em 0,5 s | EVD-BASE-052 |

Intervenções manuais: criar o `.env` (cópia), três terminais (aqui, três processos em segundo plano com `nohup`), ordem fixa. Nenhum erro na subida.

## 3. Disponibilidade

| Componente | Processo iniciado | Disponível | Pronto para operações | Funcional | Evidência |
|---|---|---|---|---|---|
| Postgres | Sim | Sim (`pg_isready`) | Sim | Sim (migrations, seed, consultas) | EVD-BASE-041, 047 |
| API | Sim | Sim (`GET /api/health` → `200 {"status":"ok","db":"ok"}`) | Sim | Sim (25/25 cenários, 51/51 caixa-preta) | EVD-BASE-050, 060, 021 |
| Worker | Sim | n/a (sem endpoint) | Sim | Sim (triagem `done` e `failed` observadas) | EVD-BASE-051, 060 |
| Front | Sim | Sim (`GET /` → 200) | Sim | Sim (login do cliente e lista de chamados no navegador) | EVD-BASE-052, 061 |

## 4. Migrations e seed

| Verificação | Resultado | Evidência |
|---|---|---|
| Primeira `migrate deploy` | 4 aplicadas, código 0 | EVD-BASE-043 |
| Segunda `migrate deploy` | "No pending migrations to apply", código 0 (**idempotente**) | EVD-BASE-045 |
| Primeira seed | código 0 | EVD-BASE-044 |
| Segunda seed no mesmo banco | **código 1**, `P2002 Unique constraint failed on the fields: (email)` no primeiro `user.create`; nada parcial foi gravado | EVD-BASE-046 → BASE-FAIL-002 (VIO-035) |
| Tabelas criadas | `User`, `Ticket`, `Reply`, `Attachment`, `_prisma_migrations` | EVD-BASE-047 |
| Dados da seed | 3 usuários (admin, agent, customer) e 3 chamados (`open` sem triagem, `in_progress`, `resolved`) | EVD-BASE-047, `seed.ts` |

### Contas de desenvolvimento

Credenciais públicas, previstas no `README.md:58-62` e em `api/prisma/seed.ts`.

| Conta | Papel | Origem na seed | Acesso verificado |
|---|---|---|---|
| `admin@balcao.dev` / `Admin@123` | admin | `seed.ts:7-14` | Sim (login 200, `/me` role `admin`, `/stats` 200) |
| `agente@balcao.dev` / `Agente@123` | agent | `seed.ts:16-23` | Sim (login 200, assumir/responder/resolver) |
| `cliente@balcao.dev` / `Cliente@123` | customer | `seed.ts:25-32` | Sim (API e navegador) |

## 5. Encerramento

O README não documenta encerramento ([discovery/07 §1.1](../discovery/07-operational-assessment.md)). Foi usado o equivalente ao Ctrl+C de cada terminal (SIGINT para o grupo de processos de cada componente) e `docker compose down` **sem `-v`** (o `down -v` do README apaga dados).

| Recurso | Estado antes | Estado depois | Resultado | Evidência |
|---|---|---|---|---|
| API (porta 4000, 4 processos npm/sh/tsx/node) | escutando | encerrada, porta livre, nenhum processo restante | OK (sem mensagem de encerramento gracioso — VIO-044) | EVD-BASE-080, 081, 083 |
| Worker (4 processos) | rodando | encerrado | OK (idem) | idem |
| Front (porta 5173, 3 processos) | escutando | encerrado, porta livre | OK | idem |
| Container `baseline-db-1` (5432) | Up | removido, porta livre | OK | EVD-BASE-082 |
| Rede `baseline_default` | existente | removida | OK | idem |
| Volume `baseline_pgdata` | existente | **mantido** (esperado sem `-v`); ao subir de novo, os dados voltaram (44 usuários, bancos `balcao` e `balcao_test`) | OK | EVD-BASE-084 |
| `/tmp/balcao/uploads` | inexistente | **5 arquivos remanescentes** (1 do cenário FB-13 e 4 da caixa-preta) | Remanescente (VIO-038) | EVD-BASE-083 |
| Logs do kit (`/tmp/kit-gates.*`) | inexistentes | 2 pastas remanescentes (comportamento documentado do kit) | Remanescente | EVD-BASE-083 |
| `api/.env`, `node_modules`, `web/dist` | inexistentes | presentes, ignorados pelo Git | Remanescente local | [10](10-local-state-dependencies.md) |

Nenhum recurso externo foi afetado: tudo rodou no container B, que não tem outras cópias do projeto.

## 6. Limitações

- Não foi testada a corrida "`up -d` seguido imediatamente de `migrate`" (o Postgres ficou pronto em ~1 s; sem healthcheck, a corrida continua possível em máquinas mais lentas — [discovery/07 §1](../discovery/07-operational-assessment.md)).
- Não foram testadas colisões de porta nem duas cópias simultâneas (fora do escopo; Passo 6).
- A subida no Windows não foi testada (Q-41).
