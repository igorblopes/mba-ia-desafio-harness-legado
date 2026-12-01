# 06 — Baseline de Build e Testes (Build and Test Baseline)

> Passo 4 · 2026-12-01 · ambiente B · commit `7868619` (código = `e515681`). Nenhum teste, configuração ou resultado esperado foi alterado.

## 1. Build

| Componente | Comando | Diretório | Pré-condições | Código | Resultado | Artefatos | Evidência |
|---|---|---|---|---|---|---|---|
| Front | `npm run build` (`vite build`) | `web/` | `npm ci` | 0 | PASS — 36 módulos | `web/dist/` (`index.html`, JS 271,65 kB, CSS 1,17 kB) — ignorado pelo Git (`.gitignore: dist`) | EVD-BASE-032 |
| API | — | `api/` | — | — | **Não existe script de build**: a API roda com `tsx` (sem compilação) | — | `api/package.json` |
| Worker | — | `api/` | — | — | Idem (`tsx`) | — | idem |

Observação: `vite build` e `tsx` não checam tipos ([discovery/09 §1.1](../discovery/09-quality-and-kit-gates-assessment.md)); a checagem de tipos está em [07](07-quality-gates-baseline.md).

## 2. Testes

| Suíte | Comando | Total | Aprovados | Reprovados | Ignorados | Duração | Código | Status | Evidência |
|---|---|---|---|---|---|---|---|---|---|
| Unitária (API) | `cd api && npm test` | 33 (4 arquivos) | 33 | 0 | 0 | 0,8 s | 0 | **PASS** | EVD-BASE-020 |
| Integração (API), 1ª tentativa sem `balcao_test` | `cd api && npm run test:integration` | 7 (2 arquivos) | 0 | 2 arquivos falharam | 7 *skipped* | 0,8 s | 1 | **FAIL (pré-requisito)** — `Database balcao_test does not exist` | EVD-BASE-022a → BASE-FAIL-001 |
| Integração (API), após o preparo manual do README | `CREATE DATABASE balcao_test` + `migrate deploy` + `npm run test:integration` | 7 | 7 | 0 | 0 | 0,7 s | 0 | **PASS** | EVD-BASE-022b/c/d |
| Caixa-preta | `cd blackbox && npm test` (API + worker no ar) | 51 (8 arquivos) | 51 | 0 | 0 | 25,7 s | 0 | **PASS** | EVD-BASE-021 |
| Front | — | 0 | — | — | — | — | — | **Inexistente** (nenhum teste) | [discovery/13](../discovery/13-test-strategy-assessment.md) |
| Testes de arquitetura / contrato / operacionais | — | 0 | — | — | — | — | — | **Inexistentes** | idem |

As contagens 33, 7 e 51 batem com as lidas no código no Passo 2 ([discovery/13 §1](../discovery/13-test-strategy-assessment.md)). Premissa **PR-06** ("unitários e caixa-preta passam hoje") **confirmada**.

Efeitos colaterais observados:

- A integração só apagou dados de `balcao_test`; o banco `balcao` continuou com os seus dados (44 usuários após a caixa-preta).
- A caixa-preta não limpa o que cria: após a execução, o banco `balcao` tinha 44 usuários e 4 anexos novos em `/tmp/balcao/uploads` (BASE-FAIL-012).
- A caixa-preta rodou **depois** dos cenários funcionais, no mesmo banco, e passou mesmo assim (as asserções de delta de `stats` toleraram os dados prévios porque não havia tráfego concorrente).

## 3. Resumo

| Componente ou suíte | Build | Testes aprovados | Testes reprovados | Status |
|---|---|---|---|---|
| `api` unitária | n/a (sem build) | 33 | 0 | PASS |
| `api` integração | n/a | 7 | 0 (após preparo manual) | PASS com pré-requisito manual |
| `blackbox` | n/a | 51 | 0 | PASS |
| `web` | PASS | 0 (sem testes) | 0 | Build PASS · testes inexistentes |

Total executado com sucesso: **91 testes aprovados, 0 reprovados, 0 ignorados** (a tentativa sem `balcao_test` deixou 7 *skipped* e é registrada separadamente).
