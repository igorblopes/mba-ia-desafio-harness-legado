# Balcão — harness de engenharia

O **Balcão** é uma central de chamados: clientes abrem chamados, uma IA faz a triagem (categoria e prioridade) em segundo plano, atendentes assumem, respondem e resolvem, e o admin acompanha as estatísticas.

- `api/`: API em Express + Prisma (Postgres) e o worker de triagem, um processo separado (`api/src/jobs/triage-worker.ts`).
- `web/`: front em React + Vite.
- `blackbox/`: testes caixa-preta da API (o contrato: rotas, corpos, status e erros não mudam).

Este fork instala sobre o Balcão um **harness de engenharia**, pedido pelo desafio descrito em [`ENUNCIADO.md`](ENUNCIADO.md) (fonte de verdade dos requisitos): um ambiente que sobe e desce com um comando, cópias (worktrees) que rodam ao mesmo tempo sem dividir nada, um comando de gates que barra as dez invariantes do desafio e três regras próprias, um hook de pre-commit, instruções enxutas para agentes e um registro de incidentes. O código do Balcão foi refatorado para respeitar as regras sem mudar o comportamento da API.

> **Estado desta documentação** (Passo 20, auditoria final, 2026-12-08). Revisão auditada: `ee01c50` (homologação do Passo 19, [docs/homologation](docs/homologation/README.md)); o commit do Passo 20 acrescenta só a documentação da auditoria ([docs/final-audit](docs/final-audit/README.md)). Tudo o que aparece como validado foi executado em **Linux** (Ubuntu 24.04, Node 22.23.5, npm 10.9.9, Docker 29.9.3, Compose v5.7.1). **Windows/WSL, Docker Desktop e macOS não foram testados.** O hook de pre-commit é versionado com bit de execução desde `98bd64f` (ACT-017, [§5.4](#54-hook-de-pre-commit)); num clone novo dessa revisão ele bloqueou os dois commits do Fluxo 7. A auditoria final (Passo 20) refez o fluxo do avaliador num clone novo: passos 1 a 9 aprovados, gates 13/13, `kit-gates/` 19/19 e 20 violações novas, diferentes das do kit, barradas ([docs/final-audit](docs/final-audit/README.md)).

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Como rodar](#2-como-rodar)
3. [Arquitetura](#3-arquitetura)
4. [Isolamento entre cópias](#4-isolamento-entre-cópias)
5. [Gates obrigatórios (G1–G10)](#5-gates-obrigatórios-g1g10)
6. [Gates próprios (B1–B3)](#6-gates-próprios-b1b3)
7. [Como aplicar os exemplos de violação](#7-como-aplicar-os-exemplos-de-violação)
8. [Decisões](#8-decisões)
9. [Agentes: instruções e governança](#9-agentes-instruções-e-governança)
10. [Registro de incidentes](#10-registro-de-incidentes)
11. [Testes e validações](#11-testes-e-validações)
12. [Problemas comuns](#12-problemas-comuns)
13. [Limitações e pendências](#13-limitações-e-pendências)
14. [Documentação complementar](#14-documentação-complementar)

## 1. Visão geral

| Capacidade | Como | Estado | Evidência |
|---|---|---|---|
| Subida e derrubada com um comando, a partir de um clone limpo | `npm run up` / `npm run down` (`harness/env/`) | Implementado e validado (Linux) | `npm run test:env` 29/29; clone limpo no Passo 18; [regression/05](docs/regression/05-operacional-isolamento-e-enforcement.md) |
| Cópias simultâneas sem dividir porta, banco, anexos nem worker | Identidade pelo caminho da pasta; um Postgres por cópia | Implementado e validado (Linux) | `test:isolation` 26 cenários; `test:isolation:adversarial` 35 PASS e 2 NOT RUN (Windows); [isolation-validation](docs/isolation-validation/README.md) |
| Comando único de gates G1–G10 + B1–B3 | `npm run gates` (`harness/gates/`) | Implementado e validado | `kit-gates/` 19/19; `test:mandatory` 131/131; `test:custom` 68/68; `test:adversarial` 72/72 |
| Código conforme às regras | 55 linhas de violação antigas corrigidas no código, sem supressão | Validado | `npm run gates` APROVADO, código 0; [remediation](docs/remediation/12-remediation-summary.md) |
| Hook de pre-commit (tipo e lint) | `.githooks/pre-commit`, ativado por `npm run up` | Implementado; versionado com modo `100755` desde `98bd64f` (ACT-017) | [INC-010](docs/incidentes/INC-010.md), [§5.4](#54-hook-de-pre-commit) |
| Instruções para agentes | [`AGENTS.md`](AGENTS.md) (53 linhas) + [`docs/context/`](docs/context/README.md) | Implementado; avaliado com sessões novas de agente | [agent-evaluation](docs/agent-evaluation/README.md) |
| Registro de incidentes | [`docs/incidentes.md`](docs/incidentes.md) (16 incidentes) | Implementado | [§10](#10-registro-de-incidentes) |
| API funcionando como antes | Caixa-preta e regressão comparada com o original `e515681` no ar | Validado (0 regressões; 1 defeito herdado) | [regression](docs/regression/README.md) |

O que o harness **não** garante: os gates verificam estrutura (tipos, lint, imports, uso de arquivos), não a semântica do código; o isolamento é feito por nomes, portas e dono de processo e de container, não por sandbox do sistema operacional; os agentes foram avaliados com um único modelo e tarefas curtas. Detalhe em [§13](#13-limitações-e-pendências).

## 2. Como rodar

### 2.1. Pré-requisitos

| Ferramenta | Versão | Para quê | Obrigatório? |
|---|---|---|---|
| Linux ou macOS | Validado só em Linux (Ubuntu 24.04); macOS não executado. No Windows, WSL 2 com o clone dentro do Linux (não testado) | Os scripts usam `ps` e `/proc` (Linux) ou `lsof` (macOS) | Sim |
| Node.js | `>=22.12` (`engines` e checagem da subida; `.nvmrc` = `22`). Validado: 22.23.5 | Harness, API, front, ferramentas de gate | Sim |
| npm | O que vem com o Node 22. Validado: 10.9.9 | `npm ci` e scripts | Sim |
| Git | Com `git worktree`. Validado: o do Ubuntu 24.04 | Identidade da cópia, hook, kit | Sim |
| Docker com `docker compose` v2 | Daemon acessível sem `sudo`. Validado: Docker 29.9.3, Compose v5.7.1 | Um Postgres 16 por cópia | Sim |
| Playwright e Chromium | Os já instalados na máquina; o pacote `playwright` precisa ser encontrado pelo Node a partir da raiz da cópia, da pasta atual ou do seu `HOME` (por exemplo `cd ~ && npm install playwright && npx playwright install chromium`). Instalação global (`npm install -g`) não é encontrada | Só a camada de navegador de `npm run test:regression` (sem eles, essa camada fica `NOT RUN`) | Não |

Nada mais precisa ser instalado globalmente: as ferramentas de gate (TypeScript, ESLint, typescript-eslint, dependency-cruiser, knip, Vitest) estão nos `package-lock.json` e entram pela subida. A subida confere os pré-requisitos antes de criar qualquer recurso e diz o que falta (código 2).

### 2.2. Instalação

```bash
git clone <URL do fork> copia-a
cd copia-a
npm run up
```

Não há passo manual: a própria subida roda `npm ci` na raiz, em `api/` e em `web/` (só quando falta ou mudou algo) e gera o `api/.env` a partir de `api/.env.example`. **Use `npm ci`, não `npm install`**: dependendo da versão do npm, `npm install` reescreve metadados dos `package-lock.json` (aviso do desafio). Se algum lockfile mudar durante a instalação, a subida para com erro.

### 2.3. Subir

Na raiz da cópia:

```bash
npm run up
```

O comando:

1. confere Node, npm, Git, `ps`, os arquivos versionados, Docker, Compose e o daemon;
2. calcula a identidade da cópia (`<pasta>-<hash do caminho>`) e reserva portas próprias, gravadas em `.balcao/instance.json`;
3. instala as dependências com `npm ci` quando necessário (lockfiles preservados) e gera o cliente Prisma;
4. ativa o hook de pre-commit (`git config core.hooksPath .githooks`);
5. sobe o Postgres 16 da cópia (`docker compose -p balcao-<id>`, publicado só em `127.0.0.1`) e espera ele ficar saudável;
6. aplica as migrations no banco da cópia, cria e migra o banco de testes (`<banco>_test`) e roda a seed (idempotente);
7. sobe API, worker e front em segundo plano e só diz `READY` quando cada um responde na porta que é dele e o front é aceito pela API (CORS);
8. imprime o resumo abaixo e devolve o terminal.

Rodar `npm run up` de novo com tudo no ar não duplica nada: os serviços saudáveis são mantidos (mesmos PIDs), só o que caiu é reiniciado, e a seed cria 0 registros (no Passo 18: 8,6 s, `READY`). Códigos: `0` pronto, `1` falha (etapa indicada, com o fim do log), `2` pré-requisito ou configuração, `130` interrompido.

### 2.4. O que a subida informa

Saída real da primeira subida num clone limpo (Passo 18, EVD-P18-010 no [índice de evidências](docs/delivery/06-evidence-index.md)); só o caminho da pasta foi trocado por `/caminho/para`:

```text
[DB] seed ok: admin@balcao.dev, agente@balcao.dev, cliente@balcao.dev (6 registro(s) criado(s))
...
========================================
Balcão — ambiente desta cópia no ar
========================================
Instância ... copia-a-e2e81c8a
Cópia ....... /caminho/para/copia-a
[OK] Pré-requisitos  [OK] Dependências  [OK] Banco de dados  [OK] Migrations  [OK] Seed
[OK] API (iniciado)  [OK] Worker (iniciado)  [OK] Front (iniciado)  [OK] Front→API (CORS)

  Front ...... http://localhost:25795
  API ........ http://localhost:23985        (health: http://localhost:23985/api/health)
  Banco ...... balcao_copia_a_e2e81c8a em 127.0.0.1:20175   (testes: balcao_copia_a_e2e81c8a_test)
               postgresql://balcao:balcao@127.0.0.1:20175/balcao_copia_a_e2e81c8a  (credencial pública de dev)
  Anexos ..... /caminho/para/copia-a/.balcao/uploads
  Worker ..... PID 1520 (triagem a cada 2000 ms, só no banco balcao_copia_a_e2e81c8a)
  IA ......... fake (sem chave)
  Recursos Docker:
    projeto balcao-copia-a-e2e81c8a · container balcao-copia-a-e2e81c8a-db-1 · rede balcao-copia-a-e2e81c8a_default · volume balcao-copia-a-e2e81c8a_pgdata
  Processos .. API 1481 · Worker 1520 · Front 1645
  Contas da seed (credenciais públicas de desenvolvimento):
    admin@balcao.dev / Admin@123 · agente@balcao.dev / Agente@123 · cliente@balcao.dev / Cliente@123
  Estado ..... .balcao/instance.json · logs em .balcao/logs/ (api.log, worker.log, web.log, up.log)
  Derrubar ... npm run down (só esta cópia)        Estado ... npm run status

Status: READY (37.4 s)
```

| Informação | Fixa ou da cópia? |
|---|---|
| Instância, banco, projeto/container/rede/volume Docker | Da cópia: derivados do nome e do caminho da pasta |
| Portas do front, da API e do banco | Da cópia: faixa 20000–32767, gravadas em `.balcao/instance.json` e repetidas nas próximas subidas; mudam sozinhas se outro programa tomar a porta (`[PORTAS] … -> …`) |
| Pasta de anexos | Da cópia: `<cópia>/.balcao/uploads` |
| PIDs | Mudam a cada início de processo |
| Usuário e senha do Postgres (`balcao`/`balcao`), contas da seed, modo da IA | Fixos (públicos, só de desenvolvimento) |

**Use sempre os endereços que a sua subida imprimir** (ou `npm run status`); os números acima são de uma execução. Abra o front por `localhost`, não por `127.0.0.1` (o CORS da API aceita só `http://localhost:<porta do front>`).

### 2.5. Acesso

| Componente | Como acessar | De onde vem o endereço |
|---|---|---|
| Front | Navegador no endereço `Front …` | Saída de `npm run up` ou `npm run status` |
| API | Endereço `API …`, rotas em `/api/*`; saúde em `/api/health` | idem |
| Banco | `postgresql://balcao:balcao@127.0.0.1:<porta>/<banco>` (só para diagnóstico) | idem |
| Logs | `.balcao/logs/{api,worker,web,up}.log` | Pasta da cópia |

Não há interface administrativa separada: o admin usa o próprio front (tela de estatísticas).

### 2.6. Contas da seed

| Papel | E-mail | Senha |
|---|---|---|
| admin | `admin@balcao.dev` | `Admin@123` |
| atendente | `agente@balcao.dev` | `Agente@123` |
| cliente | `cliente@balcao.dev` | `Cliente@123` |

São as contas do Balcão original (`api/prisma/seed.ts`), credenciais públicas só de desenvolvimento, criadas pela subida. Login real pela API no Passo 18: as três responderam 200 com os papéis `admin`, `agent` e `customer`; senha errada respondeu 401 `invalid_credentials`. A seed também cria três chamados de exemplo, e rodá-la de novo não duplica nada.

Para testar uma conta pela API: `curl -X POST <API>/api/auth/login -H "content-type: application/json" -d '{"email":"cliente@balcao.dev","password":"Cliente@123"}'`. A resposta traz `token` (use como `Authorization: Bearer <token>`) e `user.role`. As demais rotas estão em `api/src/http/routes/` e o contrato completo é a suíte `blackbox/`.

### 2.7. Rodar os gates

```bash
npm run gates
```

Roda **todas** as verificações (G1–G10 e B1–B3), sem parar na primeira falha, e termina com a lista de violações, uma por linha: `<regra> <arquivo>` (dependência sem uso: `G10 <package.json> <dependência>`). Não precisa do ambiente no ar, não instala nada e não altera arquivos; precisa das dependências instaladas (`npm run up`, ou `npm ci` na raiz, em `api/` e em `web/`). Leva cerca de 10 s.

| Código | Significa |
|---|---|
| `0` | APROVADO: as 13 regras foram executadas e passaram |
| `1` | REPROVADO: há violações (lista no fim) |
| `2` | INCOMPLETO ou erro operacional: ferramenta ausente, configuração de gate desligada ou enfraquecida, catálogo inválido. **Nunca é aprovação** |
| `130` / `143` | Interrompido |

Detalhe do executor em [§5.3](#53-executor-central).

### 2.8. Derrubar

```bash
npm run down              # encerra API, worker, front e o container do banco desta cópia; mantém os dados
npm run down -- --purge   # igual, e apaga o volume do banco e a pasta de anexos desta cópia
npm run status            # estado real: 0 pronto · 1 degradado · 3 parado (-- --json para scripts)
```

`npm run down` só encerra processos registrados por esta cópia (PID, grupo, linha de comando e binário dentro da pasta) e só remove o projeto Compose cujo `working_dir` é esta pasta. O volume do banco e `.balcao/uploads` ficam (a próxima subida reaproveita os dados); `--purge` apaga só os desta cópia. Repetir `down` com tudo parado termina com código 0. Códigos: `0` encerrado, `1` algo não pôde ser encerrado. Não use `docker compose down -v`, `docker system prune` nem `kill` pela porta: podem atingir outras cópias.

### 2.9. Configurações

Nenhuma é obrigatória. A subida gera o `api/.env` (ignorado pelo Git) e ajusta só as chaves que gerencia, preservando as suas.

| Configuração | Padrão | Para quê |
|---|---|---|
| `api/.env`: `DATABASE_URL`, `DATABASE_URL_TEST`, `PORT`, `CORS_ORIGIN` | Gerenciadas pela subida, por cópia | Ligam API, worker e testes de integração ao banco e às portas da cópia |
| `api/.env`: `UPLOAD_DIR`, `JWT_SECRET` | Por cópia (`.balcao/uploads`, `dev-secret-<id>`), salvo se você definir outro valor | Anexos e segredo de sessão por cópia |
| `api/.env`: `AI_MODE`, `OPENAI_API_KEY`, `TRIAGE_INTERVAL_MS` | `fake`, vazio, `2000` | IA fake por padrão; `AI_MODE=openai` exige chave (não exercitado) |
| `BALCAO_API_PORT`, `BALCAO_WEB_PORT`, `BALCAO_DB_PORT` | Não definidas | Fixam uma porta (uso avançado; se estiver ocupada, a subida falha em vez de realocar) |
| `BALCAO_INSTANCE` | Não definida | Troca o identificador da cópia |
| `BALCAO_DB_NAME`, `BALCAO_COMPOSE_PROJECT`, `BALCAO_TIMEOUT_<ETAPA>_MS` | Não definidas | Uso avançado e testes do harness |

Não copie `api/.env` nem `.balcao/` de outra cópia (se copiar, a cópia nova percebe e gera os seus) e não versione esses arquivos.

### 2.10. Subida manual (alternativa do README original)

Os comandos individuais continuam funcionando com os valores padrão (portas 4000/5173/5432, banco `balcao`, anexos em `/tmp/balcao/uploads`) e servem para **uma** cópia só: `docker compose up -d` na raiz; em `api/`, `npm ci`, `cp .env.example .env`, `npm run db:migrate`, `npm run seed`, `npm run dev` e, em outro terminal, `npm run worker`; em `web/`, `npm ci` e `npm run dev`. Processos iniciados assim não são gerenciados por `npm run down`, e `npm run up` se recusa a subir enquanto eles estiverem no ar.

### 2.11. IA

Por padrão a API usa o modo fake (`AI_MODE=fake`), que classifica os chamados por palavras-chave e não precisa de chave. Para usar a OpenAI, coloque `AI_MODE=openai` e preencha `OPENAI_API_KEY` no `api/.env` (esse modo compila, mas não foi exercitado neste projeto).

## 3. Arquitetura

```mermaid
flowchart LR
  subgraph Copia["Uma cópia (clone ou worktree)"]
    WEB["web/ — React + Vite<br/>rede só em web/src/api/"] -->|"HTTP + JWT, CORS da cópia"| API["api/ — Express<br/>http → services → repositories"]
    API --> DB[("Postgres 16 da cópia<br/>container e volume próprios")]
    WK["worker de triagem<br/>processo separado"] --> DB
    API --> UP["anexos<br/>.balcao/uploads"]
    WK --> IA["integrations/ — IA fake (padrão)"]
  end
  H["harness/env — up · down · status"] -.->|"cria, vigia e encerra"| Copia
  G["harness/gates — npm run gates"] -.->|"lê o código"| Copia
  HK[".githooks/pre-commit"] -->|"--only G1,G2,G4–G9,B1–B3"| G
  KIT["kit-gates/ (oficial)"] -->|"planta violações e chama"| G
```

| Parte | Responsabilidade | Onde |
|---|---|---|
| Produto: API | Rotas HTTP (`http/`), regras de negócio (`services/`), acesso a dados (`repositories/`), configuração (`config/`), domínio e erros (`domain/`), IA (`integrations/`); a raiz de composição `api/src/composition.ts` liga os repositórios concretos aos serviços | `api/src/` ([arquitetura vigente](docs/context/arquitetura.md)) |
| Produto: worker | Lê chamados pendentes no banco da cópia e grava a triagem; não há fila externa | `api/src/jobs/triage-worker.ts` |
| Produto: front | Páginas e componentes; rede, sessão e URL da API só em `web/src/api/`; configuração em `web/src/config/` | `web/src/` |
| Harness: ambiente | Identidade, portas, `.env`, Compose, migrations, seed, processos, readiness, trava por cópia | `harness/env/` |
| Harness: enforcement | Executor, catálogo, adaptadores, regras ESLint locais, controles de integridade das configurações | `harness/gates/`, `eslint.config.mjs`, `.dependency-cruiser.cjs`, `api/knip.json`, `web/knip.json` |
| Harness: validação | Testes do executor, cenários G/B, adversariais, isolamento, regressão, exemplos de violação | `harness/gates/tests/`, `harness/env/tests/`, `harness/regression/`, `harness/violacoes/` |
| Governança | Instruções dos agentes, contexto por área, registro de incidentes (processo manual, versionado) | `AGENTS.md`, `CLAUDE.md`, `docs/context/`, `docs/incidentes.md` |

Decisões em [ADRs](docs/architecture/adr/README.md) (ADR-001 a ADR-019). O registro de incidentes não é automatizado: é um procedimento documental seguido por pessoas e agentes ([§10](#10-registro-de-incidentes)).

## 4. Isolamento entre cópias

### 4.1. Como funciona

Cada clone ou worktree é uma instância independente, **identificada pelo caminho real da pasta**: `id = <nome da pasta>-<sha256(caminho)[0..8]>`. Dela saem todos os recursos, sem configuração manual e sem coordenador global (uma cópia nunca espera outra).

| Recurso | Estratégia | Tipo | Evidência |
|---|---|---|---|
| Portas (front, API, banco) | Sequência determinística por id na faixa 20000–32767, gravada; porta ocupada → próxima livre (até 3 tentativas, também se tomada entre a escolha e o uso); dono do socket conferido antes de `READY` | Lógico | ISO-005, ISO-018, ISO-ADV-PRT-001/002 |
| Banco | Um container Postgres por cópia (projeto Compose `balcao-<id>`), volume próprio, banco `balcao_<pasta>_<hash>` e `_test` | Físico (container e volume próprios) | ISO-006, ISO-007, ISO-008 |
| Anexos | `<cópia>/.balcao/uploads` | Físico (pasta própria) | REG-ISO-003; guia abaixo |
| Worker | Processo da cópia, com o `.env` da cópia; só enxerga o banco dela | Lógico | ISO-010, REG-ISO-003 |
| Front ↔ API | `VITE_API_URL` da cópia; `CORS_ORIGIN` só aceita o front da cópia | Lógico | ISO-011 |
| Sessão | `JWT_SECRET` por cópia: token de A é recusado em B (401) | Lógico | ISO-012, REG-ISO-004 |
| Processos e estado | Registro em `.balcao/run/`; dono = PID + grupo + comando + binário dentro da pasta; trava local `.balcao/lock` | Lógico | ISO-019, ISO-ADV-PRC-002 |
| Gates | Rodam só com os `node_modules` e os arquivos da cópia; temporários numa pasta própria por execução | Lógico | REG-ISO-005/006, `test:custom` (cópias concorrentes) |
| Encerramento | `down` só sinaliza processos validados da cópia e só remove o projeto Compose cujo `working_dir` é a pasta | Lógico | ISO-015, ISO-016, REG-ISO-008 |

Compartilhados de propósito: o Docker Engine, a imagem `postgres:16`, os caches do npm e do Prisma, os objetos Git das worktrees e a credencial pública `balcao`/`balcao`. Os porquês (um Postgres por cópia, portas por sequência, segredo JWT por cópia) estão em [§8.1](#81-como-as-cópias-foram-isoladas).

### 4.2. Guia: duas cópias ao mesmo tempo

Executado no Passo 18 nesta ordem (EVD-P18-070):

```bash
cd copia-a && npm run up                      # 1. cópia A (anote Front, API, Banco e Anexos)
git worktree add ../copia-b                   # 2. cópia B, sem derrubar A
cd ../copia-b && npm run up                   #    portas, banco, anexos e worker próprios
npm run status                                # 3. endereços de B (em copia-a, os de A)
```

4. Nos dois fronts, entre com o cliente da seed. Em A, abra o chamado `Fatura em dobro, urgente` com a descrição `Paguei duas vezes a mesma fatura.`: em poucos segundos a tela troca "Em triagem" por "Financeiro / prioridade Urgente". Anexe um `.txt`: ele aparece em `copia-a/.balcao/uploads`, não na de B. A lista de B não mostra o chamado de A.
5. `npm run gates` nas duas: código 0.
6. Só em A, aplique um exemplo de violação ([§7](#7-como-aplicar-os-exemplos-de-violação)), por exemplo `cp harness/violacoes/B2-a-job-com-prisma/arquivos/api/src/jobs/contagem-falhas.ts.modelo api/src/jobs/contagem-falhas.ts`, e rode `npm run gates` nas duas.
7. Restaure A (`rm api/src/jobs/contagem-falhas.ts`) e rode os gates de novo.
8. `npm run down` em A; B continua respondendo em `<API de B>/api/health`.
9. `npm run up` em A de novo (dados preservados); depois `npm run down` nas duas.

| Operação | Cópia A | Cópia B | Observado no Passo 18 |
|---|---|---|---|
| Subida | READY | READY | portas de A 25795/23985/20175; de B 27977/28427/20876 |
| Negócio | chamado triado `billing/urgent`, 1 anexo | o id de A dá 404; 0 anexos; token de A dá 401 | igual ao esperado |
| Gates iniciais | 0 | 0 | igual |
| Violação só em A | 1 (`G10` e `B2 api/src/jobs/contagem-falhas.ts`) | 0 | igual |
| Restauração de A | 0, `git status` limpo | 0 | igual |
| `down` em A | STOPPED, volume preservado | READY, `/api/health` 200 | igual |
| A de novo | READY, chamado anterior encontrado (200) | READY | igual |

No guia do Passo 18 a operação de negócio foi feita pela API (`curl`), não pela tela; os mesmos fluxos pela tela, nas duas cópias, estão na regressão do Passo 17 (REG-E2E-001..003, REG-ISO-001..009). Para remover a worktree depois: `npm run down -- --purge` dentro dela e, em `copia-a`, `git worktree remove ../copia-b`. Versão automatizada: `node harness/regression/two-copies.mjs` (nove cenários REG-ISO).

## 5. Gates obrigatórios (G1–G10)

### 5.1. Regras e ferramentas

Invariantes como estão no [`ENUNCIADO.md`](ENUNCIADO.md); a especificação de cada uma (escopo, exemplos, como corrigir) está em `docs/specifications/gates/<ID>.md`.

| Regra | Invariante | Ferramenta | Configuração | Especificação |
|---|---|---|---|---|
| G1 | Zero erro de tipo em `api/` e `web/` | TypeScript 5.9.3 (`tsc --noEmit` de cada app, por `harness/gates/checks/tsc.mjs`) | `api/tsconfig.json`, `web/tsconfig.json` | [G1](docs/specifications/gates/G1.md) |
| G2 | Lint sem erro e sem warning em `api/` e `web/` (sem uso, `any` explícito) | ESLint 10.16.0 + typescript-eslint 8.74.0 | `eslint.config.mjs` | [G2](docs/specifications/gates/G2.md) |
| G3 | Unitários da API (`api/src/**/*.test.ts`) rodam e passam | Vitest 5.0.3 (da API) | `api/vitest.config.mts` | [G3](docs/specifications/gates/G3.md) |
| G4 | `api/src/http/` não importa `@prisma/client` nem `api/src/repositories/` | dependency-cruiser 18.9.0 | `.dependency-cruiser.cjs` | [G4](docs/specifications/gates/G4.md) |
| G5 | `process.env` só em `api/src/config/`; `import.meta.env` só em `web/src/config/` | ESLint, regra local `balcao/g5-env-access` | `eslint.config.mjs`, `harness/gates/eslint-plugin-balcao/` | [G5](docs/specifications/gates/G5.md) |
| G6 | `api/src/services/` não importa `express`, `multer` nem `api/src/http/`, nem só tipo | dependency-cruiser (`tsPreCompilationDeps: 'specify'`) | `.dependency-cruiser.cjs` | [G6](docs/specifications/gates/G6.md) |
| G7 | `openai` só em `api/src/integrations/` | dependency-cruiser | `.dependency-cruiser.cjs` | [G7](docs/specifications/gates/G7.md) |
| G8 | Nada em `web/` importa `api/`, nem só tipo | dependency-cruiser | `.dependency-cruiser.cjs` | [G8](docs/specifications/gates/G8.md) |
| G9 | Nenhum import circular em `api/src/` e `web/src/` | dependency-cruiser | `.dependency-cruiser.cjs` | [G9](docs/specifications/gates/G9.md) |
| G10 | Nenhum arquivo, export (inclusive de tipo) ou dependência sem uso em `api/` e `web/` | knip 6.50.0 + `harness/gates/checks/knip-tags.mjs` (as tags `@public`/`@beta`/`@alias` não escondem export) | `api/knip.json`, `web/knip.json` | [G10](docs/specifications/gates/G10.md) |

Exceção única, a que define a regra: `api/src/config/` e `web/src/config/` na G5 (e na B1). Nenhum arquivo de `api/src/` ou `web/src/` fica fora das verificações, e não há comentário de supressão (`git grep -n -E "eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck" -- api/src web/src` não encontra nada). As regras valem também para `.js`, `.jsx`, `.mjs`, `.cjs` e `.d.ts` próprios nessas pastas (Passo 15). Catálogo com escopo, exceções e evidência de cada regra: [docs/delivery/04](docs/delivery/04-gate-catalog.md).

### 5.2. Efetividade

- `kit-gates/` (oficial): 19/19 violações barradas com a linha de base aprovada (`bash kit-gates/verificar.sh . "npm run gates"`, que exige `git status` limpo). **Rode o kit de novo sempre que mexer na configuração de uma ferramenta de gate**: uma opção errada pode desligar uma regra sem aviso.
- `npm run test:mandatory`: 131 cenários de G1–G10 com outras formas de escrever o mesmo erro. `npm run test:adversarial`: 72 cenários (formas equivalentes, JS, `.d.ts`, tags, catálogo, ambiente), Mutation Score 47/49 = 95,9%. As duas mutações que escapam são limitações registradas (`it.fails` na G3 e import com especificador calculado na B2). Isso não prova que nenhuma forma escapa: [adversarial-validation/08](docs/adversarial-validation/08-limites-e-riscos-residuais.md).

### 5.3. Executor central

`npm run gates` (`harness/gates/run.mjs`) lê o catálogo `harness/gates/registry.mjs` (13 regras, 11 unidades de ferramenta), valida o catálogo, roda **todas** as unidades em sequência, mesmo depois de uma falha, e consolida o resultado por regra.

```bash
npm run gates                    # execução integral: a única que vale como aprovação
npm run gates -- --list          # catálogo: regras, unidades e ferramentas (não executa)
npm run gates -- --only G4,B2    # execução parcial, rotulada como tal (para iterar)
```

- Estados por regra: `PASS`, `FAIL`, `ERROR`, `BLOCKED` (ferramenta ausente), `NOT IMPLEMENTED`, `NOT RUN` e `SKIPPED` (fora do `--only`). Só `PASS` nas 13 dá código 0.
- **Fail-closed:** ferramenta ausente, saída ilegível, configuração de gate desligada ou enfraquecida (controles `config-*` com canários), unidade obrigatória removida do catálogo (`REQUIRED_UNITS`) ou regra obrigatória ausente (`REQUIRED_RULES`) viram erro, código 2, nunca aprovação. Variáveis de ambiente que mudam o comportamento das ferramentas são removidas do processo delas (`TOOL_ENV_DENY`).
- A seção `-- Diagnósticos --` mostra, para cada falha, a ferramenta, o arquivo, a causa e a especificação a ler; a última seção, `-- Violações (N) --`, é a lista no formato do kit.

Contrato completo: [gates/02](docs/gates/02-gate-execution-contract.md) e [gates/04](docs/gates/04-result-and-exit-code-policy.md).

### 5.4. Hook de pre-commit

`npm run up` ativa o hook (`git config core.hooksPath .githooks`; vale para o clone e para todas as worktrees). A cada `git commit`, [`.githooks/pre-commit`](.githooks/pre-commit) roda `node harness/gates/run.mjs --only G1,G2,G4,G5,G6,G7,G8,G9,B1,B2,B3` — **G1 (tipo)** e **G2 (lint, que pega variável sem uso)** inclusive — e bloqueia o commit se algo falhar. G3 (testes) e G10 (código sem uso, que acusaria trabalho em andamento) ficam para `npm run gates`. O hook analisa a árvore de trabalho inteira.

> **Bit de execução (ACT-017, [INC-010](docs/incidentes/INC-010.md)).** Até `dae63f3` o arquivo estava versionado com modo `100644`; no Linux e no macOS o Git ignorava o hook (`hint: The '.githooks/pre-commit' hook was ignored because it's not set as executable`) e o commit com erro de tipo passava. Desde `98bd64f` o modo é `100755`: num clone novo dessa revisão, depois de `npm run up`, os dois commits do Fluxo 7 (erro de tipo e variável sem uso) foram bloqueados com `G1` e `G2` (HOM-HOOK-003, Passo 19). Se a subida avisar `AVISO: .githooks/pre-commit sem permissão de execução`, a cópia perdeu o modo (veja §12).

## 6. Gates próprios (B1–B3)

Três regras do Balcão, escolhidas a partir de problemas reais deste repositório ([análise de gaps](docs/gap-analysis/17-gap-analysis-summary.md), [ADR-016](docs/architecture/adr/ADR-016-regras-proprias-do-harness.md)). Rodam nas mesmas execuções do ESLint e do dependency-cruiser, são exigidas pelo executor (removê-las ou enfraquecê-las dá código 2) e aparecem na lista como `B1 <arquivo>`, `B2 <arquivo>`, `B3 <arquivo>`.

| Regra | Protege | Por quê (o que foi achado no Balcão) | O que G1–G10 não cobrem | Ferramenta | Especificação |
|---|---|---|---|---|---|
| **B1** | Nenhum endereço, porta, URL de banco ou pasta de dados fixo fora de `api/src/config/` e `web/src/config/` | O Balcão "achava que era a única cópia": URL `localhost:4000` no front, `/tmp/balcao/uploads`, portas fixas. Com duas cópias, um valor fixo faz uma falar com a outra | A G5 só olha a leitura de `process.env`/`import.meta.env`; um literal fixo passa | ESLint, regra local `balcao/b1-valor-de-instancia-fixo` (`eslint.config.mjs`) | [B1](docs/specifications/gates/B1.md) |
| **B2** | Só `api/src/repositories/` acessa o banco; repositório concreto só é ligado em `api/src/composition.ts` e nas entradas de `api/src/jobs/` | O worker abria o próprio `PrismaClient` (VIO-041); serviço importando repositório concreto acopla a regra de negócio ao banco | A G4 protege só `http/`; jobs e serviços ficavam livres | dependency-cruiser, regras `b2-*` (`.dependency-cruiser.cjs`) | [B2](docs/specifications/gates/B2.md) |
| **B3** | `fetch`, clientes HTTP, WebSocket, `localStorage`/`sessionStorage` e `API_URL` do front só em `web/src/api/` | A página de detalhe chamava a API e lia o token sozinha (VIO-047), fora do tratamento de 401 e da URL da cópia | G5 e G8 não olham chamadas de rede nem sessão | ESLint, regra local `balcao/b3-rede-fora-da-camada-api` (`eslint.config.mjs`) | [B3](docs/specifications/gates/B3.md) |

As violações reais que motivaram B2 e B3 foram corrigidas no código antes de a regra passar a ser exigida ([gates/custom/04](docs/gates/custom/04-remediation-and-regression.md)). Limitações conhecidas (ex.: import com especificador calculado em tempo de execução na B2): [gates/custom/07](docs/gates/custom/07-known-limitations.md).

## 7. Como aplicar os exemplos de violação

Os exemplos ficam versionados em [`harness/violacoes/`](harness/violacoes/), fora de `api/src` e `web/src`, no formato do `kit-gates/` (`manifesto` + `arquivos/<caminho>.modelo`; a extensão `.modelo` mantém o arquivo fora de qualquer análise). Cada um é aplicado só na hora do teste.

**Antes:** na raiz de uma cópia com as dependências instaladas, `git status` limpo e `npm run gates` com código 0. O ambiente não precisa estar no ar.

| Exemplo | Aplicar | `npm run gates` | Restaurar |
|---|---|---|---|
| B1 — URL fixa no front | `cp harness/violacoes/B1-a-url-fixa-no-front/arquivos/web/src/api/relatorio-url.ts.modelo web/src/api/relatorio-url.ts` | código 1, `B1 web/src/api/relatorio-url.ts` | `rm web/src/api/relatorio-url.ts` |
| B1 — pasta fixa num serviço | `cp harness/violacoes/B1-b-pasta-fixa-no-servico/arquivos/api/src/services/espelho-anexos.ts.modelo api/src/services/espelho-anexos.ts` | código 1, `B1 api/src/services/espelho-anexos.ts` | `rm api/src/services/espelho-anexos.ts` |
| B2 — job com `PrismaClient` | `cp harness/violacoes/B2-a-job-com-prisma/arquivos/api/src/jobs/contagem-falhas.ts.modelo api/src/jobs/contagem-falhas.ts` | código 1, `B2 api/src/jobs/contagem-falhas.ts` | `rm api/src/jobs/contagem-falhas.ts` |
| B2 — serviço com repositório concreto | `cp harness/violacoes/B2-b-servico-com-repositorio-concreto/arquivos/api/src/services/relatorio-service.ts.modelo api/src/services/relatorio-service.ts` | código 1, `B2 api/src/services/relatorio-service.ts` | `rm api/src/services/relatorio-service.ts` |
| B3 — `fetch` numa página | `cp harness/violacoes/B3-a-fetch-na-pagina/arquivos/web/src/pages/ExportarPage.tsx.modelo web/src/pages/ExportarPage.tsx` | código 1, `B3 web/src/pages/ExportarPage.tsx` | `rm web/src/pages/ExportarPage.tsx` |
| B3 — sessão num componente | `cp harness/violacoes/B3-b-sessao-no-componente/arquivos/web/src/components/Sessao.tsx.modelo web/src/components/Sessao.tsx` | código 1, `B3 web/src/components/Sessao.tsx` | `rm web/src/components/Sessao.tsx` |

Cada arquivo novo também gera uma linha `G10` (arquivo sem uso); a linha da regra própria é a que demonstra a regra, e o resumo mostra `[B<n>] FAIL`. O diagnóstico explica a correção, por exemplo: `api/src/jobs/contagem-falhas.ts b2-prisma-fora-dos-repositorios: importa … @prisma/client … — B2: só api/src/repositories/ usa o cliente do banco. Acrescente um método a um repositório (ou crie um) e use-o`. **Depois de restaurar**, `npm run gates` volta a código 0 e o `git status` fica limpo.

No Passo 18 os seis exemplos foram executados exatamente assim: detecção pela regra esperada, código 1, restauração e volta ao código 0 em todos ([docs/delivery/05](docs/delivery/05-documentation-validation.md)). Para rodar os seis de uma vez, julgados pelo próprio `kit-gates/verificar.sh`: `npm run gates:exemplos` (ou `npm run gates:exemplos -- B2`). Passo a passo com saídas esperadas: [gates/custom/06](docs/gates/custom/06-violation-demonstrations.md). Para G1–G10, os exemplos oficiais são os do `kit-gates/` ([`kit-gates/README.md`](kit-gates/README.md)).

## 8. Decisões

### 8.1. Como as cópias foram isoladas

| Decisão | Alternativas descartadas | Por quê, no Balcão | Custo aceito | ADR |
|---|---|---|---|---|
| Identidade = nome da pasta + hash do caminho real | Contador global; variável manual | O avaliador cria `copia-b` com `git worktree add` e roda só a subida; o caminho é o que sempre difere e não exige passo manual | Mover a pasta sem `down` deixa um container órfão (avisado, nunca removido sozinho) | [ADR-002](docs/architecture/adr/ADR-002-identificacao-das-instancias.md) |
| Portas por sequência determinística por cópia (20000–32767), gravadas | Porta 0 do sistema; portas fixas com deslocamento | Portas repetidas entre subidas (o endereço anotado continua valendo) e fora das faixas efêmeras do Linux e do Windows | Colisão com outro programa ainda é possível: tratada no uso, com realocação | [ADR-003](docs/architecture/adr/ADR-003-gerenciamento-de-portas.md) |
| Um Postgres (container e volume) por cópia | Várias bases no mesmo Postgres | O `down` de uma cópia não pode derrubar o banco da outra, e o `docker-compose.yml` do Balcão já sobe um Postgres; o brief aceita as duas formas | Mais memória e uma porta a mais por cópia | [ADR-004](docs/architecture/adr/ADR-004-persistencia-e-recursos-por-copia.md) |
| Processos com dono verificável (PID, grupo, comando, binário na pasta) | Encerrar pela porta ou pelo nome | Encerrar pela porta derrubaria outra cópia ou outro programa | Processos iniciados à mão não são gerenciados (a subida recusa e explica) | [ADR-005](docs/architecture/adr/ADR-005-gestao-de-processos.md) |
| `.env`, CORS, anexos e **segredo JWT** gerados por cópia | Copiar o `.env.example` | Com segredo comum, um token de admin de A era aceito em B (INC-001) | Tokens antigos deixam de valer depois da primeira subida | [ADR-006](docs/architecture/adr/ADR-006-configuracao-gerada-e-ligacao-front-api.md) |
| Readiness pelo dono da porta | Só "a porta responde" | Um processo estranho na porta fazia a subida dizer `READY` (INC-013) | `/proc` no Linux, `lsof` no macOS | ADR-005, [isolation-validation/05](docs/isolation-validation/05-deficiencias-e-correcoes.md) |

Detalhe, limites e recuperação: [isolation/10](docs/isolation/10-isolation-summary.md), [isolation/03](docs/isolation/03-resource-isolation-matrix.md).

### 8.2. Como as violações que já existiam foram corrigidas

Quando os gates foram ligados (Passo 8), `npm run gates` listava **55 linhas**, de 37 violações preexistentes (G2, G4–G10; G1 e G3 já passavam). Todas foram corrigidas **no código**, em oito unidades, sem mudar configuração de gate, sem supressão e sem excluir arquivo:

| Unidade | Gate | O que estava errado | Correção |
|---|---|---|---|
| REM-01, REM-02 | G5 | `process.env` em 6 arquivos da API e `import.meta.env` em 3 do front | `api/src/config/runtime.ts` e `web/src/config/env.ts` concentram a leitura, com os mesmos valores padrão |
| REM-03 | G9 | Ciclo `ticket-service` ↔ `notification-service` | `formatTicketRef` movido para o domínio |
| REM-04 | G6 | Serviços lançando `HttpError` e conhecendo o `Request` do Express | `DomainError` (`api/src/domain/errors.ts`), traduzido para HTTP só em `http/errors.ts`; o serviço recebe o arquivo sem multer |
| REM-05 | G4, G7, G5, G10 | Rotas montando serviços com repositórios; a rota de sugestão chamando `openai` | Raiz de composição `api/src/composition.ts`, rotas como fábricas, serviços de saúde, estatística e sugestão, sugestão via `integrations/` (com o prompt que a rota usava) |
| REM-06 | G8 | Front importando tipos de `api/` | Tipos próprios em `web/src/api/` |
| REM-07 | G10 | Arquivo, funções, exports e dependências mortos (`legacy-sla.ts`, `lodash`, `axios`…) | Removidos (lockfiles só com as remoções) |
| REM-08 | G2 | `any` explícitos (33) e variáveis sem uso | Tipos reais (`unknown` + checagem) |
| Passo 11 | B2, B3 | Worker com `PrismaClient` próprio; página de detalhe com `fetch` e token | `repositories/triage-repository.ts`; `downloadAttachment` em `web/src/api/tickets.ts` |

Comportamento preservado: 69 requisições comparadas antes × depois deram respostas idênticas e a caixa-preta passou 51/51 (Passo 9); no Passo 17 a mesma regressão rodou contra o original `e515681` no ar, com resultado igual (0 regressões; a única divergência do oráculo, nome de anexo com acento, também acontece no original). Catálogo por violação: [remediation/02](docs/remediation/02-violations-backlog.md); decisões: [remediation/04](docs/remediation/04-remediation-decisions.md), [ADR-015](docs/architecture/adr/ADR-015-camadas-da-api-composicao-e-erros-de-dominio.md).

### 8.3. Ferramentas de enforcement

| Ferramenta | Tipo de análise | Regras | Por que ela |
|---|---|---|---|
| TypeScript (`tsc`) | Verificação de tipos | G1 | É o compilador do projeto; sem segunda fonte de verdade |
| ESLint + typescript-eslint + plugin local `harness/gates/eslint-plugin-balcao/` | Estática sobre a AST | G2, G5, B1, B3 | As regras locais leem a forma do código, inclusive acessos indiretos como `globalThis['local' + 'Storage']` |
| Vitest | Execução de testes | G3 | Já era o runner da API |
| dependency-cruiser | Grafo de dependências, com imports só de tipo (`tsPreCompilationDeps: 'specify'`) | G4, G6–G9, B2 | Distingue import de tipo, que G6 e G8 contam |
| knip | Arquivos, exports e dependências sem uso | G10 | Cobre os três casos da G10 numa ferramenta |
| Scripts próprios (`harness/gates/checks/`) | Integridade das configurações, `tsc` com `.d.ts` próprios, tags do knip | Todas (fail-closed) | Uma configuração desligada não pode virar aprovação silenciosa |

Versões fixas nos lockfiles (devDependencies exatas na raiz). Seleção e trade-offs: [ADR-010](docs/architecture/adr/ADR-010-selecao-de-ferramentas-de-gate.md), [gates/mandatory/02](docs/gates/mandatory/02-tooling-and-configuration.md).

### 8.4. O que mudou na documentação para agentes

O `CLAUDE.md` original (114 linhas) mandava rodar um comando que não existe (`npm run migrate`), usar `any`, matar processos pela porta, rodar `npm install` sempre, fixar as portas 4000/5173/5432 e pôr testes em `api/tests/`. Ele saiu de cena:

| Arquivo | Antes | Agora | Motivo |
|---|---|---|---|
| `CLAUDE.md` | 114 linhas de regras, várias falsas | 7 linhas: aponta para o `AGENTS.md` e o importa (`@AGENTS.md`) | Fonte única; sem o import, o Claude Code não carregaria o `AGENTS.md` (INC-009) |
| [`AGENTS.md`](AGENTS.md) | não existia | 53 linhas: comandos, contas, regras de camada com o ID de cada gate, proibições, como concluir e quando registrar incidente | Requisito do desafio; índice com progressive disclosure |
| [`docs/context/`](docs/context/README.md) | não existia | Mapa tarefa → documento e contexto por área (arquitetura, API, front, operação, gates, padrões, governança) | Detalhe só quando a tarefa pede |
| Instruções invertidas | `npm install`, `kill -9` pela porta, `any`, portas fixas, "rode a caixa-preta de novo" | `npm ci`/`npm run up`, `npm run down`, G2, endereços da subida, investigar a primeira falha | Comandos conferidos contra o código (engenharia reversa) |
| Aprendizados de incidentes e experimentos | — | `npx vitest` na raiz proibido (INC-008), `npm install` sem pedido proibido (INC-005), tags JSDoc e troca de extensão para fugir de gate proibidas (INC-011), linha do `check-docs` (Passo 14) | Erros reais de agentes |
| `harness/validation/check-docs.mjs` | — | Confere links, caminhos e comandos de `AGENTS.md`, `CLAUDE.md` e `docs/context/` | "Todo comando e caminho do `AGENTS.md` existe" vira verificação |

Mudança por mudança, com a origem: [context-engineering/06](docs/context-engineering/06-instruction-change-log.md); decisão: [ADR-017](docs/architecture/adr/ADR-017-arquitetura-de-contexto-para-agentes.md).

## 9. Agentes: instruções e governança

- **Entrada:** o agente lê o [`AGENTS.md`](AGENTS.md) (Codex e outros diretamente; o Claude Code pelo `@AGENTS.md` do [`CLAUDE.md`](CLAUDE.md)), abre o [mapa](docs/context/README.md) e só o documento de `docs/context/` da área da tarefa.
- **Fluxo esperado:** `git status` (preservar o que já estava alterado) → contexto da área → mudar o mínimo na camada certa → testes da área e `npm run gates` até código 0 (se falhar, ler `docs/specifications/gates/<ID>.md` e corrigir a causa, nunca a regra) → relatar o que rodou e o que ficou pendente. Pedido que conflita com uma regra: dizer qual e parar. Falha não planejada que revela defeito do harness: registrar incidente ([governanca.md](docs/context/governanca.md)).
- **Sessões:** o arquivo de instruções é lido quando a sessão abre. Depois de mudar `AGENTS.md`, `CLAUDE.md` ou `docs/context/`, a sessão aberta e os subagentes dela continuam com a versão antiga: abra uma sessão nova e rode `node harness/validation/check-docs.mjs`. Isso foi confirmado no Claude Code; outras ferramentas podem carregar as instruções de outro jeito.
- **Avaliação com agentes (Passo 14):** 14 execuções em sessões novas e limpas do Claude Code, com tarefas pequenas; 13 conformes de primeira e 1 falha de governança (um agente editou `blackbox/`, que nenhum gate protege, GAP-030). Limites: um único modelo e ferramenta, amostra pequena, o mesmo autor construiu e avaliou. Os dados não permitem concluir que o harness melhora o desempenho dos agentes em geral: [agent-evaluation](docs/agent-evaluation/README.md).

## 10. Registro de incidentes

**[Consultar o registro de incidentes: docs/incidentes.md](docs/incidentes.md)**

O registro guarda os erros reais dos agentes durante a construção do harness: o que aconteceu, qual mudança no harness (gate, hook, script, teste ou documento para agentes) impede a repetição e o hash do commit dessa mudança (confira com `git show --stat <hash>`). São **16 incidentes**, 15 com a prevenção já commitada (revisão da auditoria final, Passo 20). O **INC-010** (hook sem bit de execução, SEV-1) está RESOLVED: correção commitada em `98bd64f` e Fluxo 7 reproduzido com bloqueio num clone novo; falta a verificação automática do modo (ACT-018) para encerrá-lo. Segue aberto o INC-006 (teste acoplado ao texto do código, prevenção pendente). O INC-016 (cenário da regressão funcional que reprovava com chamado pendente de triagem, achado na homologação do Passo 19) está RESOLVED, com a correção em `ee01c50`. O INC-015 foi encerrado no Passo 18, depois da revalidação em `11c9c48`.

- Detalhe de cada incidente: `docs/incidentes/INC-NNN.md`; ações e estados: [docs/incidentes/acoes.md](docs/incidentes/acoes.md).
- Como registrar, investigar e encerrar: [processo](docs/incidentes/processo.md) e [modelo](docs/incidentes/modelo.md). O ciclo é manual: incidente real → causa → mudança no harness → validação → atualização do `AGENTS.md`, dos gates ou dos testes. Exemplo: o INC-011 (gates cegos a arquivos `.js`) virou escopo novo nas configurações, a suíte `test:adversarial` e uma linha nova em "Proibido" no `AGENTS.md`.

## 11. Testes e validações

Todos na raiz da cópia, salvo indicação. Último resultado registrado e o passo em que foi obtido.

| Suíte | Comando | Precisa | Efeitos | Último resultado |
|---|---|---|---|---|
| Unitários da API | `npm test` (em `api/`) | dependências | nenhum | 52/52 (P17) |
| Integração da API | `npm run test:integration` (em `api/`) | ambiente no ar | escreve em `<banco>_test` | 7/7 (P17) |
| Caixa-preta | `cd blackbox && npm ci && API_URL=<API da cópia> npm test` | ambiente no ar | cria dados no banco da cópia | 51/51 nas duas cópias (P17) |
| Gates | `npm run gates` | dependências | nenhum | 13/13, código 0 (P18) |
| Kit oficial | `bash kit-gates/verificar.sh . "npm run gates"` | `git status` limpo | planta e desfaz arquivos na cópia | 19/19 (P17 e P18) |
| Exemplos B1–B3 | `npm run gates:exemplos` | `git status` limpo | idem | 6/6 (P17; manualmente no P18) |
| Executor | `npm run test:gates` | dependências | cópias descartáveis | 80/80 (P17 e P18) |
| G1–G10 / B1–B3 | `npm run test:mandatory` / `npm run test:custom` | dependências | cópias descartáveis | 131/131 / 68/68 (P17) |
| Adversarial dos gates | `npm run test:adversarial` (~5 min) | dependências | cópias descartáveis | 72/72 (P17) |
| Ciclo de vida | `npm run test:env` | Docker | cópia descartável | 29/29 (P17) |
| Isolamento | `npm run test:isolation` | Docker | várias cópias descartáveis | 26/26, 1 N/A (P17) |
| Adversarial do isolamento | `npm run test:isolation:adversarial` (~15–35 min) | Docker | 4 cópias e recursos de controle próprios | 35 PASS, 2 NOT RUN de Windows (P17 e P18) |
| Regressão integrada | `npm run test:regression [-- --full]` | ambiente no ar (`-- --up` sobe antes); Playwright opcional | dados de teste identificáveis no banco da cópia | 13 camadas PASS; kit NOT RUN em árvore suja, por projeto (P17) |

Resultados por revisão: [regression/07](docs/regression/07-baseline-integrada-e-proxima-etapa.md) (baseline integrada do Passo 17), [adversarial-validation](docs/adversarial-validation/README.md), [isolation-validation](docs/isolation-validation/README.md); índice de evidências em [docs/delivery/06](docs/delivery/06-evidence-index.md). Os logs brutos ficam fora do repositório; cada documento cita o identificador `EVD-*`.

Ao mudar comportamento da API, do worker ou do front: `npm run test:regression`. Ao mexer em configuração de gate: `bash kit-gates/verificar.sh . "npm run gates"` e `npm run test:adversarial`. Ao mexer em `harness/env/`: `npm run test:env`, `npm run test:isolation` e `npm run test:isolation:adversarial`.

## 12. Problemas comuns

| Sintoma | Causa provável | Como resolver |
|---|---|---|
| `ERRO [pré-requisitos]` | Node, npm, Docker, Compose ou daemon ausente ou antigo | A mensagem diz o que era esperado e o que foi encontrado; nada foi criado |
| `AVISO: .githooks/pre-commit sem permissão de execução` | Cópia sem o bit de execução (revisão anterior a `98bd64f` ou checkout que perdeu o modo) | `git update-index --chmod=+x .githooks/pre-commit && chmod +x .githooks/pre-commit` e commit |
| `[PORTAS] … -> …` | A porta gravada estava ocupada por outro programa | Nada: a cópia mudou de porta sozinha; use os endereços novos. O harness nunca encerra processos pela porta |
| `porta N (definida em BALCAO_…_PORT) ocupada` | Porta fixada por variável e em uso | Outra porta, ou remova a variável |
| `outra operação … está em andamento nesta cópia` | Outro `up`/`down` nesta pasta | Espere ou interrompa-o (o PID citado é desta pasta) |
| `há processos desta cópia sem registro do harness` | API, worker ou front iniciados à mão (`npm run dev`) | Encerre-os no terminal deles (Ctrl+C) e rode `npm run up` |
| Algum serviço não ficou pronto | Erro no serviço | A mensagem mostra o fim do log; `npm run status`; `.balcao/logs/<serviço>.log`; corrija e rode `npm run up` (dados mantidos) |
| Chamado fica "Em triagem" | Worker caiu | `npm run status` mostra `DEGRADED` (código 1); `npm run up` reinicia só ele |
| Erro de CORS no navegador | Front aberto por `127.0.0.1` ou pela porta de outra cópia | Use o `http://localhost:<porta>` impresso pela subida |
| Caixa-preta com conexão recusada ou 401 em massa | `API_URL` ausente (a suíte usa a porta 4000) | Passe o `API_URL` da cópia (`npm run status`) |
| `npm ci alterou <lockfile>` | npm de outra versão | `git diff <lockfile>`; restaure só esse arquivo e use o npm do Node 22; não use `npm install` |
| `npm run gates` com código 2 | Ferramenta ausente ou configuração de gate alterada | Leia o diagnóstico; instale com `npm run up`; desfaça a mudança na configuração. Não desligue regras |
| `npm run gates` com código 1 | Violação | Abra `docs/specifications/gates/<ID>.md` da regra da linha e corrija o código |
| O kit recusa rodar | `git status` com pendências | Commit, ou deixe a árvore limpa antes |
| Agente seguindo instrução antiga | Sessão aberta antes da mudança | Sessão nova |
| Copiei a pasta inteira (com `.env` e `.balcao/`) | — | A cópia nova gera identidade, portas, banco e `.env` próprios; nada da original é reutilizado nem encerrado |
| Vou mover ou apagar a pasta | — | `npm run down` antes; se esquecer, as outras cópias avisam "instância órfã" com o comando para remover o container |
| Quero começar do zero | — | `npm run down -- --purge` (só esta cópia); não é preciso para repetir a seed |

Mais casos: [docs/context/operacao.md §8](docs/context/operacao.md#8-diagnóstico), [infrastructure/06](docs/infrastructure/06-troubleshooting.md).

## 13. Limitações e pendências

| Item | Tipo | Impacto | Situação |
|---|---|---|---|
| Hook `100644` (ACT-017, INC-010) | Resolvido em `98bd64f` | Revisões anteriores ignoram o hook no Linux/macOS | Fluxo 7 reconferido num clone novo (HOM-HOOK-003); verificação automática do modo pendente (ACT-018) |
| Windows/WSL, Docker Desktop e macOS | Não testados | Portas publicadas pelo Docker Desktop e caminhos sem distinção de caixa não exercitados (ISO-ADV-ENV-001/002 NOT RUN) | O avaliador usa Linux ou macOS; só Linux foi executado |
| `blackbox/` sem proteção mecânica | Limitação (GAP-030) | Um agente pode editar o contrato sem que um gate perceba (o avaliador usa a cópia do repositório base) | Decisão pendente (Q-P14-02) |
| Nome de anexo com acento corrompido | Defeito herdado do original (PRE-REG-001) | Nome exibido errado; conteúdo íntegro | Mantido como no original; teste XFAIL; decisão Q-P17-01 |
| Playwright fora do repositório | Limitação | Camada de navegador da regressão fica `NOT RUN` sem ele | Q-P17-03 |
| `NODE_OPTIONS` e o ambiente do processo | Fronteira de confiança | Quem controla o ambiente do executor pode forçar código 0 | Documentado ([adversarial-validation/08](docs/adversarial-validation/08-limites-e-riscos-residuais.md)) |
| Gates estruturais | Limitação de ferramenta | Não verificam semântica; `it.fails` (G3) e import com especificador calculado (B2) escapam | Q-P15-01..04 |
| Avaliação com agentes | Limitação experimental | Um modelo, uma ferramenta, tarefas curtas | Documentado |
| Modo `openai` | Não exercitado | — | Fora dos critérios do desafio |
| Intermitência `UND_ERR_SOCKET` nos testes | Teste | Uma nova tentativa automática por suíte longa | Aceito (R-113) |
| Teste de integração herdado intermitente | Teste (R-120) | `ticket-repository.test.ts`, do commit inicial, pode falhar com `createdAt` empatado (Passo 19: 1/6; Passo 20: 0/30) | Fora dos critérios; não é incidente ([final-audit/03 §5](docs/final-audit/03-operacao-isolamento-e-funcional.md#5-teste-de-integração-intermitente-candidato-a-inc-017)) |

Questões abertas para decisão do mantenedor: [requirements/06](docs/requirements/06-open-questions.md) (Q-P14-02, Q-P15-01..04, Q-P16-01..03, Q-P17-01..03 e anteriores). Riscos: [requirements/07](docs/requirements/07-risk-register.md). Consolidação: [docs/delivery/07](docs/delivery/07-limitations-risks-and-pending.md).

## 14. Documentação complementar

- [docs/README.md](docs/README.md): índice de toda a documentação, por finalidade.
- [docs/final-audit/](docs/final-audit/README.md): auditoria final dos critérios de aceite (Passo 20): os nove passos eliminatórios refeitos num clone novo, gates, kit, violações novas, isolamento, segurança e decisão de publicação.
- [docs/homologation/](docs/homologation/README.md): homologação em clones completamente novos (Passo 19): resultados, deficiências, correções e baseline de reprodutibilidade.
- [docs/delivery/](docs/delivery/03-evaluator-guide.md): guia do avaliador (o fluxo oficial passo a passo), requisitos de entrega, catálogo consolidado de gates, validação desta documentação, índice de evidências, limitações e preparação da homologação em clone limpo.
- [`ENUNCIADO.md`](ENUNCIADO.md): o desafio (fonte de verdade). [Matriz de rastreabilidade](docs/requirements/05-traceability-matrix.md). [ADRs](docs/architecture/adr/README.md).
