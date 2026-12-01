# 13 — Resumo da Baseline (Baseline Summary)

> Passo 4 · 2026-12-01. Visão consolidada do estado inicial do Balcão antes da construção do harness. Detalhes nos documentos 01–12 desta pasta.

## 1. Identificação

| Item | Valor |
|---|---|
| Repositório original | `https://github.com/devfullcycle/mba-ia-desafio-harness-legado` (`main`) |
| Fork oficial | `https://github.com/igorblopes/mba-ia-desafio-harness-legado` — público, "forked from" o original |
| Commit de origem (upstream) | `e515681c6173ac8e22b46f5ca3cadf052adc2c71` (2026-11-24) |
| Commit analisado | `7868619392827d5510f3f04a2de501a0f4d61452` (código, manifests, lockfiles, scripts e kit idênticos ao upstream; só `docs/` difere) |
| Commit da baseline | pendente de autorização ([11 §6](11-change-management-strategy.md#6-checkpoint-da-baseline)) |
| Branch | `main` (local = `origin/main`) |
| Remotes | `origin` = fork; `upstream` = original (adicionado nesta etapa) |
| Data | 2026-12-01, 19h00–19h15 (Brasília) |
| Ambiente de execução | Container Linux descartável (Ubuntu 24.04, Node 22.23.5, npm 10.9.9, Docker 29.9.3, Compose 5.7.1), clone do commit analisado. **Windows do Igor não testado** |

## 2. Respostas da revisão (6.35)

| Pergunta | Resposta |
|---|---|
| Estado original do sistema? | Funciona de ponta a ponta com o procedimento manual do README: banco, migrations, seed, API, worker e front sobem; 27/27 cenários funcionais passam. Arquitetura viola G2 e G4–G10; não há nenhum gate |
| Commit utilizado? | `7868619` (código = `e515681`) |
| Ferramentas necessárias e versões? | Node ≥ 22.12 (usado 22.23.5), npm (10.9.9), Docker + Compose (29.9.3 / 5.7.1), Bash com LF, Git |
| Como as dependências foram instaladas? | `npm ci` em `api/`, `web/` e `blackbox/` (em vez do `npm install` do README) |
| Lockfiles preservados? | Sim: hashes idênticos antes, depois e no fim (3/3) |
| Configurações manuais? | `cp .env.example .env`; `migrate deploy` e `seed` manuais; `balcao_test` criado à mão para a integração |
| Componentes que inicializaram? | 4/4: Postgres, API, worker, front |
| Operações que funcionavam? | Cadastro, login (3 contas), `/me`, abrir, listar, detalhar, assumir, responder, reabrir, resolver, anexar, baixar, sugestão de resposta, estatísticas, triagem fake (inclusive o chamado de referência e a falha `[falha-ia]`), erros 401/403/404 |
| Operações com falha? | Segunda seed (P2002); integração sem `balcao_test`; CORS para outra origem; comandos do `CLAUDE.md` |
| Testes disponíveis e resultado? | Unitários 33/33, integração 7/7 (após preparo manual), caixa-preta 51/51; front sem testes |
| Mecanismos de qualidade? | `tsc` (sem script) 0 erros em `api` e `web`; Vitest; `prisma validate` OK. Sem linter, formatador, knip, verificação de dependências, hooks ou CI |
| Estado de G1–G10? | Código conforme em G1 e G3; não conforme em G2, G4–G10 (por leitura, VIO-001..034). Nenhum gate implementado |
| Verificações do kit disponíveis? | Kit executável no Linux; 0/19 barradas sem gates; os mecanismos existentes detectam 3/19 sem o ID |
| Problemas preexistentes? | 7 confirmados (BASE-FAIL-002, 006, 007, 009, 011, 012, 013) |
| Problemas não classificados? | Nenhum de origem indeterminada; o comportamento no Windows segue desconhecido (BASE-FAIL-010) |
| O que o Passo 5 precisa fazer? | Ver §6 |

## 3. Indicadores medidos

| Indicador | Valor |
|---|---|
| Componentes identificados / inicializados / disponíveis | 4 / 4 / 4 |
| Instalações realizadas (todas PASS) | 3 |
| Lockfiles verificados / alterados | 3 / 0 |
| Builds existentes executados / aprovados / reprovados | 1 / 1 / 0 (API e worker não têm build) |
| Testes executados / aprovados / reprovados / ignorados | 91 / 91 / 0 / 0 (mais uma tentativa sem `balcao_test`: 2 arquivos falharam, 7 *skipped*) |
| Verificações de qualidade executadas | 3 (`tsc` api, `tsc` web, `prisma validate`) — 0 violações |
| Violações detectadas por execução | 0 por ferramenta de qualidade; 6 VIO confirmadas por execução operacional |
| Execuções do kit / violações plantadas por execução | 2 / 19 |
| Regras ainda não implementadas | 10 (G1–G10) |
| Falhas catalogadas | 13 — preexistentes 7, ambiente 2, pré-requisito 1, não implementado 3, introduzidas 0, indeterminadas 0 |
| Cenários funcionais | 27 (27 PASS) |
| Dependências de estado local | 18 |
| Evidências | 48 |
| Documentos produzidos / atualizados | 13 / 4 |

## 4. Status

**Status da baseline: PARCIALMENTE ESTABELECIDA.** A referência é confiável para o código (commit e bytes conhecidos, lockfiles intactos, resultados de instalação, subida, testes, kit e cenários medidos). Lacunas: a execução não ocorreu no ambiente do Igor (Q-27, Q-41) e o checkpoint (commit + tag) depende da autorização dele.

## 5. Bloqueios e pendências

| Item | Tipo | Impede o Passo 5? |
|---|---|---|
| Q-27 WSL ou Windows · Q-41 ambiente do Igor | Esclarecimento | Não impede começar; impede validar o P5 na máquina do Igor |
| Checkpoint (commit, tag `baseline-v0`, push) | Autorização | Não |
| `git fetch upstream` não executado (sem rede na VM de acesso à pasta) | Limitação do ambiente | Não |
| Q-01, Q-38..Q-40, derivados RO-08..RO-12 e RNF-03 | Esclarecimento do Igor | Não |

## 6. Entrada para o Passo 5

1. Pré-requisitos: Node ≥ 22.12, npm compatível com lockfile v3, Docker + Compose, Bash com LF ([02](02-environment-inventory.md)).
2. Instalação determinística: `npm ci` por pasta; hashes de referência em [03 §2](03-dependency-installation.md).
3. Configuração: `api/.env` a partir do `.env.example` (8 variáveis; `NODE_ENV` e `VITE_API_URL` ausentes do exemplo — discovery/07 §3).
4. Ordem original: compose → `npm ci` + `.env` → `migrate deploy` → seed → API → worker → front ([04 §2](04-operational-baseline.md)).
5. Seed não idempotente (BASE-FAIL-002) e `balcao_test` manual (BASE-FAIL-001).
6. Dependências de estado local: 18 itens ([10](10-local-state-dependencies.md)).
7. Encerramento: SIGINT funciona sem restos de processo; `compose down` sem `-v` preserva o volume; anexos e logs do kit sobram em `/tmp` (BASE-FAIL-011, 013).
8. Contratos do Passo 3: [architecture/06](../architecture/06-operational-contracts.md), ADR-005, ADR-007.
9. Regressão: unitários 33, integração 7, caixa-preta 51, `tsc` 0 erros, FB-01..FB-25.
10. Riscos ativos: R-47..R-53 e os anteriores ([requirements/07](../requirements/07-risk-register.md)).

## 7. Integridade do repositório

Estado inicial e final do repositório do Igor em [12](12-baseline-evidence-index.md) (EVD-BASE-003 e EVD-BASE-099). Alterações desta etapa no working tree: somente `docs/baseline/` (novo) e seções acrescentadas ao fim de `docs/requirements/05`, `06`, `07` e `docs/discovery/11`. Código, manifests, lockfiles, configurações, testes, `kit-gates/`, `CLAUDE.md` e README intactos. Fora do working tree: remote `upstream` em `.git/config` e o arquivo temporário `.git/p4-baseline.bundle` (usado para levar o commit ao ambiente B).
