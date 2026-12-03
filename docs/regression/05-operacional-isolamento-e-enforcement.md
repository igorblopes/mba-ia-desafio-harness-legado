# 05 — Regressão operacional, de isolamento e de enforcement

> Passo 17 · 2026-12-03 · candidata `c77b700` + P17 · container Linux (ver [01 §4](01-estrategia-e-baselines.md)). Rodada inicial R1 em `passo-17/evidencias/R1/`; rodada final em [07](07-baseline-integrada-e-proxima-etapa.md). Windows/WSL não exercitado.

## 1. Ciclo de vida da cópia A com dados (REG-OPS)

Cópia A real (`/opt/p17/cand`), com chamados criados pela suíte funcional, e não uma cópia vazia de teste.

| ID | Cenário | Esperado | Observado | Status | Evidência |
|---|---|---|---|---|---|
| REG-OPS-000 | Estado inicial | revisão, lockfiles e hash do kit registrados antes de tudo | `c77b700`; 4 lockfiles e `verificar.sh` (`e15ecfc3…`) registrados | PASS | `EVD-REG-OPS-000-estado-inicial.txt` |
| REG-OPS-001 | Subida limpa (`npm run up`) | READY, código 0, contas da seed | READY em 43 s | PASS | `EVD-REG-OPS-001-up-limpo.log` |
| REG-OPS-003 | `up` repetido após mudar `package.json` da raiz | reinstala a raiz e reinicia, sem duplicar processos | reinstalou e reiniciou em 21 s | PASS | `R1/ops/EVD-REG-OPS-003-up-repetido.log` |
| REG-OPS-003b | `up` repetido sem mudança | mantém os mesmos PIDs | mesmos PIDs, 10 s | PASS | `R1/ops/EVD-REG-OPS-003b-…log` |
| REG-OPS-004 | Seed executada duas vezes | código 0; "0 registro(s) criado(s)"; REG-DATA-001 continua PASS | igual | PASS (original: falha com "Unique constraint", EVD-REG-ORIG-031) | `R1/ops/EVD-REG-OPS-004-*` |
| REG-OPS-005 | `npm run down` | processos encerrados, portas livres, container removido, volume preservado, status STOPPED (código 3) | igual, 7 s | PASS | `R1/ops/EVD-REG-OPS-005*.log` |
| REG-OPS-006 | `down` repetido | código 0, sem erro | código 0 | PASS | `R1/ops/EVD-REG-OPS-006-…log` |
| REG-OPS-007 | `up` após `down` | mesmas portas; chamado marcador preservado | 19 s; mesmas portas; marcador presente e triado | PASS | `R1/ops/EVD-REG-OPS-007*.{log,json}` |
| REG-OPS-008 | Lockfiles após todo o ciclo | inalterados | hashes iguais ao REG-OPS-000 | PASS | `R1/ops/locks-antes.txt` |
| REG-OPS-009 | Worker morto com SIGKILL | status DEGRADED (código 1); `up` reinicia só o worker, mantém a API | igual | PASS | `R1/ops/EVD-REG-OPS-009*.log` |
| REG-OPS-010 | Reinício do host (o container reiniciou de verdade durante o passo) | status acusa o problema, não READY | DEGRADED, código 1 | PASS (não planejado; registrado) | `EVD-REG-OPS-010-…log` |
| REG-OPS-011 | Recuperação após reinício (`dockerd` + `npm run up`) | READY sem perda de dados | READY em 30 s; dados preservados | PASS | `EVD-REG-OPS-011-up-recuperacao.log` |
| REG-OPS-012 | Fila com worker parado | chamado fica `pending`; após `up`, triado | `pending` por 6 s; depois `done` `billing/urgent` | PASS | `R1/ops/EVD-REG-OPS-012-*` |
| REG-OPS-020 | Subida manual do README (sem harness) na candidata | funcional e front como na subida pelo harness | funcional 21/22 + 1 XFAIL; front 5/5 | PASS | `R1/manual/01..10` |
| REG-OPS-021 | `npm run up` com a subida manual no ar | recusa (código 1) com orientação, sem matar processos que não registrou | recusou, listou os PIDs e explicou | PASS | `R1/manual/11-up-recusa-com-manual.log` |

Avisos emitidos em todas as subidas: hook `.githooks/pre-commit` com modo `100644` ("o Git vai ignorá-lo") — é o ACT-017/INC-010, aberto, não regressão.

## 2. Duas cópias com fluxos de negócio (REG-ISO)

`node harness/regression/two-copies.mjs`: cria duas cópias descartáveis da candidata (A e B) em `os.tmpdir()`, sobe as duas ao mesmo tempo e só as remove no fim (`down --purge` apenas nelas).

| ID | Cenário | Esperado | Observado (R1) | Status |
|---|---|---|---|---|
| REG-ISO-001 | Subida simultânea | as duas READY, portas, banco e projeto distintos | A `:32389`/`balcao_copia_a_d757daec` · B `:22496`/`balcao_copia_b_aca3faf8` | PASS |
| REG-ISO-002 | Suíte funcional completa em A e B ao mesmo tempo | sem FAIL nas duas | A 21/22 + 1 XFAIL · B 21/22 + 1 XFAIL | PASS |
| REG-ISO-003 | Dados e jobs independentes | cada worker tria só o seu chamado; id de uma é 404 na outra | A `billing/urgent` · B `account/high` · 404 cruzado | PASS |
| REG-ISO-004 | Token de A em B | 401 | 401 "Token inválido" | PASS |
| REG-ISO-005 | Gates simultâneos | A 0 · B 0 | A 0 · B 0 | PASS |
| REG-ISO-006 | Violação G4 só em A (`api/src/http/routes/violacao-regressao.ts`) | A código 1 com a linha do arquivo; B código 0 e funcional | A 1 (G4 e G10 no arquivo) · B 0 · funcional B 0 | PASS |
| REG-ISO-007 | Restauração de A | A código 0 e `git status` limpo | igual | PASS |
| REG-ISO-008 | Derrubar A com B em operação | `down` de A 0; B sem falha, worker de B processando, B READY | A STOPPED; B 12 ciclos criar+assumir, 0 falhas; B READY | PASS |
| REG-ISO-009 | Subir A de novo e operar integrado | `up` de A 0; chamado criado antes da derrubada preservado e triado; funcional de A sem FAIL; gates de B 0 | `up` A 0 · chamado 200 `billing` · A 21/22 + 1 XFAIL · gates B 0 | PASS |

Resultado: **9/9 PASS** em 194 s (`EVD-REG-ISO-duas-copias.log`, `R1/duas-copias/001..015`).

A G10 também acusa o arquivo violador (rota sem uso no front), o que é correto: a suíte exige a linha da G4 e aceita outras regras sobre o mesmo arquivo.

## 3. Suítes existentes do harness (R1, 20:09–20:55 UTC)

| Suíte | Resultado | Código | Duração |
|---|---|---|---|
| `npm run gates` | 13/13 regras APROVADO, 11 unidades | 0 | 16 s |
| `npm run test:gates` | 80/80 | 0 | 51 s |
| `npm run test:mandatory` | 131/131 | 0 | 309 s |
| `npm run test:custom` | 68/68 | 0 | 291 s |
| `npm run gates:exemplos` | NOT RUN na cópia de trabalho (exige `git status` limpo; havia alterações do P17) → executada no clone limpo (§4) | 2 | 0 s |
| `npm run test:env` | 29/29 | 0 | 238 s |
| `npm run test:isolation` | 26/26 (1 N/A) | 0 | 537 s |
| `npm run test:adversarial` | 72/72 | 0 | 271 s |
| `npm run test:isolation:adversarial` | 34 PASS, **1 FAIL**, 2 NOT RUN | 1 | 1072 s |

O FAIL (ISO-ADV-ART-001, `semTmpBalcao: false`) foi investigado antes de qualquer conclusão: a pasta `/tmp/balcao` tinha sido criada às 20:18:43 pela subida manual do README (REG-OPS-020), 18 minutos antes da suíte; a suíte exigia que ela não existisse. Falso FAIL do teste, não do isolamento → TDD-REG-04 / [INC-015](../incidentes/INC-015.md), corrigido com controles positivo e negativo ([06 §2](06-falhas-correcoes-e-metricas.md)).

ISO-ADV-PRT-001/002 e PRC-002 (proteções do Passo 16, INC-013/014) passaram na R1: a prevenção commitada em `c77b700` continua efetiva.

Os 2 NOT RUN são ISO-ADV-ENV-001/002 (Windows/WSL e Docker Desktop), iguais ao Passo 16.

## 4. Kit oficial e exemplos no clone limpo

O kit e `gates:exemplos` exigem `git status` limpo. Para não commitar nada no repositório do Igor, a candidata completa (com as alterações do P17) foi clonada para `/opt/p17/kitclone` e as alterações foram commitadas **só no clone** (`harness/env/tests/candidate.mjs`, o mesmo mecanismo do Passo 15). No clone: `npm ci` (raiz, `api`, `web`), `npm run gates`, `bash kit-gates/verificar.sh . "npm run gates"` e `npm run gates:exemplos`; hash de `verificar.sh` conferido antes.

| Verificação | Resultado | Evidência |
|---|---|---|
| Revisão do clone | `10f5a80` = `c77b700` + 22 arquivos do P17 (incluindo a correção do INC-015), commit só no clone | `kit-e-copias.txt` |
| Integridade do kit | `verificar.sh` sha256 `e15ecfc3…`, igual ao de `e515681`; `git diff e515681 -- kit-gates` vazio | `EVD-REG-KIT-000-integridade.txt` |
| `npm ci` (raiz, `api`, `web`) | código 0, lockfiles respeitados | `EVD-REG-KIT-001..003` |
| `npm run gates` no clone | APROVADO, código 0 | `EVD-REG-KIT-004-gates-base.log` |
| Kit oficial `bash kit-gates/verificar.sh . "npm run gates"` | linha de base aprovada; **19/19 violações barradas** (G1–G10, todas com código 1); código 0; 200 s | `EVD-REG-KIT-005-kit.log` |
| `git status` depois do kit | limpo (restauração do kit íntegra) | `EVD-REG-KIT-006-status-apos-kit.txt` |
| `npm run gates:exemplos` (B1–B3) | **6/6 barradas**; código 0; 67 s | `EVD-REG-KIT-007-gates-exemplos.log` |
| `git status` final | limpo | `EVD-REG-KIT-008-status-final.txt` |

## 5. Avaliação

Nenhuma regressão operacional, de isolamento ou de enforcement. Um defeito de teste (INC-015) e duas intermitências de transporte (`UND_ERR_SOCKET`, keep-alive; uma nova tentativa automática em `test:isolation` e outra em `test:isolation:adversarial`), conhecidas desde o P6/P9 e registradas como R-113.
