# 10 — Dependências de Estado Local (Local State Dependencies)

> Passo 4 · 2026-12-01. Elementos necessários para executar o sistema que não vêm do Git. Entrada direta para o Passo 5 (infraestrutura reproduzível).

| Elemento | Origem | Necessário | Gerado automaticamente | Versionado | Risco | Tratar no |
|---|---|---|---|---|---|---|
| `api/.env` | cópia manual de `.env.example` | Sim (API, worker, seed, Prisma CLI) | Não | Não (`.gitignore`) | Alto: sem ele nada da API sobe | P5 |
| `api/node_modules` | `npm ci` | Sim | Não | Não | Alto | P5 |
| `web/node_modules` | `npm ci` | Sim | Não | Não | Alto | P5 |
| `blackbox/node_modules` | `npm ci` | Só para a suíte | Não | Não | Médio | P5 |
| Cliente Prisma (`node_modules/.prisma/client`) | `postinstall` do `@prisma/client` | Sim | Sim (no `npm ci`) | Não | Médio (se instalar com `--ignore-scripts`) | P5 |
| Container Postgres + porta 5432 | `docker compose up -d` | Sim | Não | Compose sim | Alto (porta fixa) | P5, P6 |
| Volume `<pasta>_pgdata` | Compose | Sim | Sim | Não | Médio: guarda estado entre subidas; o nome depende do nome da pasta | P5, P6 |
| Banco migrado | `npx prisma migrate deploy` manual | Sim | Não | Migrations sim | Médio | P5 |
| Dados da seed | `npm run seed` manual | Sim (login, caixa-preta) | Não | Seed sim | Alto (não idempotente) | P5 |
| Banco `balcao_test` | `CREATE DATABASE` + migrate manuais | Só para integração | Não | Não | Baixo | P5 |
| `/tmp/balcao/uploads` | criado pela API no primeiro upload | Sim (anexos) | Sim | Não | Médio (absoluto, compartilhado, some no reboot) | P6 |
| `web/dist` | `npm run build` | Não (só build) | Sim | Não | Baixo | — |
| Logs do kit (`/tmp/kit-gates.*`) | `verificar.sh` | Não | Sim | Não | Baixo (acumulam) | — |
| Imagem `postgres:16` | Docker Hub | Sim | Sim (pull) | Tag sim, digest não | Médio (tag móvel — R-47) | P5 |
| Node ≥ 22.12 / npm / Docker / Bash | instalação na máquina | Sim | Não | `engines` só `>=22` | Médio | P5 (pré-requisitos no README) |
| Fim de linha LF dos scripts | config do Git do usuário | Sim para o kit e scripts Bash | Não | Não (`.gitattributes` ausente) | Alto no Windows | P5 (após Q-27) |
| Remote `upstream` | `git remote add` (feito nesta etapa) | Não para rodar; sim para comparar com o base | Não | Não (config local) | Baixo | — |
| Credenciais de push no GitHub | máquina do Igor | Para publicar | — | — | — | Igor |

Total: **18 elementos**. Nenhum arquivo ignorado foi versionado para "fazer funcionar" e nenhuma dependência global além de Node/npm/Docker/Git foi usada (`npx` usa os binários locais).
