# 01 — Gates próprios: visão geral

> Passo 11 (2026-12-02). Regras selecionadas no Passo 10 ([gap-analysis/12](../../gap-analysis/12-selected-custom-gates.md), [ADR-016](../../architecture/adr/ADR-016-regras-proprias-do-harness.md)) e agora **implementadas, integradas ao comando oficial e validadas**. A aprovação formal das três regras (Q-P10-01) e da opção `'specify'` (Q-P10-03) continua **pendente**: a implementação seguiu as recomendações do Passo 10 ([requirements/06](../../requirements/06-open-questions.md)).

## 1. As três regras

| Regra | Nome | Propriedade protegida | Gap | Ferramenta | Violações no código antes | Estado |
|---|---|---|---|---|---|---|
| [B1](../../specifications/gates/B1.md) | Sem valor de instância fixo fora de `config/` | INV-005: endereço, porta, URL de banco e pasta de dados vêm da configuração da cópia | GAP-001 | ESLint 10.16.0, regra local `balcao/b1-valor-de-instancia-fixo` | 0 | Implementada e validada |
| [B2](../../specifications/gates/B2.md) | Banco só pelos repositórios, ligados nas raízes de composição | INV-002, INV-003 | GAP-002, GAP-003 | dependency-cruiser 18.9.0, regras `b2-*` | 1 arquivo (`api/src/jobs/triage-worker.ts`, VIO-041) | Implementada, validada; violação corrigida |
| [B3](../../specifications/gates/B3.md) | Rede e sessão do front só em `web/src/api/` | INV-011 | GAP-004 | ESLint 10.16.0, regra local `balcao/b3-rede-fora-da-camada-api` | 1 arquivo, 2 achados (`web/src/pages/TicketDetailPage.tsx`, VIO-047) | Implementada, validada; violação corrigida |

As três são **obrigatórias** no comando oficial: o executor exige B1, B2 e B3 no catálogo (`REQUIRED_OWN_RULES` em [`lib/catalog.mjs`](../../../harness/gates/lib/catalog.mjs)). Se uma delas sumir do catálogo, o resultado é `ERRO [catálogo]`, código 2; se ficar `pending`, o resultado é `INCOMPLETO`, código 2. Nunca aprovação.

## 2. Por que cada uma existe (resumo)

- **B1.** A trava central do brief é rodar várias cópias ao mesmo tempo. Um `localhost:4000` escrito numa tela, um `listen(4000)` ou um `/tmp/balcao/...` num serviço fazem a cópia B falar com a API, o banco ou a pasta da cópia A. G5 só proíbe *ler o ambiente* fora de `config/`; não vê o valor escrito à mão. O `CLAUDE.md` legado ensina portas fixas, então o risco de reincidência por agente é alto.
- **B2.** G4 impede só `api/src/http/` de falar com o banco. O worker abria o próprio `PrismaClient` (segunda conexão, regra de dados fora da camada) e é o modelo que o próximo job copiaria. Um serviço que importa o repositório concreto carrega `config/env.ts` e quebra os unitários sem banco (G3), o que desfaz a composição do Passo 9.
- **B3.** A página de detalhe lia o token direto do `localStorage` e chamava `fetch` com `API_URL`: token, URL base e 401 tratados em dois lugares. Nenhum gate obrigatório olha a camada de rede do front.

## 3. Onde estão as coisas

| O quê | Onde |
|---|---|
| Regras ESLint B1 e B3 | [`harness/gates/eslint-plugin-balcao/index.mjs`](../../../harness/gates/eslint-plugin-balcao/index.mjs) (versão 1.1.0) e blocos `balcao/b1`, `balcao/b3` em [`eslint.config.mjs`](../../../eslint.config.mjs) |
| Regras B2 | três regras `b2-*` em [`.dependency-cruiser.cjs`](../../../.dependency-cruiser.cjs) e `tsPreCompilationDeps: 'specify'` |
| Mapeamento para o ID | [`adapters/eslint.mjs`](../../../harness/gates/adapters/eslint.mjs) (`balcao/b<n>-…` → `B<n>`) e [`adapters/depcruise.mjs`](../../../harness/gates/adapters/depcruise.mjs) (`b<n>-…` → `B<n>`); nome sem prefixo continua erro |
| Catálogo | [`harness/gates/registry.mjs`](../../../harness/gates/registry.mjs): B1, B2, B3 `implemented`; unidades `eslint`/`config-eslint` (G2, G5, B1, B3) e `depcruise`/`config-depcruise` (G4, G6–G9, B2) |
| Integridade (anti-desligamento) | [`checks/config-integrity.mjs`](../../../harness/gates/checks/config-integrity.mjs): severidade, opções exatas, escopo de arquivos, `'specify'`, `pathNot`, `preCompilationOnly` e canários de B1, B2 e B3 |
| Exemplos de violação | [`harness/violacoes/`](../../../harness/violacoes/) (seis, formato do kit) e `npm run gates:exemplos` ([06](06-violation-demonstrations.md)) |
| Testes | `npm run test:custom`: unidade (RuleTester e adaptadores), 59 cenários com o comando oficial e 4 testes em duas cópias concorrentes |
| Hook de pre-commit | [`.githooks/pre-commit`](../../../.githooks/pre-commit), ativado por `npm run up` (`core.hooksPath`), [ADR-011](../../architecture/adr/ADR-011-hook-pre-commit.md) |

## 4. Mapa desta pasta

O enunciado sugere doze documentos; para evitar fragmentação, os temas foram agrupados. Cada tema continua localizável:

| Tema sugerido | Documento |
|---|---|
| 01 Overview, 10 Additional coverage, 12 Summary | este arquivo (§1, §5, §6) |
| 02 Tooling and configuration, 03 Enforcement scope | [02-tooling-scope-and-configuration.md](02-tooling-scope-and-configuration.md) |
| 04 Validation matrix, 05 Generalization evidence | [03-validation-matrix.md](03-validation-matrix.md) |
| 06 Violation demonstrations | [06-violation-demonstrations.md](06-violation-demonstrations.md) |
| 07 Remediation, 08 Mandatory gates regression | [04-remediation-and-regression.md](04-remediation-and-regression.md) |
| 09 Copy isolation evidence | [05-copy-isolation-evidence.md](05-copy-isolation-evidence.md) |
| 11 Known limitations | [07-known-limitations.md](07-known-limitations.md) |

## 5. Cobertura adicional comprovada

"Comprovada" = um cenário executado com o comando oficial em que **G1 a G10 aprovam e só a regra própria reprova** (cenários `IND`, [03 §4](03-validation-matrix.md)), além dos negativos e de generalização.

| Gap | Proteção anterior | Nova proteção | Evidência | Risco residual |
|---|---|---|---|---|
| GAP-001 | G5 (só leitura de ambiente); ISO (fluxos atuais) | B1: URL/host com porta, `listen(N)`, `port: N`, URL de banco, pasta `/tmp` ou `/var` fora de `config/` | B1-IND-001: fallback `'http://localhost:4000'` em `web/src/api/client.ts` → G1..G10 PASS, B1 FAIL; 5 NEG + 7 GEN | Valor montado em tempo de execução por concatenação de partes (L-B1-01) |
| GAP-002 | G4 só em `http/` | B2 (`b2-prisma-…`, `b2-conexao-…`) | B2-IND-001: worker volta a `new PrismaClient()` → só B2 FAIL; NEG-001/003; GEN-001..004 | Especificador dinâmico (`require(variavel)`) (L-B2-01) |
| GAP-003 | Nenhuma | B2 (`b2-repositorio-concreto-…`) | B2-NEG-002, GEN-005, GEN-006 (barrel em pasta nova) | Objeto de dados injetado sem import (L-B2-02) |
| GAP-004 | Nenhuma (G5 só tirou a leitura de ambiente) | B3: `fetch`/XHR/WebSocket/EventSource, `localStorage`/`sessionStorage`, pacotes HTTP, `API_URL` fora de `web/src/api/` | B3-IND-001: `localStorage` de volta na página de detalhe → só B3 FAIL; 2 NEG + 7 GEN | Acesso por alias indireto não estático (L-B3-01) |
| GAP-021 (hook, pendência obrigatória) | Inexistente | `.githooks/pre-commit` com G1, G2, G4–G9, B1–B3 | Fluxo 7 executado: commit com erro de tipo (G1), variável sem uso (G2) e URL fixa (B1) bloqueados; commit válido passa; vale na worktree (EVD-P11-131) | `git commit --no-verify` (R-19) |
| GAP-027 (integridade das regras novas) | `config-*` só para G1–G10 | Canários e opções exatas de B1–B3 | 14 cenários ERR (B1 5, B2 6, B3 3): sempre ERROR, código 2 | Mudança simultânea da regra e do canário (exigiria editar o harness, visível em diff) |

Benefício só esperado (não medido): menos retrabalho de agentes que copiariam o padrão do worker ou da página de detalhe. Não há medição disso nesta etapa.

## 6. Resumo da entrega e preparação para o Passo 12

Três regras próprias implementadas e exigidas; 59/59 cenários; 4/4 em duas cópias; kit 19/19; `npm run gates` APROVADO (13/13); hook entregue; worker e página de detalhe corrigidos sem mudar comportamento. Pendente de decisão do Igor: Q-P10-01..03, Q-P11-01..02; G3 `skip`/`todo` não feita.

Entradas para o Passo 12 (instruções dos agentes): matriz de conhecimento em relatório de encerramento do Passo 11 (§12.28) e a seção "Orientação para o agente" de cada especificação. O `CLAUDE.md` **não** foi alterado nesta etapa; ele ainda contradiz B1 ("Nunca mude as portas 4000, 5173 e 5432") e B3 ("Para chamar a API, use o axios") — é o primeiro item do Passo 12.
