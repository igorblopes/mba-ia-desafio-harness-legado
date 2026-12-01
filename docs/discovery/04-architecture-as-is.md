# 04 — Arquitetura AS-IS

> Commit `349a859`. Todos os diagramas representam o código **como está**, não uma arquitetura idealizada. Setas tracejadas (`-.->`) marcam relações **INFERIDAS** ou dependentes de configuração. Arestas em vermelho (`linkStyle`) marcam dependências que violam G1–G10.

## 1. Estilo arquitetural observado

| Aspecto | Observação | Classif. | Evidência |
|---|---|---|---|
| Estilo geral | **Monólito modular em camadas** (Express) + **processo worker** separado que compartilha o mesmo código e banco; SPA separada | CONFIRMADO | `api/src/main.ts`, `api/src/jobs/triage-worker.ts`, `web/src/main.tsx` |
| Camadas pretendidas | `http` (rotas, middlewares, erros) → `services` (regras) → `repositories` (dados) → Prisma/Postgres; `domain` com tipos; `integrations` para IA; `config` para ambiente | CONFIRMADO (pela nomenclatura e pelo `ENUNCIADO.md:30-47`) | árvore `api/src/` |
| Camadas efetivas | As fronteiras **não** são respeitadas: rotas acessam repositórios e Prisma; serviços dependem de `http/errors` e de `express`; uma rota usa o SDK da OpenAI; o worker acessa o Prisma direto, fora de `repositories/`; `process.env` é lido em 6 arquivos da API fora de `config/` | CONFIRMADO | [06](06-dependency-analysis.md), [10](10-mandatory-gates-assessment.md) |
| Inversão de dependência | **Parcial**: serviços dependem de **interfaces** de repositório (`TicketRepository`, `UserRepository`…) recebidas no construtor, o que permite testes com fakes; mas as interfaces moram junto da implementação Prisma, e `AttachmentRepository`/`UserRepository` expõem tipos do `@prisma/client` (`Attachment`, `User`) | CONFIRMADO | `ticket-service.ts:34-38`, `attachment-repository.ts:1,13-16`, `user-repository.ts:1,11-15` |
| Composição | Sem composition root: cada router instancia serviços e escolhe as implementações (`new TicketService(ticketRepository, replyRepository)`) | CONFIRMADO | `routes/tickets.ts:14-15`, `routes/attachments.ts:11`, `routes/auth.ts:8` |
| Clean/Hexagonal/DDD | **Não há evidência suficiente** para classificar como Clean Architecture, Hexagonal ou DDD: não há portas/adaptadores explícitos, o domínio é só de tipos (anêmico), e as regras moram nos serviços | — | `domain/ticket.ts:1-32` |
| Microsserviços | **NÃO APLICÁVEL**: um único código-base e um único banco; o worker é um segundo processo do mesmo monólito | CONFIRMADO | `api/package.json:9-11` |
| Comunicação API ↔ worker | **Indireta, via banco** (polling da coluna `triageStatus`); sem fila, evento ou chamada HTTP | CONFIRMADO | `triage-worker.ts:11-15,20-23` |
| Comunicação front ↔ API | HTTP/JSON em `http://localhost:4000/api` (fixo, com override por `VITE_API_URL`); download/upload via `fetch` direto | CONFIRMADO | `web/src/api/client.ts:1,23` |
| Contrato front ↔ API | Tipos **duplicados** no front e, em parte, **importados** da API (`api/src/domain/ticket`) — G8 | CONFIRMADO | `web/src/api/tickets.ts:2-16` |

## 2. Diagrama de contexto

```mermaid
flowchart LR
    cliente([Cliente])
    atendente([Atendente])
    admin([Admin])
    agente([Agente de IA / dev])
    subgraph balcao[Sistema Balcão]
      web[Front SPA]
      api[API]
      worker[Worker de triagem]
      db[(PostgreSQL)]
      fs[(Pasta de anexos)]
    end
    openai[[OpenAI API<br/>apenas AI_MODE=openai]]
    cliente --> web
    atendente --> web
    admin --> web
    web -->|HTTP JSON + multipart| api
    api --> db
    api --> fs
    worker --> db
    api -.->|suggest-reply, AI_MODE=openai| openai
    worker -.->|classificação, AI_MODE=openai| openai
    agente -->|lê README/CLAUDE.md, edita código| balcao
```

O modo `openai` é opcional (padrão `fake`, `api/.env.example:4`); por isso as arestas para a OpenAI são tracejadas.

## 3. Diagrama de containers (processos)

```mermaid
flowchart TB
    subgraph host[Máquina do desenvolvedor]
      subgraph term1[Terminal 1: api/]
        apiP["API (tsx watch src/main.ts)<br/>porta PORT || 4000"]
      end
      subgraph term2[Terminal 2: api/]
        workerP["Worker (tsx src/jobs/triage-worker.ts)<br/>poll a cada TRIAGE_INTERVAL_MS || 2000"]
      end
      subgraph term3[Terminal 3: web/]
        viteP["Vite dev server<br/>porta 5173 strictPort"]
      end
      browser["Navegador<br/>localStorage: token, user"]
      uploads[("/tmp/balcao/uploads<br/>(UPLOAD_DIR)")]
      subgraph docker[Docker Compose - projeto = nome da pasta]
        pg[("postgres:16<br/>5432:5432<br/>volume pgdata")]
      end
    end
    browser -->|GET /, módulos| viteP
    browser -->|"fetch http://localhost:4000/api/*"| apiP
    apiP -->|"Prisma, DATABASE_URL"| pg
    workerP -->|"PrismaClient próprio, DATABASE_URL"| pg
    apiP -->|fs.writeFileSync / sendFile| uploads
```

## 4. Diagrama de componentes — API

```mermaid
flowchart TB
    main[main.ts]
    subgraph http[http/]
      app[app.ts]
      errors[errors.ts]
      authmw[middlewares/auth.ts]
      rHealth[routes/health.ts]
      rAuth[routes/auth.ts]
      rTickets[routes/tickets.ts]
      rAtt[routes/attachments.ts]
      rStats[routes/stats.ts]
    end
    subgraph services[services/]
      sTicket[ticket-service.ts]
      sAtt[attachment-service.ts]
      sAuth[auth-service.ts]
      sNotif[notification-service.ts]
    end
    subgraph repos[repositories/]
      prismaTs[prisma.ts]
      repTicket[ticket-repository.ts]
      repReply[reply-repository.ts]
      repAtt[attachment-repository.ts]
      repUser[user-repository.ts]
    end
    config[config/env.ts]
    domain[domain/ticket.ts]
    ai[integrations/ai-client.ts]
    worker[jobs/triage-worker.ts]
    legacy[utils/legacy-sla.ts<br/>sem uso]
    prismaClient[["@prisma/client"]]
    openaiPkg[["openai"]]
    express[["express / multer"]]

    main --> app
    app --> rHealth & rAuth & rTickets & rAtt & rStats & errors
    rAuth --> sAuth
    rTickets --> sTicket & sAtt
    rAtt --> sAtt & sTicket
    sAtt --> sTicket
    sTicket --> sNotif
    sNotif --> sTicket
    sTicket --> errors
    sAtt --> errors
    sAtt --> express
    rHealth --> prismaTs
    rStats --> prismaTs
    rAuth --> repUser
    rTickets --> repTicket & repReply & repAtt & repUser
    rAtt --> repAtt & repTicket & repReply
    rTickets --> openaiPkg
    repTicket & repReply & repAtt & repUser --> prismaTs
    prismaTs --> config
    prismaTs --> prismaClient
    worker --> ai
    worker --> prismaClient
    ai --> openaiPkg
    ai --> domain
    sTicket --> domain
    repTicket --> domain
```

Dependências que violam invariantes (detalhe em [06](06-dependency-analysis.md) e [11](11-existing-violations.md)):

| Aresta | Regra |
|---|---|
| `routes/health`, `routes/stats` → `repositories/prisma` | G4 |
| `routes/auth`, `routes/tickets`, `routes/attachments` → `repositories/*` | G4 |
| `services/ticket-service`, `services/attachment-service` → `http/errors` | G6 |
| `services/attachment-service` → `express` (`import type`) | G6 |
| `routes/tickets` → `openai` | G7 |
| `ticket-service` ↔ `notification-service` | G9 |
| `worker` → `@prisma/client` direto | Não proibido por G4 (não está em `http/`); débito arquitetural |

## 5. Diagrama de componentes — front

```mermaid
flowchart TB
    mainW[main.tsx]
    subgraph pages[pages/]
      pLogin[LoginPage]
      pReg[RegisterPage]
      pList[TicketsPage]
      pNew[NewTicketPage]
      pDet[TicketDetailPage]
      pStats[StatsPage]
    end
    subgraph comps[components/]
      layout[Layout]
      badge[StatusBadge]
    end
    subgraph apiW[api/]
      client[client.ts<br/>API_URL fixo + env]
      aAuth[auth.ts<br/>localStorage]
      aTickets[tickets.ts]
      aStats[stats.ts]
    end
    fmt[utils/format.ts]
    apiDomain[["api/src/domain/ticket.ts<br/>(fora do web/)"]]
    mainW --> layout & pLogin & pReg & pList & pNew & pDet & pStats
    layout --> aAuth
    pLogin --> aAuth
    pReg --> aAuth
    pList --> aAuth & aTickets & badge & fmt
    pNew --> aTickets
    pDet --> aAuth & client & aTickets & badge & fmt
    pDet --> apiDomain
    pStats --> aAuth & aStats & fmt
    badge --> fmt
    aAuth & aStats --> client
    aTickets --> client
    aTickets --> apiDomain
```

As arestas para `api/src/domain/ticket.ts` violam G8 (imports só de tipo). `TicketDetailPage` também lê `import.meta.env` e reimplementa a URL base (G5).

## 6. Diagrama de dependências entre áreas

```mermaid
flowchart LR
    http --> services
    http --> repositories
    http -.->|tipos| domain
    http --> openai[[openai]]
    services --> repositories
    services --> domain
    services --> http
    repositories --> config
    repositories --> domain
    integrations --> domain
    integrations --> openai
    jobs --> integrations
    jobs --> prisma[["@prisma/client"]]
    repositories --> prisma
    web --> domain
    linkStyle 1 stroke:#c0392b,stroke-width:2px
    linkStyle 3 stroke:#c0392b,stroke-width:2px
    linkStyle 6 stroke:#c0392b,stroke-width:2px
    linkStyle 14 stroke:#c0392b,stroke-width:2px
```

`http -.-> domain`: as rotas não importam `domain/` diretamente (apenas por meio dos serviços); a aresta é **INFERIDA** pelo uso de tipos retornados. Arestas vermelhas: G4 (`http → repositories`), G7 (`http → openai`), G6 (`services → http`), G8 (`web → domain`).

## 7. Diagrama de implantação (ambiente local atual)

```mermaid
flowchart TB
    subgraph dev[Host Linux/macOS/WSL]
      node1["node (tsx) :4000<br/>API"]
      node2["node (tsx)<br/>worker"]
      node3["node (vite) :5173<br/>front"]
      tmp[("/tmp/balcao/uploads")]
      envf["api/.env (copiado à mão do .env.example)"]
      subgraph dockerd[Docker Engine]
        c1["container &lt;pasta&gt;-db-1<br/>postgres:16"]
        v1[("volume &lt;pasta&gt;_pgdata")]
        n1{{"rede &lt;pasta&gt;_default"}}
      end
    end
    node1 -->|localhost:5432| c1
    node2 -->|localhost:5432| c1
    c1 --- v1
    c1 --- n1
    node1 --- envf
    node2 --- envf
    node1 --> tmp
```

Nomes de container, volume e rede derivam do nome do projeto Compose, que por padrão é o nome da pasta — **INFERIDO** (o arquivo não define `name:` nem `container_name:`). Não há Dockerfile: API, worker e front rodam no host.

## 8. Fronteiras arquiteturais que o brief manda proteger

| Fronteira | Regra | Estado atual |
|---|---|---|
| HTTP ↛ dados | G4 | Violada em 5 rotas |
| Leitura de ambiente centralizada | G5 | Violada em 6 arquivos da API e 3 do front; `web/src/config/` inexistente |
| Serviços ↛ HTTP/Express/multer | G6 | Violada em 2 serviços e 2 testes |
| SDK de IA só em `integrations/` | G7 | Violada em `routes/tickets.ts` |
| Front ↛ código da API | G8 | Violada em 2 arquivos (imports de tipo) |
| Sem ciclos | G9 | 1 ciclo na API; nenhum no front |
| Pastas/entradas fixas | RA-07 | Todas existem, exceto `web/src/config/`, que não é entrada fixa (é exceção da G5) |
| Worker separado | RA-08 | Respeitada (processo próprio) |

## 9. Documentado × implementado

| Fonte | Diz | Código mostra | Classif. |
|---|---|---|---|
| `CLAUDE.md:17-23` | `src/controllers/`, `src/middlewares/`, `api/tests/` | `src/http/routes/`, `src/http/middlewares/`, testes em `src/**` e `test/integration/` | CONTRADITÓRIO |
| `CLAUDE.md:28` | `web/src/store/` (estado global) | Não existe; estado em `localStorage` + estado local | CONTRADITÓRIO |
| `CLAUDE.md:77` | "Para chamar a API, use o axios" | `fetch` em todos os pontos; axios sem uso | CONTRADITÓRIO |
| `CLAUDE.md:69` | "Sempre suba a API antes do worker" | O worker não depende da API (só do banco) | CONTRADITÓRIO (dependência inexistente) |
| `ENUNCIADO.md:30-47` | Estrutura `api/src/{config,domain,http,services,repositories,integrations,jobs,utils}` | Confere | CONFIRMADO |
| `README.md:5-7` | api/web/blackbox | Confere | CONFIRMADO |
