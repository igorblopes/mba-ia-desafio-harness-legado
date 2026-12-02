# 15 — Estrutura Futura do Repositório

> **Plano do Passo 3 (histórico).** A estrutura **implementada** está em [docs/context/arquitetura.md §2](../context/arquitetura.md#2-mapa-do-repositório). Itens planejados que não existem: `api/src/composition/` (é `composition.ts`), `.gitattributes` (Q-27), `web/src/api/types.ts`, `docs/harness/` (virou `docs/context/`), `api/tsconfig.tools.json`.

> Ponto de partida: estrutura atual ([discovery/01](../discovery/01-repository-assessment.md)). Pastas e entradas fixas (RA-07, CA-V11.1) **não mudam de lugar**. Legenda: **E** existente sem mudança · **M** existente modificado · **N** novo.

## 1. Árvore proposta

```text
.
├── AGENTS.md                      N  índice para agentes (≤ 60 linhas)
├── CLAUDE.md                      M  aponta para AGENTS.md
├── README.md                      M  seções do §ENT
├── ENUNCIADO.md                   E
├── package.json                   N  scripts up/down/status/gates; devDependencies das ferramentas de gate
├── package-lock.json              N  lockfile das ferramentas de gate
├── .nvmrc                         N  22 (orientação)
├── .gitignore                     M  + .balcao/
├── .gitattributes                 N  política de fim de linha (aguarda Q-27)
├── eslint.config.mjs              N  G2, G5 (+ B*)
├── .dependency-cruiser.cjs        N  G4, G6, G7, G8, G9 (+ B*)
├── docker-compose.yml             M  porta/banco parametrizados, healthcheck, bind 127.0.0.1
├── .githooks/
│   └── pre-commit                 N  G1, G2, G4–G9
├── harness/                       N
│   ├── env/                          up.mjs, down.mjs, status.mjs, lib/ (instance, ports, procs, envfile, compose, report)
│   ├── gates/                        run.mjs, registry.mjs, executor.mjs, normalize.mjs, report.mjs, adapters/, eslint-plugin-balcao/
│   ├── validation/                   run-suite.mjs, testes do harness (CFG-*, GOV-01/02, OP-*)
│   └── violacoes/                    exemplos B* e bateria adversarial no formato do kit (arquivos .modelo)
├── kit-gates/                     E  NUNCA alterado
├── api/
│   ├── package.json               M  scripts db:generate, db:migrate; remove lodash (G10)
│   ├── package-lock.json          M  só pela remoção de lodash (Passo 9)
│   ├── .env.example               M  + CORS_ORIGIN
│   ├── knip.json                  N  G10
│   ├── tsconfig.tools.json        N  G1 para prisma/, test/, configs (se Q-03 confirmar)
│   ├── prisma/seed.ts             M  idempotente
│   └── src/
│       ├── config/                M  única leitura de process.env
│       ├── composition/           N  instâncias de serviços
│       ├── domain/                M  + errors.ts
│       ├── http/                  M  sem Prisma/repositórios/openai/process.env
│       ├── services/              M  sem express/multer/http; + health, stats, auth.me
│       ├── repositories/          M  + consultas de health/stats
│       ├── integrations/          M  único uso de openai
│       ├── jobs/triage-worker.ts  M  usa repositórios e config
│       └── main.ts                M  encerramento gracioso
├── web/
│   ├── package.json               M  remove axios (G10)
│   ├── package-lock.json          M  só pela remoção de axios
│   ├── knip.json                  N
│   └── src/
│       ├── config/                N  única leitura de import.meta.env
│       └── api/types.ts           N  tipos próprios (G8)
├── blackbox/                      E  não alterado (contrato)
├── docs/
│   ├── requirements/              E/M  Passo 1 (+ atualizações)
│   ├── discovery/                 E    Passo 2
│   ├── architecture/              N    Passo 3 (01–16, adr/)
│   ├── specifications/gates/      N    Passo 3 (G1–G10) + Passo 11 (B*)
│   ├── planning/                  N    Passo 3
│   ├── harness/                   N    detalhe para agentes (Passo 12)
│   ├── evidence/                  N    resumos de validação (Passos 4–19)
│   └── incidentes.md              N    registro (Passo 13)
└── .balcao/                       N  estado local — IGNORADO pelo Git
```

## 2. Detalhamento

| Caminho | Sit. | Responsabilidade | Motivação | Requisitos | Passo | Depende de | Versionado | Consumidores |
|---|---|---|---|---|---|---|---|---|
| `package.json` (raiz) | N | Comandos públicos; ferramentas de gate | Comando único, sem depender de `api/`/`web/` | RF-01, RF-04, RF-07 | 5 (scripts), 7–8 (devDeps) | npm | Sim | humanos, agentes, kit |
| `package-lock.json` (raiz) | N | Fixar versões das ferramentas | Reprodutibilidade | RO-08 | 7 | — | Sim | `npm ci` |
| `.nvmrc` | N | Versão do Node | Orientação | RT-08 | 5 | — | Sim | nvm/fnm |
| `.gitignore` | M | Ignorar `.balcao/` | Estado local fora do Git | RO-11 | 5 | — | Sim | Git |
| `.gitattributes` | N | Fim de linha | Kit/hook em qualquer SO | RT-08 | 4 ou 5 (após Q-27) | Q-27 | Sim | Git |
| `eslint.config.mjs` | N | G2, G5 | Lint + regra AST | RT-02, RA-02 | 8.2, 8.5 | plugin local | Sim | executor |
| `.dependency-cruiser.cjs` | N | G4, G6–G9 | Fronteiras | RA-01, RA-03..RA-06 | 8.4, 8.6–8.9 | — | Sim | executor |
| `docker-compose.yml` | M | Postgres por cópia | Isolamento | RO-02 | 6 | — | Sim | `harness/env` |
| `.githooks/pre-commit` | N | Hook | Bloqueio no commit | RF-14..RF-16 | 8.11 (criado), 9 (ativado) | executor | Sim | Git |
| `harness/env/` | N | Ciclo de vida | RF-01..RF-06 | idem | 5, 6 | Docker, Git, Node | Sim | `npm run up/down/status` |
| `harness/gates/` | N | Executor e adaptadores | RF-07..RF-12 | idem | 7, 8 | ferramentas | Sim | `npm run gates`, hook, kit |
| `harness/validation/` | N | Testes do próprio harness e execução da bateria | RT-07, RG-04 | idem | 7, 8, 12, 15 | executor | Sim | mantenedor |
| `harness/violacoes/` | N | Exemplos B* e bateria adversarial (`.modelo`) | RG-10, CA-V5.4 | idem | 8, 11, 15 | — | Sim | avaliador, mantenedor |
| `api/knip.json`, `web/knip.json` | N | G10 | Entradas explícitas | RT-04 | 8.10 | — | Sim | executor |
| `api/tsconfig.tools.json` | N | G1 fora de `src` | Q-03 | RT-01 | 8.1 | Q-03 | Sim | executor |
| `api/src/composition/` | N | Composition root | G4 sem ciclo | RA-01, RA-06 | 9 | config | Sim | http, jobs |
| `web/src/config/` | N | Exceção da G5 no front | RA-02, RF-17 | idem | 6 (URL) / 9 | — | Sim | web |
| `AGENTS.md` | N | Índice | RG-01..RG-04 | idem | 12 | comandos reais | Sim | agentes |
| `docs/harness/` | N | Detalhe progressivo | RG-03 | idem | 12 | — | Sim | agentes |
| `docs/evidence/` | N | Resumos de validação | Rastreabilidade | todos os CA | 4–19 | — | Sim (resumos; sem logs brutos) | avaliador |
| `docs/incidentes.md` | N | Registro | RG-06..RG-08 | idem | 13 (estrutura), contínuo | — | Sim | avaliador |
| `.balcao/` | N | Estado local | Isolamento | RO-11 | 5 | — | **Não** | `harness/env` |

## 3. O que não muda

`kit-gates/`, `blackbox/`, `api/test/integration/` (conteúdo), `api/prisma/migrations/`, as pastas fixas de `api/src` e o `ENUNCIADO.md`. Nenhuma reorganização ampla é proposta: as novas pastas de código (`composition/`, `web/src/config/`) são as mínimas para atender G4/G5 sem ciclo.
