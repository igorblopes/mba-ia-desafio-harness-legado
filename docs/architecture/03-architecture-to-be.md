# 03 — Arquitetura TO-BE

> AS-IS: [discovery/04](../discovery/04-architecture-as-is.md). Decisões: [ADRs](adr/README.md). Fronteiras: [04](04-architectural-boundaries.md). Estrutura de pastas: [15](15-repository-structure.md).
> **Nada aqui está implementado.** "TO-BE" descreve o alvo; cada componente traz a estratégia de validação que provará que ele existe e funciona.

## 1. Visão geral

O harness é uma **camada fina de orquestração** escrita em Node.js sem dependências de runtime (só módulos nativos), apoiada em **ferramentas consagradas** para cada verificação (TypeScript, ESLint, dependency-cruiser, knip, Vitest) e em **Docker Compose** para o Postgres. Ele não é um serviço: são scripts versionados, configurações de ferramentas, um hook do Git e documentação curta e verificável ([ADR-001](adr/ADR-001-arquitetura-geral-do-harness.md)).

As 11 responsabilidades conceituais pedidas foram distribuídas em **5 blocos reais**, para evitar complexidade artificial:

| Bloco | Responsabilidades conceituais cobertas | Onde mora |
|---|---|---|
| **B1 — Balcão** (aplicações de negócio) | 1 | `api/`, `web/` (refatorados, sem mudança de comportamento) |
| **B2 — Gerenciador de ambiente** | 2, 3 | `harness/env/` + `docker-compose.yml` + estado local `.balcao/` |
| **B3 — Executor de gates** | 4, 5, 6 | `harness/gates/` + configs das ferramentas + `.githooks/` + `harness/violacoes/` |
| **B4 — Contexto para agentes** | 7, 8 | `AGENTS.md`, `CLAUDE.md`, `docs/harness/` |
| **B5 — Registro e evidência** | 9, 10, 11 | `docs/incidentes.md`, `docs/evidence/`, `docs/planning/` |

## 2. Diagrama de contexto (TO-BE)

```mermaid
flowchart LR
    dev([Desenvolvedor])
    agente([Agente de IA])
    aval([Avaliador])
    subgraph repo[Cópia do repositório: clone ou worktree]
      harness[Harness<br/>up / down / status / gates / hook]
      balcao[Balcão<br/>API + worker + front]
      docs[AGENTS.md + docs/harness]
    end
    docker[(Docker Engine<br/>Postgres por cópia)]
    npm[[registry npm]]
    hub[[Docker Hub]]
    git[(Git<br/>hooks, worktrees)]
    agente -->|lê| docs
    agente & dev & aval -->|npm run up/down/gates| harness
    harness -->|inicia/encerra| balcao
    harness -->|compose -p instância| docker
    harness -->|npm ci| npm
    docker --> hub
    harness -->|core.hooksPath| git
    git -->|pre-commit| harness
    balcao --> docker
```

## 3. Diagrama de containers (processos de uma cópia)

```mermaid
flowchart TB
    subgraph host[Host Linux / macOS / WSL]
      subgraph copia[Cópia X - id balcao-x-1a2b3c4d]
        up[harness/env/up.mjs]
        state[(.balcao/<br/>instance.json, state.json,<br/>run/*.pid, logs/, uploads/)]
        api["API :P_api<br/>tsx src/main.ts"]
        worker["Worker<br/>tsx src/jobs/triage-worker.ts"]
        web["Vite :P_web<br/>VITE_API_URL=http://localhost:P_api"]
        envf["api/.env gerado<br/>(chaves da instância)"]
      end
      subgraph dk[Docker - projeto Compose balcao-x-1a2b3c4d]
        pg[("postgres:16<br/>127.0.0.1:P_db<br/>banco balcao_x_1a2b3c4d")]
        vol[("volume pgdata")]
      end
    end
    up --> state
    up --> envf
    up -->|spawn detached| api & worker & web
    up -->|compose up --wait| pg
    api & worker --> pg
    api -->|UPLOAD_DIR| state
    web -.->|navegador| api
    pg --- vol
```

## 4. Diagrama de componentes do harness

```mermaid
flowchart TB
    subgraph root[Raiz]
      pkg[package.json raiz<br/>scripts up/down/status/gates<br/>devDeps das ferramentas]
      hook[.githooks/pre-commit]
      agents[AGENTS.md]
    end
    subgraph env[harness/env]
      upm[up.mjs]
      downm[down.mjs]
      statusm[status.mjs]
      lib[lib: instance, ports, config,<br/>processes, compose, install, log]
    end
    subgraph gates[harness/gates]
      run[run.mjs - executor]
      reg[registry.mjs - catálogo executável]
      ad[adapters: tsc, eslint,<br/>depcruise, knip, vitest]
      plug[eslint-plugin-balcao<br/>regra G5 por AST]
    end
    cfg[configs: eslint.config.mjs,<br/>.dependency-cruiser.cjs,<br/>api/knip.json, web/knip.json,<br/>tsconfig auxiliares]
    viol[harness/violacoes + harness/verificar.sh<br/>exemplos B* e bateria adversarial]
    kit[kit-gates/ - intocado]
    pkg --> upm & downm & statusm & run
    upm & downm & statusm --> lib
    hook --> run
    run --> reg --> ad --> cfg
    ad --> plug
    viol -. valida .-> run
    kit -. valida .-> run
```

## 5. Catálogo de componentes

Legenda de situação: **P** preservado · **M** modificado · **N** novo · **X** não será criado.

### 5.1 Balcão (B1)

| ID | Nome | Sit. | Responsabilidade | Localização | Entradas → Saídas | Dependências permitidas | Consumidores | Contrato | Restrições | Requisitos | Validação |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CMP-01 | Bootstrap da API | M | Iniciar o Express na porta da configuração | `api/src/main.ts` | config → processo HTTP | `config`, `http/app`, `composition` | processo | C-01..C-15 | Caminho fixo (RA-07); sem `process.env` (G5) | RA-07, RA-02 | G5; health |
| CMP-02 | Configuração da API | M | Única leitura de `process.env`; validação zod; padrões atuais preservados | `api/src/config/` | env → objetos tipados | `zod` | todos | Valores padrão idênticos aos atuais (porta 4000, `dev-secret`, `/tmp/balcao/uploads`, CORS `http://localhost:5173`, IA fake) | Exceção da G5; módulos separados para não exigir `DATABASE_URL` em testes unitários (R-24) | RA-02, RN-03 | G5; G3 sem `.env` |
| CMP-03 | Camada HTTP | M | Rotas finas: validação de transporte, serialização, mapeamento de erros | `api/src/http/` | requisição → resposta | `services`, `domain`, `config`, `composition`, express/multer/cors/jsonwebtoken | `main` | C-01..C-15 inalterados | G4 (sem Prisma/repositórios), G7 | RA-01, RA-04, RN-01 | depcruise G4/G7; caixa-preta |
| CMP-04 | Serviços | M | Regras de negócio sem conhecer transporte | `api/src/services/` | entradas de domínio → resultados/erros de domínio | `domain`, `repositories` (interfaces), `integrations`, `config` | `http`, `composition`, `jobs` | Mesmos erros (status/código) via erro de domínio | G6, G9 | RA-03, RA-06 | depcruise G6/G9; G3 |
| CMP-05 | Repositórios | M | Acesso a dados (inclui consultas de health e stats movidas das rotas) | `api/src/repositories/` | chamadas → Prisma | `@prisma/client`, `config`, `domain` | `services`, `composition`, `jobs` | Interfaces C-18 | — | RA-01 | G3, caixa-preta |
| CMP-06 | Composição | **N** | Instanciar repositórios e serviços uma vez (composition root fora de `http/`) | `api/src/composition/` | config → instâncias | `services`, `repositories`, `integrations`, `config` | `http`, `jobs` | Exporta instâncias de serviços | Não pode ser importada por `services` (evita ciclo) | RA-01 | depcruise (G4, G9, regra de fronteira BND-07) |
| CMP-07 | Domínio | M | Tipos, constantes e erros de domínio (inclui `formatTicketRef`) | `api/src/domain/` | — | nada interno | todos da API | Tipos C-19 | Folha do grafo | RA-03, RA-06 | depcruise |
| CMP-08 | Integração de IA | M | Classificação e sugestão (fake e OpenAI) | `api/src/integrations/` | entrada → classificação/sugestão | `openai`, `domain`, `config` | `services`, `jobs` | C-21; texto fake idêntico | Único lugar com `openai` (G7) | RA-04, RN-03, RN-06 | depcruise G7; caixa-preta `suggest`/`triage` |
| CMP-09 | Worker de triagem | M | Laço de triagem, usando repositórios e configuração | `api/src/jobs/triage-worker.ts` | banco → updates | `integrations`, `repositories`, `config` | processo | C-20 | Processo separado (RA-08) | RA-08, RA-02 | caixa-preta `triage`; CA-V1.5 |
| CMP-10 | Seed | M | Criar as 3 contas e os 3 chamados de exemplo de forma idempotente | `api/prisma/seed.ts` | banco → dados | `@prisma/client`, `bcryptjs` | subida | Contas `§HOJE` | Idempotente (RO-06) | RO-06, RN-02 | subida 2× + contagem |
| CMP-11 | Front | M | Telas; URL da API lida só em `web/src/config/`; tipos próprios | `web/src/` | config → UI | react, react-router-dom | navegador | Mesmo comportamento visível | G5, G8 | RA-02, RA-05, RF-17 | depcruise G8; roteiro `§FLX-3` |
| CMP-12 | Configuração do front | **N** | `import.meta.env` centralizado | `web/src/config/` | `VITE_API_URL` → `API_URL` | — | `web/src/api`, páginas | Padrão `http://localhost:4000` preservado | Exceção da G5 | RA-02, RF-17 | G5 |
| CMP-13 | Suíte caixa-preta | P | Contrato HTTP | `blackbox/` | `API_URL` → resultado | — | avaliador, regressão | 51 casos | **Não alterar** | RN-01 | — |
| CMP-14 | Testes unitários e de integração | M | Unitários adaptados aos novos tipos de erro; integração intocada no conteúdo | `api/src/**/*.test.ts`, `api/test/integration/` | — | — | G3 | Asserções preservadas | Padrão fixo `api/src/**/*.test.ts` | RT-03, RE-09 | G3 |

### 5.2 Harness (B2–B5)

| ID | Nome | Sit. | Responsabilidade | Localização | Entradas | Saídas | Dependências | Consumidores | Contrato | Restrições | Requisitos | Validação |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CMP-20 | Pacote raiz do harness | N | Expor comandos públicos e fixar as ferramentas de gate | `package.json` + `package-lock.json` raiz | — | scripts `up`, `down`, `status`, `gates` | npm | todos | [06](06-operational-contracts.md) | Sem dependências de runtime; só devDependencies de ferramentas | RF-01, RF-04, RF-07 | contratos operacionais |
| CMP-21 | Gerenciador de ambiente | N | Ciclo de vida da cópia: pré-requisitos, instância, portas, config, instalação, banco, migrations, seed, processos, hook, relatório | `harness/env/` | estado `.balcao/`, Git, Docker | serviços no ar; saída de [06 §2](06-operational-contracts.md) | Node ≥ 22.12 nativo, Docker Compose v2, Git | dev, agente, avaliador | [06](06-operational-contracts.md) | Nunca agir sobre recursos de outra instância; nunca `kill` por porta | RF-01..RF-06, RO-01..RO-12 | testes operacionais e de isolamento |
| CMP-22 | Identidade da instância | N | Derivar o ID da cópia a partir do caminho canônico | `harness/env/lib/instance.mjs` | `git rev-parse --show-toplevel` | ID estável | Git | CMP-21, CMP-30 | [ADR-002](adr/ADR-002-identificacao-das-instancias.md) | Determinístico | RO-05 | QA-03 |
| CMP-23 | Alocador de portas | N | Escolher e persistir portas livres por cópia | `harness/env/lib/ports.mjs` | ID, estado | portas | `net` | CMP-21 | [ADR-003](adr/ADR-003-gerenciamento-de-portas.md) | Sem portas fixas | RO-01 | QA-01 |
| CMP-24 | Estado local da cópia | N | Persistir ID, portas, PIDs, logs, anexos | `.balcao/` (ignorado) | — | — | — | CMP-21 | formato em [05 §5](05-operational-architecture.md) | Nunca versionado | RO-11 | `git status` limpo |
| CMP-25 | Infra Postgres | M | Postgres por cópia, parametrizado | `docker-compose.yml` | variáveis da instância | container saudável | Docker | CMP-21 | [ADR-004](adr/ADR-004-persistencia-e-recursos-por-copia.md) | Padrões mantêm o uso manual atual | RO-02 | QA-01, QA-02 |
| CMP-30 | Executor de gates | N | Rodar todas as verificações, agregar, imprimir lista final, propagar código | `harness/gates/run.mjs` | registro, opções | saída [09 §5](09-gates-architecture.md); código 0/1/2 | ferramentas instaladas | dev, agente, hook, kit | [09](09-gates-architecture.md) | Não ler `kit-gates/`/`harness/violacoes`; não sujar `git status` | RF-07..RF-13 | kit + bateria adversarial |
| CMP-31 | Catálogo executável de gates | N | Declarar regras (ID, descrição, unidade, perfis) e unidades de execução | `harness/gates/registry.mjs` | — | — | — | CMP-30, `--list` | contrato do gate [09 §4](09-gates-architecture.md) | Fonte única (sem YAML paralelo) | RF-12, RF-13 | teste de configuração |
| CMP-32 | Adaptadores de ferramenta | N | Executar a ferramenta e traduzir a saída para `{regra, arquivo, detalhe}` | `harness/gates/adapters/` | saída JSON/texto | violações / erro operacional | ferramentas | CMP-30 | idem | Falha de parsing = erro, nunca sucesso | RF-09 | testes do executor |
| CMP-33 | Configurações das ferramentas | N/M | Regras G1–G10 (e próprias) | `eslint.config.mjs`, `.dependency-cruiser.cjs`, `api/knip.json`, `web/knip.json`, `api/tsconfig.tools.json`, `web/tsconfig.node.json`, `api/vitest.config.mts` | — | — | — | adaptadores | [especificações](../specifications/gates/README.md) | Sem exclusões de `src` | RT-05, RT-06 | kit a cada mudança |
| CMP-34 | Plugin ESLint local | N | Regra `balcao/g5-env-access` (AST) | `harness/gates/eslint-plugin-balcao/` | AST | mensagens | ESLint | eslint.config | [G5](../specifications/gates/G5.md) | Sem dependências | RA-02 | bateria adversarial |
| CMP-35 | Hook pre-commit | N | Bloquear commit com G1/G2 (perfil `pre-commit`) | `.githooks/pre-commit` | working tree | código | executor | Git | [ADR-011](adr/ADR-011-hook-pre-commit.md) | Ativado pela subida | RF-14..RF-16 | roteiro `§FLX-7` |
| CMP-36 | Exemplos e bateria adversarial | N | Violações versionadas no formato do kit (regras próprias `B*` e variações G1–G10) | `harness/violacoes/` + `harness/validation/run-suite.mjs` (copia `kit-gates/verificar.sh` sem alterá-lo para uma pasta temporária na hora do teste, [09 §10](09-gates-architecture.md)) | — | resultado `barrada` | Bash, Git, npm | avaliador, Passo 15 | formato do kit | Fora de `api/src`/`web/src`; `.modelo` | RG-10, RT-07 | execução |
| CMP-40 | Porta de entrada dos agentes | N | Índice ≤ 60 linhas | `AGENTS.md` | — | — | — | agentes | [12](12-agent-governance-design.md) | Comandos/caminhos verdadeiros | RG-01..RG-04 | verificação de links/comandos |
| CMP-41 | `CLAUDE.md` | M | Apontar para `AGENTS.md` | `CLAUDE.md` | — | — | — | Claude Code | — | Sem conteúdo próprio | RG-05 | leitura |
| CMP-42 | Documentação do harness | N | Detalhe progressivo (operação, gates, camadas, fluxo) | `docs/harness/` | — | — | — | agentes, humanos | — | Sem duplicar o `AGENTS.md` | RG-03 | revisão + verificação de caminhos |
| CMP-43 | README | M | Documento para humanos com as seções do `§ENT` | `README.md` | — | — | — | avaliador | — | Seções exigidas | RE-03..RE-07 | checklist |
| CMP-50 | Registro de incidentes | N | Erros reais de agentes → mudança no harness → hash | `docs/incidentes.md` | — | — | — | avaliador, agentes | [13](13-incident-management-design.md) | Sem incidentes fictícios | RG-06..RG-08 | `git show --stat` |
| CMP-51 | Evidências | N | Resumos versionados de execução por marco | `docs/evidence/` | — | — | — | avaliador | [planning/04](../planning/04-evidence-strategy.md) | Sem logs volumosos/sensíveis | todos os CA | revisão |
| CMP-52 | Política de fim de linha | N | Checkout LF em qualquer SO | `.gitattributes` | — | — | — | Git | [ADR-008](adr/ADR-008-politica-de-fim-de-linha.md) | **Aguarda Q-27** | RT-08 | clone Linux |

### 5.3 Componentes cuja criação **não** é necessária

| Componente descartado | Motivo |
|---|---|
| Dockerfiles / containers para API, worker e front | Node está garantido no host do avaliador; containerizar exigiria `node_modules` em volume, bind mount de anexos visíveis no host e hook ainda dependente do host. Mais complexidade sem ganho de requisito ([ADR-005](adr/ADR-005-gestao-de-processos.md)) |
| Gerenciador de processos externo (pm2, supervisord, concurrently) | `child_process.spawn` com grupo de processos resolve; dependência a menos |
| Makefile / task runner | `make` não está entre os pré-requisitos garantidos; scripts npm já são a convenção do repositório |
| Postgres compartilhado com orquestrador de bases | Q-02: torna "derrubar tudo que a subida iniciou" incompatível com "não afetar a outra" |
| Proxy reverso / Vite proxy | A configuração explícita por variável resolve RF-17 sem mudar o caminho das chamadas do front |
| Catálogo YAML de gates separado do código | Seria uma segunda fonte de verdade; o registro JS é executável e documentado (`--list`) |
| Framework próprio de gates | Ferramentas especializadas + adaptadores finos bastam |
| Semgrep / análise em container | Exigiria Python ou imagem extra; ESLint (AST) e dependency-cruiser cobrem as regras |
| Serviço de incidentes / CI | Fora de escopo (`§FE`); Markdown versionado basta |
| Husky / lint-staged | `core.hooksPath` com arquivo versionado faz o mesmo sem dependência; hook roda o projeto inteiro (tipos são globais) |

## 6. Mecanismos de integração

| De → para | Mecanismo |
|---|---|
| Usuário → harness | `npm run up\|down\|status\|gates` (raiz) ou `node harness/...` |
| Harness → Balcão | `api/.env` gerado + variáveis no `spawn`; scripts npm dos pacotes (`db:migrate`, `db:generate`, `seed`) |
| Harness → Docker | `docker compose -p <projeto> ... up -d --wait` / `down` |
| Harness → Git | `git rev-parse` (identidade, raiz), `git config core.hooksPath .githooks` |
| Git → harness | `.githooks/pre-commit` → `node harness/gates/run.mjs --profile pre-commit` |
| Executor → ferramentas | processos filhos com saída JSON, cwd controlado, caminhos normalizados para a raiz |
| Kit/avaliador → executor | `bash kit-gates/verificar.sh . "npm run gates"` |
