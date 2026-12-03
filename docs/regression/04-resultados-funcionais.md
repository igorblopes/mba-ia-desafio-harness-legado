# 04 — Regressão funcional: resultados

> Passo 17 · 2026-12-03 · candidata `c77b700` + P17 (cópia A, `/opt/p17/cand`) e revisão original `e515681` no ar ao mesmo tempo, com os mesmos testes. Rodada inicial R1 (registrada antes de qualquer correção) em `passo-17/evidencias/R1/`; tentativas descartadas em `inicial/` (ver §9). Rodada final em [07](07-baseline-integrada-e-proxima-etapa.md).

## 1. Build, tipos e testes existentes

| Componente | Verificação | Comando | Esperado | Candidata | Original | Evidência |
|---|---|---|---|---|---|---|
| API | Tipos | `cd api && npx tsc --noEmit` | 0 erros | 0 (código 0) | 0 (P4) | `R1/EVD-REG-BACK-tsc-api.log` |
| Front | Tipos | `cd web && npx tsc --noEmit` | 0 erros | 0 (código 0) | 0 (P4) | `R1/EVD-REG-FRONT-tsc-web.log` |
| Front | Build | `cd web && npm run build` | `dist/` gerado | OK (código 0) | OK (P4) | `R1/EVD-REG-FRONT-build.log` |
| API (worker incluso) | Build | não há passo de build (roda com `tsx`) | — | N/A: a compilação é o `tsc` acima; a execução real é a subida | — | — |
| API | Unitários (Vitest) | `cd api && npm test` | todos passam, nenhum omitido | **52/52**, 8 arquivos, 0 ignorados | **33/33** (executado agora) | `R1/EVD-REG-BACK-unit.log`, `original/EVD-REG-ORIG-030-unit.log` |
| API + Postgres | Integração | `cd api && npm run test:integration` | 7/7 | **7/7** (banco de teste da cópia) | 7/7 (P4, banco manual) | `R1/EVD-REG-DATA-integration.log` |
| Contrato | Caixa-preta | `cd blackbox && API_URL=<API> npm test` | 51/51 | **51/51** | **51/51** (executado agora) | `R1/EVD-REG-API-blackbox-*.log` |

Investigação de testes omitidos ou enfraquecidos (6.21): nenhum `skip`/`only`/`todo`/`fails`/`xit`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck` ou `eslint-disable` em `api/`, `web/` e `blackbox/` (`R1/EVD-REG-TEST-supressoes.txt`; os acertos listados são `process.exit(`, falso positivo da expressão). Os 33 testes unitários originais existem com o mesmo nome (`R1/EVD-REG-TEST-nomes-unitarios.txt`); 13 nomes novos (P9). `blackbox/`, `kit-gates/` e `api/test/` sem nenhuma alteração desde `e515681`. Asserções mudadas no P9: `ticket-service.test.ts` deixou de conferir `err.status` (passou a conferir `DomainError` + código) — a tradução código→status é conferida em `http/errors.test.ts` e, por HTTP, em 37 asserções da suíte funcional e na caixa-preta. Não é enfraquecimento.

## 2. Contratos de API (C-01..C-15)

| Endpoint | Contrato original | Resultado na candidata | Cenários | Compatibilidade |
|---|---|---|---|---|
| `GET /api/health` | 200 `{status:'ok',db:'ok'}` | idêntico | REG-API-001 | PRESERVADO |
| `POST /api/auth/register` | 201 `{id,name,email,role}` sem hash; 409 `email_taken`; 422 | idêntico, fronteira 7/8 caracteres | REG-AUTH-004 | PRESERVADO |
| `POST /api/auth/login` | 200 `{token,user}`; 401 `invalid_credentials`; 422 | idêntico; token 8 h | REG-AUTH-001/002/003 | PRESERVADO |
| `GET /api/auth/me` | 200 4 chaves; 401 `unauthorized` | idêntico | REG-AUTH-001/003 | PRESERVADO |
| `GET /api/tickets` | `{items,page,pageSize:20,total}`; 422 status inválido | idêntico (21 itens → 20 + 1) | REG-FUNC-003 | PRESERVADO |
| `POST /api/tickets` | 201, 11 chaves; 403 staff; 422 | idêntico, fronteiras 2/3/120/121 e 9/10/5000/5001 | REG-FUNC-001/002, REG-AUTH-005 | PRESERVADO |
| `GET /api/tickets/:id` | detalhe com `replies[].author{id,name,role}` e anexos crus | idêntico | REG-FUNC-005/006, REG-DATA-002 | PRESERVADO |
| `POST /:id/assign` | 200; 403; 404; 409 `invalid_transition` | idêntico | REG-FUNC-004 | PRESERVADO |
| `POST /:id/resolve` | 200; 403 antes de 409; 409 | idêntico | REG-FUNC-004 | PRESERVADO |
| `POST /:id/replies` | 201; 404; 422 (0 e 5001) | idêntico; reabertura mantém responsável | REG-FUNC-005 | PRESERVADO |
| `POST /:id/attachments` | 201 registro completo (`storedName`, `uploaderId`); 404; 413; 415; 422 | idêntico (5 MB aceito, +1 byte 413) | REG-FUNC-006 | PRESERVADO |
| `POST /:id/suggest-reply` | 200 texto fake fixo; 403; 404 | texto idêntico | REG-FUNC-007 | PRESERVADO |
| `GET /api/attachments/:id/download` | binário + `Content-Disposition`; 401; 404 | byte a byte | REG-FUNC-006 | PRESERVADO |
| `GET /api/stats` | chaves e ordem fixas, `untriaged`; 403 | idêntico | REG-FUNC-008 | PRESERVADO |
| Erros (C-15) | `{error,message}`; 404 `not_found`; 400 `bad_request` | idêntico | REG-API-002 | PRESERVADO |
| Nome de anexo não ASCII | o oráculo (nome original preservado) **não** é cumprido em nenhuma das duas | `RelatÃ³rio…` nas duas | REG-FUNC-009 | FALHA PREEXISTENTE (PRE-REG-001) |

## 3. Autenticação e autorização

| Cenário | Perfil ou condição | Esperado | Candidata | Original |
|---|---|---|---|---|
| Login das contas da seed | admin, agente, cliente | 200, papel e nome corretos, sem hash | PASS | PASS |
| Senha errada / e-mail inexistente | — | 401 `invalid_credentials` | PASS | PASS |
| Sem token, token lixo | — | 401 `unauthorized` | PASS | PASS |
| Payload adulterado (cliente → admin) com a assinatura original | cliente | 401 (sem escalada) | PASS | PASS |
| Token assinado com outro segredo | — | 401 | PASS | PASS |
| Token expirado (segredo da cópia) | cliente | 401; o mesmo token não expirado → 200 | PASS | PASS (com `dev-secret`) |
| Sessão de A usada em B | cliente | 401 (JWT por cópia) | PASS (REG-ISO-004) | NÃO COMPARÁVEL (uma cópia só) |
| Sair (front) | qualquer | `localStorage` limpo, volta a `/login` | PASS | PASS |

| Perfil | Operação | Esperado | Observado (candidata = original) |
|---|---|---|---|
| Cliente | Abrir chamado / ver os próprios | 201 / 200 | 201 / 200 |
| Cliente | Assumir, resolver, sugerir, estatísticas | 403 `forbidden` | 403 |
| Cliente | Ver, responder, anexar, baixar recurso de outro cliente | 404 `not_found`, nada gravado | 404, 0 respostas e 1 anexo (só o do dono) |
| Atendente | Abrir chamado / estatísticas | 403 / 403 | 403 / 403 |
| Atendente | Ver qualquer chamado, assumir, sugerir | 200 | 200 |
| Atendente | Resolver chamado de outro responsável | 403 (antes de 409) | 403, estado intacto |
| Admin | Abrir chamado | 403 | 403 |
| Admin | Estatísticas, sugerir, assumir em andamento, resolver qualquer | 200 | 200 |

## 4. Regras de negócio e transições

| Regra | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|
| Título 3–120, descrição 10–5000 | fronteiras ±1 | 422 fora, 201 dentro | igual | PASS |
| Lista do cliente só com os seus, mais recentes primeiro | cliente novo com 21 chamados | total 21, ordem por criação, páginas disjuntas | igual | PASS |
| Filtro por status | `open`, `in_progress`, inválido | 20, 1, 422 | igual | PASS |
| Resposta do cliente reabre | cliente responde resolvido | `open`, responsável mantido | igual | PASS |
| Resposta da equipe não reabre | atendente responde resolvido | continua `resolved` | igual | PASS |
| Sugestão não grava resposta | sugerir | 0 respostas | igual | PASS |
| Estatísticas coerentes | criar 2, assumir 1 | aberto +1, em andamento +1, sem triagem +2; totais iguais nos três agrupamentos | igual | PASS |

| Estado inicial | Operação | Estado esperado | Permitido? | Resultado |
|---|---|---|---|---|
| `open` | resolver (admin) | `open` | não (409) | PASS |
| `open` | assumir (atendente) | `in_progress`, responsável = atendente | sim | PASS |
| `in_progress` | assumir de novo (mesmo / admin) | `in_progress`, responsável trocado | sim | PASS |
| `in_progress` | resolver (atendente que não é responsável) | inalterado | não (403) | PASS |
| `in_progress` | resolver (responsável / admin) | `resolved` | sim | PASS |
| `resolved` | assumir / resolver | inalterado | não (409) | PASS |
| `resolved` | cliente responde | `open` | sim | PASS |
| triagem `pending` | worker | `done` + categoria/prioridade, ou `failed` | sim | PASS |
| triagem `failed` / `done` | ciclos seguintes | inalterado (`updatedAt` igual) | — | PASS |

## 5. Persistência

| Operação | Estado esperado | Observado | Resultado |
|---|---|---|---|
| Criar e ler por outra sessão e outros papéis | mesmos título, descrição (multilinha, acentos) e respostas (emoji) | igual | PASS |
| Anexo | arquivo `<uuid>.txt` na pasta de anexos **da cópia**, mesmo conteúdo; download byte a byte (png) | igual; 1 arquivo novo por envio | PASS |
| Unicidade de e-mail | 409 | 409 | PASS |
| Integridade após operação negada | 403/404/409 não alteram estado | estado intacto | PASS |
| Persistência entre `down` e `up` | chamado marcador preservado e triado | preservado | PASS (REG-OPS-007) |
| Migrations | aplicadas na subida em banco vazio e "nenhuma pendente" em banco existente | igual (`test:env`, `up` limpo e repetido) | PASS |
| Seed | 3 contas e 3 chamados com estados e respostas exatos; reexecução cria 0 | igual | PASS (REG-DATA-001, REG-OPS-004) |

## 6. Worker e fluxos assíncronos

| Worker | Cenário | Esperado | Candidata | Original |
|---|---|---|---|---|
| Triagem | "Fatura em dobro, urgente" (RN-05) | `billing/urgent` em ≤ 15 s | PASS, 1,87 s | PASS, 1,87 s |
| Triagem | senha + "não consigo" | `account/high` | PASS | PASS |
| Triagem | "travou" | `technical/medium` | PASS | PASS |
| Triagem | "Dúvida…", "sugestão" (acentos) | `other/low` | PASS | PASS |
| Triagem | reembolso + senha + "fora do ar" (precedência) | `billing/urgent` | PASS | PASS |
| Triagem | `[falha-ia]` | `failed`, sem categoria, chamado `open` | PASS | PASS |
| Triagem | 3 ciclos depois | sem reprocessamento (`updatedAt` igual) | PASS | PASS |
| Triagem | chamado pendente da seed | `billing/high` | PASS | PASS |
| Triagem | worker morto (SIGKILL) com chamado na fila; `up` | fica `pending`; `up` reinicia só o worker; triado `billing/urgent` | PASS (REG-OPS-009/012) | NÃO COMPARÁVEL (sem harness) |
| Triagem | dois workers, duas cópias | cada um só o seu banco | PASS (REG-ISO-003) | NÃO COMPARÁVEL |

Garantias **não** existentes e não testadas como exigência: retry, entrega exatamente uma vez, claim entre workers do mesmo banco (fora do escopo pelo brief).

## 7. Front e backend (navegador real: Chromium/Playwright)

Todas as linhas abaixo foram executadas **no navegador**, pela interface, nas duas revisões. Em todos os fluxos: nenhum erro no console (exceto o 401 do login inválido, esperado e contado), nenhuma requisição para fora do front e da API da própria cópia.

| Componente | Fluxo | Candidata | Original | Evidência |
|---|---|---|---|---|
| Front | Rota protegida → `/login`; login inválido mostra erro e não grava sessão | PASS | PASS | `R1/front-*/REG-FRONT-001-*.png` |
| Front + API + worker | Cliente: lista = página 1 da API, novo chamado, "Financeiro / prioridade Urgente" em 3,4 s (polling de 3 s), upload, download com nome e conteúdo, resposta, sair | PASS | PASS | `REG-E2E-001-triagem.png` |
| Front + API | Atendente: filtro "Em andamento", Assumir, Sugerir (texto exato), responder, Resolver; cliente responde e reabre; estado persistido = tela | PASS | PASS | `REG-E2E-002-resolvido.png` |
| Front + API | Admin: Estatísticas (três tabelas, "Sem triagem"); atendente sem link | PASS | PASS | `REG-E2E-003-estatisticas.png` |
| Front + API | Cadastro pela tela → `/tickets` vazio, nome no topo | PASS | PASS | — |
| Comunicação | URL da API vinda de `web/src/config/env.ts` (porta da cópia), CORS da cópia | PASS | PASS (`localhost:4000/5173` fixos) | REG-API-003 |

## 8. Comparação com a baseline funcional original

| Funcionalidade | Comportamento original (executado) | Comportamento atual | Classificação |
|---|---|---|---|
| F-01..F-15 (22 cenários HTTP, 5 fluxos no navegador, caixa-preta 51) | ver §2–§7 | idêntico | **PRESERVADO** |
| F-16 Seed | 2ª execução falha (`exit 1`, `Unique constraint failed on the fields: (email)`; executado agora em `e515681`, `original/EVD-REG-ORIG-031`; BASE-FAIL-002) | 2ª execução cria 0 e sai 0; dados iguais | **CORRIGIDO INTENCIONALMENTE** (RO-06) |
| Segredo JWT | `dev-secret` fixo; token de uma cópia vale em outra | segredo por cópia em `api/.env` | **ALTERADO CONFORME REQUISITO** (Q-44, isolamento) |
| CORS | só `http://localhost:5173` | só o front da cópia (padrão histórico mantido sem o harness) | **ALTERADO CONFORME REQUISITO** (RO-01) |
| Encerramento da API e do worker | morrem sem tratar sinal | SIGTERM/SIGINT graciosos | **CORRIGIDO INTENCIONALMENTE** (VIO-044) |
| Portas, banco, anexos | fixos (4000, 5173, 5432, `/tmp/balcao/uploads`) | por cópia | **ALTERADO CONFORME REQUISITO** (isolamento) |
| Nome de anexo não ASCII | gravado como Latin-1 | igual | **FALHA PREEXISTENTE** (PRE-REG-001) |
| Modo `AI_MODE=openai` | não executado | não executado | **NÃO COMPARÁVEL** (sem chave; opcional) |

Regressões funcionais: **0**.

## 9. Tentativas registradas (antes da R1)

A primeira execução de cada suíte nova revelou defeitos **do próprio teste**, corrigidos antes da rodada R1 e registrados aqui para não esconder tentativas (6.62):

| Tentativa | Resultado | Causa | Classificação | Tratamento |
|---|---|---|---|---|
| `inicial/EVD-REG-FUNC-001-*` | 20/21, falha de anexo acentuado **nas duas revisões** | defeito real preexistente | PREEXISTING_DEFECT | Separado em REG-FUNC-009 (XFAIL) com o mesmo oráculo; REG-FUNC-006 usa nome ASCII. Asserção **não** relaxada |
| `inicial/EVD-REG-FRONT-001-*` | 1/5 nas duas | `isVisible()` sem espera (lê antes de carregar); 401 do login inválido contado como erro de console | TEST_REGRESSION (TDD-REG-01, TDD-REG-02) | Espera explícita; só o 401 esperado, e exatamente um, é aceito |
| `inicial/EVD-REG-FRONT-002-*` | 4/5 nas duas | oráculo dependente de população: a seed estava na página 2 do cliente | TEST_REGRESSION (TDD-REG-03) | Tela comparada com a página 1 da API |
| `inicial/EVD-REG-FRONT-003-*` | 2/2 nas duas | — | — | Base da R1 |
