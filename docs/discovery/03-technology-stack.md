# 03 — Stack Tecnológica (Technology Stack)

> Commit `349a859`. Versão **declarada** = `package.json`; **resolvida** = `package-lock.json` (`packages["node_modules/<nome>"].version`). Versão **instalada**: NÃO VERIFICADA (não há `node_modules`; nada foi instalado). Lockfiles detalhados em [07 §5](07-operational-assessment.md#5-dependências-e-lockfiles).

## 1. Runtimes, linguagens e infraestrutura

| Tecnologia | Declarada | Resolvida / imagem | Responsabilidade | Usada por | Configuração | Restrições observadas | Evidência |
|---|---|---|---|---|---|---|---|
| Node.js | `engines.node: ">=22"` (api, web, blackbox) | — (não há `.nvmrc`/`volta`) | Runtime de tudo | api, web, blackbox, kit | `engines` (só aviso no npm; não bloqueia sem `engine-strict`) | `vitest@5.0.3` exige `^22.12.0 \|\| ^24 \|\| >=26`; `vite@8.3.2` exige `^20.19 \|\| >=22.12`; `openai@7.27.0` exige `>=22` | `api/package.json:5-7`, lockfiles |
| TypeScript | `^5.9.3` (api, web) | 5.9.3 | Tipagem e verificação | api, web | `api/tsconfig.json` (CommonJS, `strict`, `include: src, prisma, test`); `web/tsconfig.json` (ESNext, bundler, `strict`, `noEmit`, `include: src`) | Nenhum script `typecheck`; blackbox sem tsconfig | `api/tsconfig.json:1-13`, `web/tsconfig.json:1-15` |
| tsx | `^4.23.15` | 4.23.15 (esbuild 0.28.2) | Executar TS sem build (API, worker, seed) | api | scripts com `--env-file=.env` | Sem `.env` o Node aborta (INFERIDO) | `api/package.json:9-12` |
| PostgreSQL | imagem `postgres:16` | tag móvel `16` (sem digest) | Banco | api, worker, seed, testes de integração | `docker-compose.yml` | Porta 5432 fixa no host; usuário/senha/banco `balcao` | `docker-compose.yml:3-11` |
| Docker Compose | — | — | Subir o Postgres | operação | `docker-compose.yml` | Sem `name:`; nome do projeto = nome da pasta (INFERIDO, comportamento padrão do Compose) | `docker-compose.yml:1-14` |
| npm | — (sem `packageManager`) | lockfileVersion 3 | Dependências | api, web, blackbox, kit (`npm pkg set`) | sem `.npmrc` | Versões diferentes do npm reescrevem metadados do lock (`ENUNCIADO.md:273`) | lockfiles |
| Git | — | — | Versionamento; kit usa `git status`/`checkout` | kit, avaliador | sem `.gitattributes`, sem hooks | Working tree em CRLF | [01 §1.1](01-repository-assessment.md#11-fim-de-linha) |
| Bash | — | — | Executar o kit | kit | shebang `#!/usr/bin/env bash` | `kit-gates/verificar.sh` está em CRLF no working tree | `kit-gates/verificar.sh:1` |

## 2. Dependências da API (`api/package.json`)

| Pacote | Tipo | Declarada | Resolvida | Responsabilidade | Usado em | Observação | Evidência de uso |
|---|---|---|---|---|---|---|---|
| express | prod | ^4.22.3 | 4.22.3 | Servidor HTTP | `http/*`, **`services/attachment-service.ts` (tipo)** | G6 | `http/app.ts:1`, `attachment-service.ts:4` |
| @prisma/client | prod | ^6.19.3 | 6.19.3 | ORM (cliente gerado) | `repositories/*`, `jobs/triage-worker.ts`, `prisma/seed.ts` | `hasInstallScript` (gera o cliente; baixa engines — INFERIDO) | `repositories/prisma.ts:1` |
| prisma | dev | ^6.19.3 | 6.19.3 (engines 6.19.3) | CLI de migrations/generate | só via `npx prisma` no README | Nenhum script npm o chama | `README.md:33` |
| zod | prod | ^4.6.5 | 4.6.5 | Validação de entrada e de env | `config/env.ts`, `auth-service.ts`, `ticket-service.ts` | Validação mora em serviços **e** em rotas (`routes/auth.ts:13-16`) | `config/env.ts:1` |
| bcryptjs | prod | ^3.0.3 | 3.0.3 | Hash de senha | `auth-service.ts`, `seed.ts` | — | `auth-service.ts:1` |
| jsonwebtoken | prod | ^9.0.3 | 9.0.3 | JWT (8 h) | `http/middlewares/auth.ts` | Segredo com fallback `dev-secret` | `middlewares/auth.ts:2-7` |
| cors | prod | ^2.8.6 | 2.8.6 | CORS | `http/app.ts` | Origem fixa `http://localhost:5173` | `http/app.ts:12` |
| multer | prod | ^2.4.0 | 2.4.0 | Upload multipart (memória) | `routes/tickets.ts` | Sem limite de tamanho no multer; limite aplicado no serviço | `routes/tickets.ts:16,101` |
| openai | prod | ^7.27.0 | 7.27.0 | SDK da OpenAI | `integrations/ai-client.ts`, **`routes/tickets.ts`** | G7 | `routes/tickets.ts:3` |
| lodash | prod | ^4.18.1 | 4.18.1 | — | **nenhum arquivo** | Dependência sem uso (G10) | `git grep lodash -- api/src api/prisma api/test` vazio |
| vitest | dev | ^5.0.3 | 5.0.3 | Testes unitários e de integração | `*.test.ts` | — | `api/vitest.config.mts:1` |
| typescript | dev | ^5.9.3 | 5.9.3 | Tipos | — | Sem script | — |
| tsx | dev | ^4.23.15 | 4.23.15 | Execução | scripts | — | `api/package.json:9-12` |
| @types/express, @types/cors, @types/jsonwebtoken, @types/multer, @types/node | dev | ^4.17.25, ^2.8.19, ^9.0.10, ^2.3.0, ^22.20.5 | iguais | Tipos | implícito | `@types/multer` aumenta `Express.Request` com `file` (usado em `attachment-service.ts:25`) — INFERIDO | — |

## 3. Dependências do front (`web/package.json`)

| Pacote | Tipo | Declarada | Resolvida | Responsabilidade | Observação | Evidência |
|---|---|---|---|---|---|---|
| react / react-dom | prod | ^19.3.0 | 19.3.0 | UI | — | `web/src/main.tsx:1-2` |
| react-router-dom | prod | ^7.18.4 | 7.18.4 | Rotas | — | `web/src/main.tsx:3` |
| axios | prod | ^1.20.0 | 1.20.0 | — | **Sem uso** (o front usa `fetch`); o `CLAUDE.md:77` manda usar axios — CONTRADITÓRIO | `git grep axios -- web/src` vazio |
| vite | dev | ^8.3.2 | 8.3.2 (rolldown 1.2.12, lightningcss 1.33.0) | Dev server e build | Porta 5173 com `strictPort` | `web/vite.config.ts:6-9` |
| @vitejs/plugin-react | dev | ^6.1.1 | 6.1.1 | JSX/Fast Refresh | — | `web/vite.config.ts:2` |
| typescript | dev | ^5.9.3 | 5.9.3 | Tipos | Sem script de typecheck | — |
| @types/react, @types/react-dom | dev | ^19.3.0 | 19.3.0 | Tipos | — | — |

## 4. Caixa-preta (`blackbox/package.json`)

| Pacote | Tipo | Declarada | Resolvida | Observação |
|---|---|---|---|---|
| vitest | dev | ^5.0.3 | 5.0.3 | Única dependência; `fetch`, `FormData`, `Blob` nativos do Node 22 |

## 5. Tecnologias por responsabilidade

| Responsabilidade | Tecnologia presente | Observação |
|---|---|---|
| Autenticação | JWT HS256 (jsonwebtoken) + bcryptjs; token em `localStorage` no front | `web/src/api/auth.ts:20-21` |
| Validação | zod (API); validação HTML no front (`required`, `maxLength`) | `NewTicketPage.tsx:32` |
| Mensageria / filas | **Nenhuma.** A "fila" é a tabela `Ticket` filtrada por `triageStatus = 'pending'` (polling) | `triage-worker.ts:11-15` |
| Testes | Vitest 5 (api unit, api integration, blackbox) | — |
| Análise estática | Apenas `tsc` implícito (sem script); **sem ESLint, Prettier, knip, dependency-cruiser, madge** | ver [09](09-quality-and-kit-gates-assessment.md) |
| Automação | Scripts npm por pacote; `kit-gates/verificar.sh`; sem Makefile, sem script raiz, sem CI | — |
| Hooks | Nenhum | `.git/hooks/*.sample` |

## 6. Totais

| Indicador | Valor |
|---|---|
| Tecnologias catalogadas (runtimes, linguagens, frameworks, bibliotecas e ferramentas listadas nas seções 1–4, sem contar `@types/*` individualmente) | **24**: Node.js, TypeScript, tsx, PostgreSQL, Docker Compose, npm, Git, Bash, Express, Prisma (client + CLI), zod, bcryptjs, jsonwebtoken, cors, multer, openai, lodash, Vitest, React, React DOM, React Router, axios, Vite, @vitejs/plugin-react |
| Dependências diretas declaradas | api 18, web 9, blackbox 1 |
| Pacotes no lockfile | api 234, web 80, blackbox 61 |
| Dependências declaradas sem uso | 2 (`lodash`, `axios`) — CONFIRMADO por busca textual |

Nenhuma atualização de dependência é proposta nesta etapa.
