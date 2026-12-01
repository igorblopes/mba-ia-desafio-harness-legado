# 07 — Avaliação Operacional (Operational Assessment)

> Commit `349a859`. Cobre os itens 6.11 (infraestrutura e ciclo de vida), 6.13 (dependências e lockfiles) e 6.21 (reprodutibilidade). **Nenhum serviço foi iniciado**: o comportamento é **declarado** (scripts, README, configs) e, quando dito, **inferido**. Isolamento entre cópias: [08](08-isolation-assessment.md).

## 1. Ciclo de vida declarado (README)

```mermaid
flowchart TB
    s0([Clone]) --> s1["1. raiz: docker compose up -d<br/>Postgres 16 em 5432"]
    s1 --> s2["2. api/: npm install && cp .env.example .env"]
    s2 --> s3["3. api/: npx prisma migrate deploy && npm run seed"]
    s3 --> s4["4. api/ (terminal 1): npm run dev<br/>API :4000"]
    s4 --> s5["5. api/ (terminal 2): npm run worker"]
    s5 --> s6["6. web/ (terminal 3): npm install && npm run dev<br/>front :5173"]
    s6 --> run([Em execução])
    run --> d1["Encerramento: Ctrl+C em cada terminal<br/>(não documentado)"]
    d1 --> d2["docker compose down (não documentado)<br/>ou down -v para 'começar do zero'"]
```

Evidência: `README.md:14-54` (subida), `README.md:91-99` (problemas comuns). Não há comando de subida nem de derrubada; não há `package.json` na raiz; não há Makefile nem script.

| Etapa | Pré-requisito implícito | Ordem obrigatória? | Falha silenciosa possível | Evidência |
|---|---|---|---|---|
| 1. Postgres | Docker com Compose; porta 5432 livre | Sim (antes de 3) | `up -d` retorna antes do Postgres aceitar conexões (sem healthcheck); passo 3 pode falhar por corrida | `docker-compose.yml` (sem `healthcheck`) — INFERIDO |
| 2. Install + `.env` | npm com acesso ao registry; download de engines do Prisma no `postinstall` | Sim (antes de 3-5) | `npm install` pode reescrever o lockfile (versão do npm) | `ENUNCIADO.md:273`, lock com `hasInstallScript` em `@prisma/client`, `@prisma/engines`, `prisma`, `esbuild` |
| 3. Migrations + seed | `.env` presente (Prisma CLI lê `api/.env`; seed usa `--env-file=.env`) | Sim | Seed falha na 2ª vez (unicidade) | `seed.ts:7-32`, `README.md:96` |
| 4. API | `.env`; porta 4000 livre; cliente Prisma gerado | — | Porta ocupada derruba o processo; `/api/health` responde 503 se o banco cair | `main.ts:3-7`, `health.ts:10-12` |
| 5. Worker | `.env`; banco migrado | **Não depende da API** (o `CLAUDE.md:69` diz que depende — CONTRADITÓRIO) | Sem banco, o laço só registra erro a cada 2 s | `triage-worker.ts:32-39` |
| 6. Front | porta 5173 livre (`strictPort`); API em `localhost:4000` | Funciona sem a API, mas sem dados | Vite aborta se 5173 ocupada; nenhuma configuração do front é gerada | `vite.config.ts:6-9` |

### 1.1 Encerramento

| Recurso | Como é encerrado hoje | Problema | Classif. |
|---|---|---|---|
| API, worker, front | Ctrl+C manual em cada terminal | Sem PID registrado, sem script; a orientação documentada é `kill -9` por porta (`README.md:93-94`, `CLAUDE.md:42,70,111`), que mata **qualquer** processo naquela porta, inclusive de outra cópia | CONFIRMADO |
| Conexões Prisma | Não fechadas pela API nem pelo worker | Sem graceful shutdown | CONFIRMADO |
| Postgres | `docker compose down` não documentado; `down -v` recomendado como reset (`README.md:96`, `CLAUDE.md:63`) | `down -v` apaga o volume e os dados do projeto Compose | CONFIRMADO |
| Anexos | `/tmp/balcao/uploads` nunca é limpo; some no reboot (`README.md:99`) | Órfãos entre execuções e entre cópias | CONFIRMADO |
| Logs | Apenas stdout dos terminais | Sem arquivos de log | CONFIRMADO |

## 2. Infraestrutura de containers

| Item | Valor | Evidência |
|---|---|---|
| Dockerfiles | Nenhum | `git ls-files` |
| Serviços Compose | `db` (postgres:16) | `docker-compose.yml:2-3` |
| Nome do projeto | Não definido (`name:` ausente) → padrão do Compose = nome da pasta (INFERIDO) | `docker-compose.yml:1-14` |
| `container_name` | Não definido (nome gerado `<projeto>-db-1`, INFERIDO) | idem |
| Portas | `"5432:5432"` fixa no host | `docker-compose.yml:8-9` |
| Volumes | Nomeado `pgdata` (efetivo `<projeto>_pgdata`, INFERIDO) | `docker-compose.yml:10-14` |
| Redes | Padrão `<projeto>_default` (INFERIDO) | — |
| Health check | Nenhum | — |
| Variáveis | `POSTGRES_USER/PASSWORD/DB = balcao` | `docker-compose.yml:4-7` |
| Imagem | Tag `16` sem digest (pode mudar entre máquinas/datas) | `docker-compose.yml:3` |

## 3. Configuração e variáveis de ambiente

| Variável | Onde é definida | Onde é lida | Validada? | Padrão no código | Documentada? |
|---|---|---|---|---|---|
| `DATABASE_URL` | `api/.env.example:1` | `config/env.ts:4` (zod), `triage-worker.ts:5` (direto), `schema.prisma:7`, seed (via Prisma) | Só na API | — | Sim |
| `DATABASE_URL_TEST` | `api/.env.example:2` | `vitest.integration.config.mts:12` | Não (cai para `''`, e então `env.ts` lança) | `''` | README |
| `JWT_SECRET` | `api/.env.example:3` | `http/middlewares/auth.ts:4` | Não | `'dev-secret'` | Não |
| `AI_MODE` | `api/.env.example:4` | `ai-client.ts:76,83`, `routes/tickets.ts:118` | Não | fake (qualquer valor ≠ `openai`) | README |
| `OPENAI_API_KEY` | `api/.env.example:5` | `ai-client.ts:51`, `routes/tickets.ts:119` | Não | — | README |
| `UPLOAD_DIR` | `api/.env.example:6` | `attachment-service.ts:10` | Não | `/tmp/balcao/uploads` | Só em "problemas comuns" |
| `PORT` | `api/.env.example:7` | `main.ts:3` | Não | `4000` | Não (README fala só "porta 4000") |
| `TRIAGE_INTERVAL_MS` | `api/.env.example:8` | `triage-worker.ts:8` | Não | `2000` | Não |
| `NODE_ENV` | **ausente** do `.env.example` | `config/env.ts:5` (enum, padrão `development`) | Sim | `development` | Não |
| `VITE_API_URL` | **nenhum arquivo** | `web/src/api/client.ts:1`, `tickets.ts:79`, `TicketDetailPage.tsx:89` | Não | `http://localhost:4000` | Não |
| `API_URL` (blackbox) | — | `blackbox/tests/helpers.ts:1`, `attachments.test.ts:33,57` | — | `http://localhost:4000` | README/ENUNCIADO |
| CORS origin | — (fixo no código) | `http/app.ts:12` | — | `http://localhost:5173` | Só em "problemas comuns" |
| Porta do front | — (fixa) | `web/vite.config.ts:7-8` | — | 5173 `strictPort` | README |

Arquivos de configuração dependentes de máquina: `.env` (ignorado, criado à mão a partir do exemplo). Não há `.env` para o front. Os scripts npm referenciam `--env-file=.env` com caminho relativo, portanto **devem ser executados dentro de `api/`** (`api/package.json:9-12`).

## 4. Comportamento declarado × verificado

| Afirmação | Fonte | Verificação nesta etapa |
|---|---|---|
| "Postgres 16 na porta 5432, banco `balcao`" | `README.md:18` | Confere com `docker-compose.yml` (estática) |
| `npx prisma migrate deploy && npm run seed` funciona | `README.md:33` | NÃO VERIFICADO (execução) |
| Seed falha na 2ª vez | `README.md:96` | INFERIDO do código |
| API na 4000, front na 5173 | `README.md:36,48` | Confere com código (estática) |
| Unitários "não precisam de banco" | `README.md:70` | INFERIDO (imports de repositório só de tipo) |
| `npm run migrate` | `CLAUDE.md:39,60,102` | **Falso**: script inexistente em `api/package.json:8-15` (CONFIRMADO) |
| `npm test` "antes de commitar" | `CLAUDE.md:84,93,105` | Só existe dentro de `api/` (ou `blackbox/`); na raiz não há `package.json` (CONFIRMADO) |
| `npx prisma studio` | `CLAUDE.md:64` | Comando do CLI `prisma` (devDependency) — plausível, NÃO VERIFICADO |

## 5. Dependências e lockfiles

### 5.1 Estado

| Verificação | api | web | blackbox | Classif. |
|---|---|---|---|---|
| `lockfileVersion` | 3 | 3 | 3 | CONFIRMADO |
| Nome/versão do lock = manifesto | sim | sim | sim | CONFIRMADO |
| Faixas do manifesto = raiz do lock (`packages[""]`) | 18/18 iguais | 9/9 | 1/1 | CONFIRMADO |
| Pacotes no lock | 234 | 80 | 61 | CONFIRMADO |
| Entradas sem `resolved` / sem `integrity` | 0 / 0 | 0 / 0 | 0 / 0 | CONFIRMADO |
| Registry | só `registry.npmjs.org` | idem | idem | CONFIRMADO |
| Binários nativos opcionais | esbuild, rolldown, lightningcss para linux/darwin/win32 (53) | rolldown, lightningcss (27) | 27 | CONFIRMADO — o lock serve às três plataformas |
| `hasInstallScript` | `@prisma/client`, `@prisma/engines`, `prisma`, `esbuild`, `fsevents` | `fsevents` | `fsevents` | CONFIRMADO |
| Metadados sensíveis à versão do npm | campos `license` (231/79/60), `peer` (6/5/2) presentes | — | — | CONFIRMADO; quais campos mudam com outra versão do npm: NÃO VERIFICADO |
| Workspaces | Não | Não | Não | CONFIRMADO |
| `.npmrc` / `packageManager` / `engine-strict` | Ausentes | | | CONFIRMADO |

### 5.2 Determinismo da instalação

- **`npm ci` é viável** nos três pacotes: lock v3 coerente com o manifesto, com `resolved` e `integrity` em todas as entradas (CONFIRMADO). `npm ci` falha em vez de reescrever o lock se houver divergência, o que protege RO-08. Não foi executado.
- **`npm install` pode reescrever o lock** (alerta explícito do brief, `ENUNCIADO.md:273`); o `CLAUDE.md:37,100` manda rodar `npm install` "sempre" — conflita com RO-08/RO-11.
- **`npm pkg set`** (usado pelo kit para G10-b) altera só o `package.json` e é desfeito com `git checkout` (`kit-gates/verificar.sh:219-225,55-60`).
- O `postinstall` do Prisma gera o cliente e pode baixar engines (INFERIDO; depende de rede — premissa PR-04).
- `node_modules` preexistente: nenhum (CONFIRMADO). Nada depende de instalação global, exceto o próprio npm/Node; `npx prisma` usa o binário local da devDependency.

### 5.3 Condições para instalação reproduzível (registro, sem executar)

1. Node ≥ 22.12 (mínimo efetivo por `vitest@5` e `vite@8`, mais restritivo que o `engines: >=22` declarado).
2. `npm ci` em `api/`, `web/` (e `blackbox/` quando for rodar a suíte).
3. Acesso ao `registry.npmjs.org` e ao servidor de engines do Prisma.
4. Working tree com fim de linha compatível com o Bash (ver [01 §1.1](01-repository-assessment.md#11-fim-de-linha)).

## 6. Diagnóstico de reprodutibilidade (clone limpo)

| Pré-requisito | Origem | Versionado | Documentado | Risco para clone limpo |
|---|---|---|---|---|
| `api/.env` | cópia manual de `.env.example` | Não (`.gitignore:2`) | Sim (README passo 2) | **Alto**: scripts usam `--env-file=.env`; sem ele API/worker/seed não sobem |
| `node_modules` (api, web) | `npm install` | Não | Sim | **Alto**: nada roda sem; `npm install` pode sujar o lock |
| Cliente Prisma gerado | `postinstall` de `@prisma/client` | Não | Parcial (`CLAUDE.md:112`) | Médio |
| Postgres em 5432 | Docker | Sim (compose) | Sim | **Alto** se a porta estiver ocupada |
| Banco migrado | `prisma migrate deploy` manual | Migrations sim | Sim | Médio (passo manual) |
| Seed | `npm run seed` manual, não idempotente | Sim | Sim | **Alto** na re-subida |
| `balcao_test` | `CREATE DATABASE` manual | Não | Sim | Baixo (integração fora dos critérios) |
| Pasta de anexos | criada sob demanda em `/tmp/balcao/uploads` | — | Parcial | Médio (caminho absoluto compartilhado) |
| Configuração do front | nenhuma; fallback fixo `localhost:4000` | — | Não | **Alto** para a 2ª cópia |
| Fim de linha LF para scripts | depende do Git do usuário | Não (`.gitattributes` ausente) | Não | **Alto** no Windows sem WSL |
| Docker daemon sem `sudo` | máquina | — | Parcial | Médio (PR-02) |
| Node ≥ 22.12 | máquina | `engines` diz `>=22` | Sim ("22 ou superior") | Baixo |
| `lsof`, `kill -9`, `sudo service postgresql` | máquina | — | README | Baixo (só em troubleshooting; Linux) |

Caminhos absolutos no repositório: apenas `/tmp/balcao/uploads` (`attachment-service.ts:10`, `.env.example:6`) — CONFIRMADO. Scripts dependentes de diretório: todos os scripts npm da API dependem de rodar em `api/` (relativo a `.env`). Recursos externos: npm registry, Docker Hub (`postgres:16`), servidor de engines do Prisma; OpenAI só com `AI_MODE=openai`.

Condições para um clone limpo funcionar com um comando (a resolver nas próximas etapas, sem antecipar solução): gerar a configuração da cópia, instalar respeitando o lockfile, subir o banco e aguardar disponibilidade, migrar, semear de forma idempotente, iniciar API/worker/front em segundo plano com endereços próprios, informar endereços/banco/pasta e ativar o hook.
