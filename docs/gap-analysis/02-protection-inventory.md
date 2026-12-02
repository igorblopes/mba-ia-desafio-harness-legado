# 02 — Inventário dos Mecanismos de Proteção (6.4)

> Só mecanismos **existentes** em `b4a85c6`. "Efetividade comprovada" cita a execução que a demonstrou. Classes: **PRE** preventivo, **DET** detectivo, **COR** corretivo, **DOC** documental, **OPE** operacional, **COM** comportamental (testes de comportamento). **A** = automatizado; **H** = depende de interpretação humana/do agente.

## 1. Gates e integridade do harness

| ID | Mecanismo | Propriedade protegida | Escopo | Tipo | Efetividade comprovada | Limitação |
|---|---|---|---|---|---|---|
| M-01 | G1 — `tsc --noEmit` (api, web) | Tipos corretos | arquivos dos tsconfigs | DET · A | kit G01-a/b; 131 cenários P8; EVD-P10-001 | L-G1-01 (configs Vite/Vitest fora do tsconfig) |
| M-02 | G2 — ESLint + typescript-eslint (`recommended`, `no-unused-vars`, `no-explicit-any`, `ban-ts-comment`) | Lint sem erro/warning | `api/**`, `web/**` TS | DET · A | kit G02-a/b/c | L-G2-01 (sem regras com tipo) |
| M-03 | G3 — Vitest da API (`--allowOnly=false`, `--passWithNoTests=false`) | Unitários rodam e passam | `api/src/**/*.test.ts` | DET · A | kit G03 | L-G3-01 (`skip`/`todo` não reprovam) |
| M-04 | G4 — depcruise `g4-http-sem-dados` | `http/` sem Prisma nem repositórios | `api/src/http/**` | DET · A | kit G04-a/b | L-DC-01 |
| M-05 | G5 — regra `balcao/g5-env-access` (plugin local) | Leitura de ambiente só em `config/` | `api/src`, `web/src` | DET · A | kit G05-a/b | L-G5-01 (acesso dinâmico) |
| M-06 | G6 — depcruise `g6-servicos-sem-http` | Serviços sem HTTP (inclui só tipo) | `api/src/services/**` | DET · A | kit G06-a/b | L-G6-01 (tipos globais `Express.*`), L-G6-02 |
| M-07 | G7 — depcruise `g7-openai-isolado` | SDK `openai` só em `integrations/` | `api/`, `web/` | DET · A | kit G07 | — |
| M-08 | G8 — depcruise `g8-front-sem-api` | Front não importa `api/` | `web/**` | DET · A | kit G08 | L-G8-01 (import não resolvido só cai na G1) |
| M-09 | G9 — depcruise `g9-sem-ciclos` | Sem ciclos | `api/src`, `web/src` | DET · A | kit G09-a/b | — |
| M-10 | G10 — knip por app | Sem arquivo/export/dependência sem uso | `api/`, `web/` | DET · A | kit G10-a/b/c | L-G10-02 (uso por reflexão) |
| M-11 | Unidades `config-eslint`, `config-depcruise`, `config-knip` + canários | Configuração não desliga regra (severidade, `ignores`, opções que apagam arestas) | configs dos gates | DET · A | 30 cenários ERR (P8) | Enfraquecimento que o canário não exercita (mandatory/09 §3) |
| M-12 | `noInlineConfig` + `reportUnusedDisableDirectives` | Supressão inline sem efeito e reportada | ESLint | PRE · A | G2-GEN-006/007 | — |
| M-13 | Executor `npm run gates` (`harness/gates`) | Execução integral, `OFFICIAL_RULES` fixo, escopo vazio = ERROR, ferramenta só da cópia, códigos 0/1/2 | todas as unidades | DET · A | `test:gates` 77/77 (EVD-P10-003) | Resumo por regra confunde com unidade compartilhada (OC-P9-03) |
| M-14 | Suíte `test:mandatory` | Efetividade e generalização de G1–G10 | cópia descartável | DET · A (sob demanda) | 131/131 (EVD-P10-004) | Escrita por quem implementou (L-VAL-04) |
| M-15 | `kit-gates/` oficial | Critério do avaliador | 19 violações | DET · A (sob demanda) | 19/19 (EVD-P10-002) | Só arquivos novos; só G1–G10 |

## 2. Testes de comportamento

| ID | Mecanismo | Propriedade | Escopo | Tipo | Efetividade | Limitação |
|---|---|---|---|---|---|---|
| M-16 | Unitários da API (52) | Regras de negócio dos serviços, tradução de erros, cliente de IA fake | `api/src/**/*.test.ts` | COM · A | 52/52 (EVD-P10-005) | Sem banco; serviços sem teste: `notification-service` |
| M-17 | Caixa-preta (`blackbox/`, 51) | Contrato HTTP (rotas, corpos, status, erros) | API no ar | COM · A | 51/51 (P9, A e B) | Precisa do ambiente no ar; não roda no `gates` |
| M-18 | Integração (`api/test/integration`, 7) | Repositórios com banco | `balcao_test` | COM · A | 7/7 (P9) | Fora dos critérios do brief |
| M-19 | `test:env` (29 cenários OP) | Subida/derrubada/idempotência da seed/lockfiles | cópia descartável | OPE · A | 29/29 (P9) | Linux apenas (Q-27) |
| M-20 | `test:isolation` (26 cenários ISO) | Portas, banco, anexos, worker e JWT por cópia | 2 cópias | OPE · A | 25 + 1 N/A (P9) | Só os fluxos existentes (ex.: ISO-011 olha as requisições do front de hoje) |

## 3. Mecanismos operacionais e de runtime

| ID | Mecanismo | Propriedade | Tipo | Efetividade | Limitação |
|---|---|---|---|---|---|
| M-21 | `npm ci` com carimbo e checagem de diff do lock (`harness/env/lib/install.mjs:70-80`) | Lockfiles intocados; manifesto e lock em sincronia (o `npm ci` recusa divergência) | PRE · A | OP (P5), EVD-P9-000 | Reescrita de metadados por `npm install` manual não é vista pelo `gates` |
| M-22 | Identidade, portas, trava e projeto Compose por cópia (`harness/env/lib/instance.mjs`, `ports.mjs`, `lock.mjs`) | Independência entre cópias | PRE · A | ISO-001..024 | — |
| M-23 | `.env` gerado por cópia (`DATABASE_URL`, `CORS_ORIGIN`, `UPLOAD_DIR`, `JWT_SECRET`, `VITE_API_URL`) | Endereços por cópia | PRE · A | ISO-011, ISO-0xx | Só vale para quem lê a config; literal fixo no código ignora o `.env` |
| M-24 | Readiness (health + log do worker) e SIGTERM gracioso | Ciclo de vida | OPE · A | OP-*, VIO-044 corrigida | — |
| M-25 | Validação de ambiente com zod (`api/src/config/env.ts`) | `DATABASE_URL` obrigatório, `CORS_ORIGIN` URL | PRE · A (runtime) | Falha na carga | `runtime.ts` não valida (padrões) |
| M-26 | Restrições do banco (`User.email @unique`, FKs, enums `Role`, `TicketStatus`, `TriageStatus`...) | Integridade referencial e valores válidos | PRE · A (runtime) | Schema Prisma + migration init | Sem índices (VIO-049); sem transações (VIO-048) |
| M-27 | Validação de entrada com zod nos serviços (`registerSchema`, `loginSchema`, criação de chamado) | Corpo válido → 422 | PRE · A (runtime) | Caixa-preta | — |
| M-28 | `requireAuth` / `requireRole` / `currentUser` (`http/middlewares/auth.ts`) | Autenticação e papel | PRE · A (runtime) | Caixa-preta | Rota nova sem `requireAuth` não é detectada estaticamente |
| M-29 | Transições de status no `TicketService` (`DomainError('invalid_transition')`) | Regras de negócio de status | PRE · A (runtime) | Unitários + caixa-preta | — |

## 4. Mecanismos documentais

| ID | Mecanismo | Propriedade | Tipo | Limitação |
|---|---|---|---|---|
| M-30 | `docs/specifications/gates/G1..G10.md` | Semântica dos gates | DOC · H | — |
| M-31 | ADR-001..015, `docs/architecture/*` | Decisões e fronteiras (BND-01..13) | DOC · H | Fronteiras sem gate (BND fora de G4/G6–G9) dependem de leitura |
| M-32 | README do harness (P5–P8) | Como subir/derrubar/rodar gates | DOC · H | Reescrita final no Passo 18 |
| M-33 | `CLAUDE.md` **legado** | — | DOC · H | **Mente** (VIO-040): estrutura `controllers/`, `api/tests/`, `npm run migrate`, "use `any`", "nunca mude as portas 4000/5173/5432". Ainda é o que o agente lê ao abrir a sessão. Passo 12 |
| M-34 | `AGENTS.md` | — | — | **Não existe** ainda (Passo 12) |
| M-35 | Hook de pre-commit | — | — | **Não existe** ainda (R-41; requisito obrigatório do brief, Passo 11/hook) |

## 5. Totais

35 mecanismos inventariados: 15 de gates/harness (M-01..M-15), 5 suítes de teste (M-16..M-20), 9 operacionais/runtime (M-21..M-29), 6 documentais (M-30..M-35, dos quais 2 inexistentes e 1 nocivo). Automatizados: 29 (M-01..M-29). Dependem de interpretação: M-30..M-33.
