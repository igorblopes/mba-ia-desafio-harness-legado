# 05 — Arquitetura Operacional

> AS-IS: [discovery/07](../discovery/07-operational-assessment.md). Contratos dos comandos: [06](06-operational-contracts.md). Isolamento: [07](07-isolation-design.md). Reprodutibilidade: [08](08-reproducibility-strategy.md). Decisões: [ADR-002..ADR-007](adr/README.md).
> Nenhum script foi implementado. Este documento é a especificação que os Passos 5 e 6 implementam.

## 1. Pré-requisitos

| Pré-requisito | Verificação feita pela subida | Falha |
|---|---|---|
| Linux, macOS ou WSL | `process.platform` ∈ {linux, darwin}; aviso se `win32` (Q-27) | Código 2 com orientação |
| Node.js ≥ 22.12 (mínimo efetivo por `vitest@5`/`vite@8`, R-31) | `process.versions.node` | Código 2 |
| npm (vem com o Node) | `npm --version` | Código 2 |
| Git, e a pasta é uma cópia de trabalho | `git rev-parse --show-toplevel` | Código 2 |
| Docker com Compose v2 e daemon acessível sem `sudo` (PR-02) | `docker compose version`, `docker info` | Código 2 |
| Rede para npm registry, Docker Hub e engines do Prisma (PR-04) | Implícita (falha do passo que precisar) | Código 1 com o passo |

## 2. Sequência da subida (`npm run up`)

```mermaid
flowchart TD
    A[Início] --> B[Verificar pré-requisitos]
    B -->|falta| X2[[Sai com 2]]
    B --> C[Resolver raiz e ID da instância]
    C --> D[Ler/criar .balcao/instance.json]
    D --> E[Alocar ou revalidar portas]
    E --> F[Gerar api/.env com chaves da instância]
    F --> G[Instalar dependências com npm ci<br/>só se faltar ou o lockfile mudou]
    G --> H[prisma generate se necessário]
    H --> I[docker compose -p projeto up -d --wait]
    I --> J[prisma migrate deploy]
    J --> K[seed idempotente]
    K --> L[Reconciliar processos<br/>API, worker, front]
    L --> M[Aguardar disponibilidade<br/>health 200, front 200, worker vivo]
    M --> N[Ativar hook: git config core.hooksPath .githooks]
    N --> O[Gravar state.json = Disponivel]
    O --> P[Imprimir relatório da cópia]
    P --> Z[[Sai com 0]]
    G & I & J & K & L & M -->|falha| F1[Encerrar processos iniciados nesta execução<br/>state = Falha, imprimir passo e log]
    F1 --> X1[[Sai com 1]]
```

| Etapa | Detalhe | Idempotência |
|---|---|---|
| Instalação | `npm ci --no-audit --no-fund` na raiz, em `api/` e em `web/`. Carimbo em `.balcao/install/<pacote>.json` com hash do `package-lock.json` e versão do Node; reinstala só se o carimbo divergir ou `node_modules` faltar | `npm ci` apaga `node_modules`: **nunca** é executado com processos da cópia no ar — se precisar reinstalar, a subida para os processos da cópia antes ([ADR-007](adr/ADR-007-instalacao-reproduzivel-e-lockfiles.md)) |
| Cliente Prisma | `npm run db:generate` (script novo em `api/package.json`) quando a instalação ocorreu ou o cliente não existe | Geração repetível |
| Postgres | `docker compose -p <projeto> up -d --wait` com healthcheck `pg_isready` | Compose reconcilia; container existente é reaproveitado |
| Migrations | `npm run db:migrate` (`prisma migrate deploy`) | Idempotente por natureza |
| Seed | `npm run seed` com `upsert` das contas e criação condicional dos chamados de exemplo ([11 §4](11-violation-remediation-strategy.md)) | Idempotente (RO-06) |
| Processos | Para cada serviço: se o PID registrado está vivo, a linha de comando confere e a sondagem responde → mantém; senão → (re)inicia | Sem duplicação (RF-03, R-21) |
| Hook | `git config core.hooksPath .githooks` (configuração comum a todas as worktrees). Etapa incluída na subida só no Passo 9, quando G1/G2 já passam (R-41) | Repetível |

## 3. Inicialização dos serviços

| Serviço | Comando | Diretório | Ambiente | Prontidão | Log |
|---|---|---|---|---|---|
| Postgres | `docker compose -p balcao-<id> up -d --wait` | raiz | `BALCAO_DB_PORT`, `BALCAO_DB_NAME` | healthcheck `pg_isready` | `docker compose logs` |
| API | `node_modules/.bin/tsx --env-file=.env src/main.ts` (mesmo comando de `npm start`, sem o processo `npm` intermediário) | `api/` | `api/.env` gerado | `GET /api/health` = 200 | `.balcao/logs/api.log` |
| Worker | `tsx --env-file=.env src/jobs/triage-worker.ts` | `api/` | `api/.env` | processo vivo após 3 s e linha "worker de triagem rodando" no log | `.balcao/logs/worker.log` |
| Front | `vite --port <P_web> --strictPort` | `web/` | `VITE_API_URL=http://localhost:<P_api>` | `GET http://localhost:<P_web>/` = 200 | `.balcao/logs/web.log` |

Os três processos são iniciados com `spawn(..., { detached: true })` (grupo de processos próprio), `stdout/stderr` redirecionados para o log e `unref()` — a subida **termina e devolve o terminal** (RO-09*). Usa-se `tsx` sem `watch` na API para que o PID registrado seja estável; quem quiser recarga automática usa os scripts `npm run dev` existentes manualmente. *(Decisão proposta; ver T-05 em [16](16-architecture-tradeoffs.md).)*

## 4. Estados operacionais

```mermaid
stateDiagram-v2
    [*] --> Parado
    Parado --> Inicializando: npm run up
    Inicializando --> Disponivel: todas as sondagens OK
    Inicializando --> Falha: passo falhou ou timeout
    Disponivel --> Inicializando: npm run up (reconciliação)
    Disponivel --> Degradado: sondagem falha em status
    Degradado --> Inicializando: npm run up
    Disponivel --> Encerrando: npm run down
    Degradado --> Encerrando: npm run down
    Falha --> Encerrando: npm run down
    Falha --> Inicializando: npm run up
    Encerrando --> Parado
```

| Estado | Como é identificado | Como é comunicado |
|---|---|---|
| Parado | Nenhum PID vivo registrado e container inexistente/parado | `status`: "parada"; código 3 |
| Inicializando | `state.json.status = initializing` com PID do processo da subida vivo | Saída progressiva da subida, uma linha por etapa |
| Disponível | Sondagens OK: health 200, front 200, worker vivo, container `healthy` | Relatório final da subida; `status` código 0 |
| Degradado | Parte das sondagens falha (estado só observado pelo `status`) | `status` lista o que falhou e sugere `npm run up`; código 1 |
| Falha | Subida terminou com erro | Etapa, causa e caminho do log; `state.json.status = failed`; código 1 |
| Encerrando | Derrubada em andamento | Saída da derrubada |

O estado é **sempre recalculado por sondagem**; o `state.json` só guarda a última intenção e os recursos criados (QA-16).

## 5. Estado local da cópia (`.balcao/`, ignorado pelo Git)

```text
.balcao/
├── instance.json     { id, slug, root, composeProject, dbName, ports: {api, web, db}, createdAt }
├── state.json        { status, updatedAt, lastUp: {startedAt, finishedAt, result} }
├── run/              api.pid, worker.pid, web.pid  (pid + linha de comando esperada)
├── logs/             api.log, worker.log, web.log, up.log
├── install/          carimbos por pacote (hash do lockfile + versão do Node)
└── uploads/          pasta de anexos da cópia (UPLOAD_DIR)
```

## 6. Encerramento (`npm run down`)

1. Ler `.balcao/instance.json` (se não existir, recalcular o ID pelo caminho — o mesmo algoritmo da subida).
2. Para cada PID registrado: confirmar que está vivo **e** que a linha de comando (`ps -o command= -p <pid>`) contém o caminho desta cópia; enviar `SIGTERM` ao grupo (`kill(-pgid)`); aguardar até 10 s; `SIGKILL` no grupo se necessário. PID que não confere é descartado com aviso — nunca sinalizado.
3. `docker compose -p balcao-<id> down` (remove container e rede; **mantém o volume**). Com `--purge`: `down -v` e remoção de `.balcao/uploads`.
4. Apagar `run/*.pid`; `state.json.status = stopped`.
5. Idempotente: sem nada a derrubar → mensagem e código 0.

Nunca: `kill` por porta, `docker compose down` sem `-p`, remoção de volumes sem `--purge`, ação sobre projetos Compose com outro ID.

## 7. Tratamento de falhas na inicialização

| Falha | Comportamento |
|---|---|
| Pré-requisito ausente | Código 2, mensagem com o que instalar; nada é criado |
| Porta escolhida ocupada entre a verificação e o uso (corrida) | O serviço falha com `EADDRINUSE` (Vite `--strictPort`, API, Compose); a subida realoca a porta daquele serviço uma vez e tenta de novo; persistindo, código 1 |
| `npm ci` falha | Código 1; não toca no lockfile; mostra o fim do log do npm |
| Banco não fica saudável em 60 s | Código 1; mostra `docker compose logs --tail` |
| Migration/seed falha | Código 1; processos da API/worker não são iniciados |
| Serviço não responde no tempo (60 s API/front) | Os processos iniciados **nesta execução** são encerrados; container é mantido; `state = failed`; código 1 com o fim do log |
| Interrupção (Ctrl+C) | Mesmo tratamento de falha; código 130 |

Timeouts são **decisões propostas** (Q-23), configuráveis por variável `BALCAO_TIMEOUT_*`.

## 8. Segurança operacional (proporcional ao escopo)

| Risco | Proteção |
|---|---|
| Publicar `.env`/estado | `.gitignore` passa a incluir `.balcao/`; `api/.env` já ignorado; teste de reprodutibilidade confere `git status` vazio |
| Credenciais | As do Postgres (`balcao/balcao`), o `dev-secret` e as contas da seed são **credenciais públicas de desenvolvimento** documentadas no brief; podem aparecer na saída. `OPENAI_API_KEY` nunca é gerada, impressa nem registrada em log |
| Logs com dados sensíveis | Logs ficam em `.balcao/logs` (ignorado); evidências versionadas são resumos sem tokens |
| Scripts destrutivos | Derrubada só age sobre recursos com o ID da instância; `--purge` explícito para dados |
| Encerrar recursos de outra cópia | PIDs validados por linha de comando; projeto Compose nomeado pelo ID |
| Comandos fora do repositório | Scripts usam caminhos calculados a partir da raiz; únicas escritas fora: volume Docker e caches globais npm/Docker |
| Exposição de rede | Postgres publicado só em `127.0.0.1`; Vite no padrão (localhost) |
| Desabilitar verificações | `noInlineConfig` no ESLint; proibição de supressões; `git commit --no-verify` documentado como proibido para agentes (sem enforcement local possível — limitação) |
| Dependências não controladas | `npm ci` com lockfiles; ferramentas de gate fixadas no lockfile raiz |

## Atualização do Passo 5 (2026-12-02)

A implementação segue este documento com as diferenças listadas em [infrastructure/03 §8](../infrastructure/03-operational-lifecycle.md) (sem `gates` nem hook; portas e projeto Compose ainda padrão; banco de testes criado pela subida; estados STARTING/RUNNING no `status`; `down --purge` remove só o volume). O texto acima é preservado como especificação original; o comportamento efetivo e validado está em [infrastructure/03](../infrastructure/03-operational-lifecycle.md) e [04](../infrastructure/04-operational-validation.md).

## Atualização do Passo 6 (2026-12-02)

§7, linha "Porta escolhida ocupada entre a verificação e o uso": a realocação passou a ter **até 3 tentativas por serviço** (não 1), sempre limitadas, e a porta inicial vem da sequência determinística da cópia (ADR-003 ajustado). Porta definida por variável nunca é realocada. Detalhes: [isolation/04 §3](../isolation/04-network-and-port-management.md) e [isolation/08](../isolation/08-concurrency-and-recovery.md).
