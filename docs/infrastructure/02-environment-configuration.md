# 02 — Configuração do Ambiente

> Passo 5 · 2026-12-02. Contrato de origem: [architecture/06 §3](../architecture/06-operational-contracts.md). Implementação: `harness/env/lib/context.mjs` (configuração da cópia) e `harness/env/lib/envfile.mjs` (`api/.env`).

## 1. Categorias

| Categoria | Onde fica | Versionado | Exemplos |
|---|---|---|---|
| Versionada | `docker-compose.yml`, `api/.env.example`, `package.json`, `.nvmrc` | Sim | imagem `postgres:16`, valores padrão do `.env` |
| Gerada localmente | `api/.env`, `.balcao/` | Não (`.gitignore`) | chaves gerenciadas, PIDs, carimbos, logs |
| Fornecida pelo usuário | variáveis `BALCAO_*` no shell; chaves não gerenciadas de `api/.env` | Não | `AI_MODE=openai` + `OPENAI_API_KEY` |
| Padrão de desenvolvimento | `context.mjs` (`DEFAULTS`), `.env.example` | Sim | portas 4000/5173/5432, banco `balcao` |
| Segredo real | só `OPENAI_API_KEY`, se o usuário quiser a IA real | Não | — |
| Derivada em tempo de execução | ambiente dos processos | — | `VITE_API_URL`, `DATABASE_URL` aplicada ao filho |

## 2. Catálogo

| Configuração | Componente | Obrigatória | Origem | Valor padrão | Sensível | Validação |
|---|---|---|---|---|---|---|
| `BALCAO_API_PORT` | harness → API, front | Não | shell | `4000` | Não | inteiro 1024–65535, distinto das demais (código 2) |
| `BALCAO_WEB_PORT` | harness → front | Não | shell | `5173` | Não | idem |
| `BALCAO_DB_PORT` | harness → Compose | Não | shell | `5432` | Não | idem |
| `BALCAO_DB_NAME` | harness → Compose, `.env` | Não | shell | `balcao` | Não | `^[a-z_][a-z0-9_]{0,57}$` |
| `BALCAO_COMPOSE_PROJECT` | harness → Compose | Não | shell | nome da pasta normalizado | Não | `^[a-z0-9][a-z0-9_-]*$` |
| `BALCAO_TIMEOUT_{DB,API,WEB,WORKER,STOP}_MS` | harness | Não | shell | 90000 / 60000 / 60000 / 30000 / 10000 | Não | inteiro positivo |
| `BALCAO_PRECHECK_FAKE_NODE_VERSION` | verificador | Não (só testes) | shell | — | Não | simula versão do Node no teste OP-14 |
| `DATABASE_URL` | API, worker, seed, Prisma CLI | Sim | **gerenciada** | `postgresql://balcao:balcao@127.0.0.1:<db>/<banco>` | Credencial pública de dev | conferida antes da migration (host:porta da cópia) |
| `DATABASE_URL_TEST` | testes de integração | Sim (para a suíte) | **gerenciada** | mesmo servidor, `<banco>_test` | idem | — |
| `PORT` | API | Sim | **gerenciada** | `<BALCAO_API_PORT>` | Não | — |
| `JWT_SECRET` | API | Sim | usuário > `.env.example` | `dev-secret` | Sim (em produção) | não vazio |
| `AI_MODE` | API, worker | Sim | usuário > `.env.example` | `fake` | Não | `fake` ou `openai` |
| `OPENAI_API_KEY` | API, worker | Só com `AI_MODE=openai` | usuário | vazio | **Sim** | obrigatória se `openai`; nunca impressa |
| `UPLOAD_DIR` | API | Sim | usuário > `.env.example` | `/tmp/balcao/uploads` | Não | caminho absoluto |
| `TRIAGE_INTERVAL_MS` | worker | Sim | usuário > `.env.example` | `2000` | Não | inteiro positivo (usado também no critério de readiness do worker) |
| `VITE_API_URL` | front | Sim | **derivada** no ambiente do Vite | `http://localhost:<api>` | Não | — |
| `POSTGRES_USER/PASSWORD` | Postgres | Sim | `docker-compose.yml` | `balcao`/`balcao` | Credencial pública de dev | — |
| `POSTGRES_DB` | Postgres | Sim | Compose ← `BALCAO_DB_NAME` | `balcao` | Não | — |

Total: 7 variáveis de controle do harness (+1 só de teste), 8 chaves de `api/.env` (3 gerenciadas), 1 derivada do front, 3 do Postgres.

## 3. Precedência

1. **Configuração da cópia** (portas, banco, projeto): variável `BALCAO_*` do shell > padrão do `context.mjs`. A última configuração usada fica em `.balcao/instance.json`, que `down` e `status` leem (assim a derrubada não depende do shell de quem a chama).
2. **Chaves gerenciadas** de `api/.env` (`DATABASE_URL`, `DATABASE_URL_TEST`, `PORT`): sempre derivadas da configuração da cópia; um valor diferente é **corrigido** e a mudança é informada com a senha mascarada (OP-08). Isso impede migrations ou seed contra um banco que não é o da cópia.
3. **Demais chaves**: valor já presente em `api/.env` (do usuário) > valor de `api/.env.example` (só acrescentado se faltar). Linhas, ordem e comentários existentes são mantidos; o arquivo nunca é recriado do zero.
4. **Ambiente dos processos**: as chaves de `api/.env` são aplicadas explicitamente ao ambiente da API, do worker, das migrations e da seed. Uma `DATABASE_URL` exportada no shell **não** prevalece (OP-09). Sem isso, `tsx --env-file` e o Prisma dariam prioridade ao shell.

## 4. Validação

- Antes de qualquer escrita: variáveis `BALCAO_*` e o conteúdo mesclado de `api/.env`. Inválido → código 2, nada é criado nem alterado (OP-17, OP-18).
- Escrita atômica (`arquivo.tmp` + `rename`).
- Mudança em `api/.env` com API/worker no ar → os dois são reiniciados na subida (hash do `.env` gravado no registro do processo).

## 5. Informações sensíveis

| Item | Tratamento |
|---|---|
| `api/.env`, `.balcao/` | Ignorados pelo Git; `git status --porcelain` vazio após o ciclo completo (OP-02, OP-29) |
| `api/.env.example` | Inalterado; contém apenas valores de desenvolvimento (`dev-secret`, `OPENAI_API_KEY=` vazio) |
| `OPENAI_API_KEY`, `JWT_SECRET` | Nunca impressos; em mudanças aparecem como `***` |
| URLs de banco em mensagens de mudança/erro | Senha mascarada (`postgresql://outro:***@…`) |
| Relatório final | Mostra a URL do banco com `balcao:balcao` e as contas da seed: são **credenciais públicas de desenvolvimento** documentadas no brief e no compose, exigidas pela RF-02 e pelo avaliador. Nenhuma chave real é exibida |
| Exposição de rede | Postgres publicado só em `127.0.0.1` (antes `0.0.0.0:5432`) |
| Logs | Em `.balcao/logs/` (ignorado). Os logs da API registram o que a aplicação já registrava (sem mudança) |

A autenticação e a autorização não foram tocadas.

## 6. Configurações preparadas para isolamento

Todas as que o Passo 6 precisa variar por cópia já passam por um único ponto (`resolveConfig()` em `context.mjs`): três portas, nome do banco, projeto Compose. O Passo 6 substitui os padrões por ID da instância + alocação de portas sem mudar `up`/`down`/`status`. Ver [07](07-isolation-readiness.md).

## Atualização do Passo 6 (2026-12-02)

O texto acima descreve o Passo 5 e é preservado como histórico. Mudanças efetivas ([isolation/01 §4](../isolation/01-isolation-implementation.md), [isolation/04](../isolation/04-network-and-port-management.md)):

- Portas: sem padrão fixo no harness; `BALCAO_*_PORT` > porta gravada em `.balcao/instance.json` > sequência determinística da cópia (20000–32767).
- Projeto Compose `balcao-<id>` e banco `balcao_<slug>_<hash>` derivados da identidade; `BALCAO_COMPOSE_PROJECT`/`BALCAO_DB_NAME` continuam como sobrescritas avançadas; nova `BALCAO_INSTANCE`.
- Chaves gerenciadas de `api/.env`: + `CORS_ORIGIN`, `UPLOAD_DIR` (`<raiz>/.balcao/uploads`) e `JWT_SECRET` (`dev-secret-<id>`), as duas últimas com preservação do valor do usuário.
- `BALCAO_TEST_RACE` (só testes) — [isolation/08 §4](../isolation/08-concurrency-and-recovery.md).
