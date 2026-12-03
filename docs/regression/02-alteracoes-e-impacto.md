# 02 — Alterações desde a baseline original e análise de impacto

> Passo 17 · 2026-12-03 · revisão original `e515681` ("commit inicial", idêntica ao código analisado nos Passos 2–4: `git diff e515681 7868619 -- api web blackbox docker-compose.yml kit-gates` é vazio) · revisão candidata `c77b700` (HEAD da `main` do Igor, com o Passo 16 commitado).

## 1. Números do diff

```bash
git diff --shortstat e515681 c77b700        # 398 arquivos, +36 801 / −979
git log --oneline e515681..c77b700          # 15 commits (Passos 1 a 16)
```

| Área | Arquivos | Natureza |
|---|---:|---|
| `docs/` | 254 novos | Documentação (sem efeito em runtime) |
| `harness/` | 77 novos | Infraestrutura, executor, gates, testes do harness |
| `api/` | 28 modificados, 15 novos, 1 removido | **Código de negócio, configuração, persistência, testes** |
| `web/` | 9 modificados, 3 novos | **Front: configuração, cliente HTTP, páginas** |
| Raiz | `package.json`, `package-lock.json`, `.nvmrc`, `.gitignore`, `docker-compose.yml`, `eslint.config.mjs`, `.dependency-cruiser.cjs`, `.githooks/pre-commit`, `AGENTS.md`, `CLAUDE.md`, `README.md` | Infraestrutura, gates, instruções |
| `blackbox/`, `kit-gates/`, `api/prisma/migrations/`, `api/prisma/schema.prisma`, `api/test/` | **nenhuma alteração** | Contrato, avaliador, schema e integração preservados |

Commits que tocaram código de produção (`api/`, `web/`, `docker-compose.yml`): `083e407` (P5), `d4a5205` (P6), `282a4bf` (P8, só `knip.json`), `b4a85c6` (P9 — a maior parte), `9966cfd` (P11), `c9387aa` (P15, só `knip.json`).

## 2. Inventário classificado (arquivos de produção)

| Arquivo ou componente | Alteração | Commit | Motivação | Impacto potencial | Verificação necessária (cenários do P17) |
|---|---|---|---|---|---|
| `api/prisma/seed.ts` | `create` → "garante se não existe" | 083e407 | RO-06 (seed idempotente) | Contas ou chamados de exemplo diferentes; duplicação | REG-DATA-001 (contas, perfis, 3 chamados, respostas), REG-AUTH-001, reexecução da seed (REG-OPS) |
| `api/src/main.ts`, `jobs/triage-worker.ts` | SIGTERM/SIGINT graciosos | 083e407, b4a85c6 | VIO-044, RF-04 | Encerramento que derruba trabalho em andamento; processo órfão | test:env (OP-*), REG-OPS (down/up), REG-WORKER-002 |
| `jobs/triage-worker.ts` → `repositories/triage-repository.ts`, `repositories/lifecycle.ts` | Prisma saiu do worker para o repositório | b4a85c6, 9966cfd | G5, B2 | Seleção diferente da fila (ordem, lote de 10), estado final diferente, `failed` reprocessado | REG-WORKER-001 (tabela de classificação), REG-WORKER-002 (falha final, sem efeito duplicado), REG-DATA-001 (seed pendente triada) |
| `api/.env.example`, `config/env.ts`, `http/app.ts` | `CORS_ORIGIN` por cópia (padrão histórico `http://localhost:5173`) | d4a5205 | RO-01, isolamento | Front bloqueado por CORS; origem estranha liberada | REG-API-003, REG-FRONT-* (navegador), REG-ISO (duas cópias) |
| `docker-compose.yml` | Porta/banco por variável, `127.0.0.1`, healthcheck, rótulo | 083e407, d4a5205 | RO-02, isolamento | Banco inacessível; subida manual antiga quebrada | test:env, test:isolation, REG-OPS-020 (subida manual do README original) |
| `config/runtime.ts` (novo) | `process.env` concentrado (porta, JWT, anexos, intervalo, IA) | b4a85c6, 9966cfd | G5 | Padrões diferentes (porta, segredo, pasta, modo da IA) | REG-AUTH-003 (8 h, segredo), REG-FUNC-006 (pasta de anexos), REG-FUNC-007 (modo fake), REG-WORKER-001 |
| `domain/errors.ts` (novo), `http/errors.ts`, serviços | `HttpError` → `DomainError` + tradução código→status na borda | b4a85c6 | G6 | **Status HTTP ou código de erro trocado** | REG-API-002, todos os `c.status(...)` da suíte (401/403/404/409/413/415/422), caixa-preta 51 |
| `http/routes/*.ts` | Rotas finas; regra de papel da sugestão e stats para serviços; DI | b4a85c6 | G4 | Autorização perdida ou trocada; rota quebrada | REG-AUTH-005 (matriz completa), REG-AUTH-006 (recurso alheio), REG-FUNC-007/008 |
| `http/middlewares/auth.ts` | Segredo via config; tipo de `req.user` | b4a85c6 | G5, G2 | Bypass de autenticação; token adulterado aceito | REG-AUTH-003 (lixo, payload adulterado, outro segredo, expirado) |
| `services/attachment-service.ts`, `routes/attachments.ts` | Serviço sem `Request` do Express; pasta via config | b4a85c6 | G6, G5 | Limites (5 MB, MIME) e verificação de acesso fora de ordem; arquivo gravado fora da cópia | REG-FUNC-006 (5 MB exatos/+1, 415, 422, disco), REG-AUTH-006 (404 antes da validação) |
| `services/reply-suggestion-service.ts`, `integrations/ai-client.ts` | Sugestão saiu da rota; OpenAI só em `integrations/` | b4a85c6 | G4, G7, DP-10 | Texto diferente; cliente consegue pedir | REG-FUNC-007 (texto exato), REG-AUTH-005, REG-E2E-002 (botão na tela) |
| `services/stats-service.ts`, `repositories/stats-repository.ts` | `groupBy` saiu da rota | b4a85c6 | G4 | Chaves, ordem ou `untriaged` diferentes | REG-FUNC-008 (chaves e ordem, totais, deltas), REG-E2E-003 |
| `services/health-service.ts`, `repositories/health-repository.ts` | `SELECT 1` saiu da rota | b4a85c6 | G4 | Health falso | REG-API-001, readiness do `up` |
| `services/ticket-service.ts`, `repositories/ticket-repository.ts` | Tipos sem `any`, `DomainError` | b4a85c6 | G2, G6 | Transições, validação, paginação | REG-FUNC-001..005 |
| `api/src/utils/legacy-sla.ts` | Removido | b4a85c6 | G10 (arquivo sem uso) | Funcionalidade perdida, se fosse usada | `git grep legacy-sla e515681` só acha o próprio arquivo: não havia consumidor |
| `api/package.json` + lock | `lodash` removido (sem uso); scripts `db:generate`/`db:migrate` | b4a85c6, 083e407 | G10, RO | Import quebrado em runtime | Build, unitários, subida, suíte funcional |
| `web/package.json` + lock | `axios` removido (sem uso) | b4a85c6 | G10 | Import quebrado no front | `vite build`, REG-FRONT-* |
| `web/src/config/env.ts` (novo), `api/client.ts`, `api/tickets.ts`, páginas | URL da API concentrada; `fetch` e sessão só em `web/src/api/`; `errorMessage` | b4a85c6, 9966cfd | G5, B1, B3, G2 | Front chamando a API errada; download/upload quebrados; mensagens de erro diferentes | REG-FRONT-001 (erro de login), REG-E2E-001 (upload e download pela tela), verificação "nenhuma requisição para fora da cópia" |
| `web/src/utils/format.ts` | Função sem uso removida | b4a85c6 | G10 | Rótulo ausente | REG-E2E-001/003 (rótulos "Financeiro / prioridade Urgente", "Sem triagem") |
| `api/knip.json`, `web/knip.json`, `eslint.config.mjs`, `.dependency-cruiser.cjs` | Configuração das ferramentas | 282a4bf..c9387aa | Gates | Nenhum em runtime | Gates, kit, adversariais |
| `harness/env/*` | Subida, derrubada, estado, isolamento | 083e407..c77b700 | Infraestrutura | Subida falsa, derrubada de outra cópia, dados perdidos | test:env, test:isolation, test:isolation:adversarial, REG-OPS, REG-ISO |
| `harness/gates/*` | Executor e regras | 5f375e6..c9387aa | Enforcement | Aprovação artificial | test:gates, test:mandatory, test:custom, test:adversarial, kit |
| `.githooks/pre-commit` | Hook (modo `100644` no Git) | 282a4bf, b4a85c6 | Fluxo 7 | Hook não executa no Linux/macOS (INC-010) | Conferência do modo (§7 de 05) |
| `AGENTS.md`, `CLAUDE.md`, `docs/context/` | Instruções | 7e65e4c..c77b700 | Contexto | Nenhum em runtime | `check-docs.mjs` |

## 3. Impacto arquitetural das correções do Passo 9

A remediação do Passo 9 (55 violações) foi a alteração de maior risco para o comportamento: moveu responsabilidade entre camadas sem mudar o contrato. A tabela liga cada movimento ao que poderia quebrar **em runtime** sem quebrar a compilação.

| Movimento | Responsabilidade afetada | Dependentes | Fluxos | Risco de regressão em runtime | Prova executada no P17 |
|---|---|---|---|---|---|
| Status HTTP saiu dos serviços (`DomainError` + mapa na borda) | Tradução de erro | Todas as rotas | Todos | Código→status errado num caso pouco usado (ex.: 409 vs 422) | 37 asserções de status/código na suíte funcional; caixa-preta; comparação com o original |
| Regra "cliente não pede sugestão" saiu da rota para o serviço | Autorização | `suggest-reply` | F-12 | 403 virar 404 (ordem) | REG-AUTH-005, REG-FUNC-007 |
| Validação do login/cadastro (zod) e tradução de `InvalidCredentialsError` | Validação | `auth` | F-01/F-02 | 401↔422 trocados | REG-AUTH-002, REG-AUTH-004 |
| Upload sem `Request` (multer fica na rota) | Ordem acesso→presença→tamanho→MIME | `attachments` | F-10 | Cliente alheio receber 422 em vez de 404 | REG-AUTH-006 (404), REG-FUNC-006 (422/413/415) |
| Worker via repositório | Fila de triagem | worker | F-13 | Reprocessar `failed`; ordem; lote | REG-WORKER-001/002 |
| `env.ts` valida `CORS_ORIGIN` como URL | Inicialização | API | Todos | API não sobe com valor inválido | test:env (OP-*), ISO-ADV-CFG-* |

Nenhum contrato foi intencionalmente alterado pelos Passos 5–16, exceto as decisões já aprovadas e documentadas: segredo JWT por cópia (Q-44; token de uma cópia deixou de valer em outra), origem CORS por cópia (o valor histórico continua o padrão) e seed idempotente (RO-06).
