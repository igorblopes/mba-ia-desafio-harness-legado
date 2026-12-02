# 07 — Resultados de Regressão Funcional

> Comparação com a baseline do Passo 4 e com a referência do Passo 9 antes das correções (`282a4bf`). Status conforme 6.39.

## 1. Suíte consolidada (rodada final R2, revisão candidata)

| Verificação | Passo 4 (baseline) | Antes do P9 (`282a4bf`) | Depois (R2) | Status | Evidência |
|---|---|---|---|---|---|
| Unitários da API (Vitest) | 33/33 | 33/33 | **52/52** (33 originais + 19 novos) | PASS | `final-R2/api-unit.log` |
| `tsc --noEmit` api / web | 0 / 0 | 0 / 0 | 0 / 0 | PASS | `final-R2/tsc.log` |
| Build do front (`vite build`) | OK | OK | OK | PASS | `final-R2/web-build.log` |
| Caixa-preta (contrato da API) | 51/51 | 51/51 | **51/51** | PASS | `final-R2/blackbox.log` |
| Integração (repositórios + banco) | 7/7 | 7/7 | 7/7 | PASS | `final-R2/api-integration.log` |
| Comparação de contrato antigo × novo (69 requisições) | — | referência | **idêntico** | PASS | `contrato/` |
| Front no navegador (Playwright) | FB-* manual/scriptado | — | 7/7 | PASS | `front/FE-resultado.txt`, `front/FE-detalhe-cliente.png` |
| `test:gates` (executor) | — | 77/77 | 77/77 | PASS | `final-R2/test-gates.tap` |
| `test:mandatory` (efetividade/generalização) | — | 131/131 | 131/131 | PASS | `final-R2/test-mandatory.tap` |
| `test:env` (ciclo de vida) | — | 29/29 (P5) | 29/29 | PASS | `final-R2/test-env.log` |
| `test:isolation` | — | 25 OK + 1 N/A (P6) | 25 OK + 1 N/A | PASS | `final-R2/test-isolation.log` |
| Kit oficial | 0/19 | 19/19, base vermelha | **19/19, base verde** | PASS | `final-R2/kit.log` |
| Lint, gates | — | REPROVADO (55) | APROVADO (0) | PASS | `final-R2/gates.log` |

Nenhuma falha preexistente fora de escopo apareceu. O `test:isolation` registrou uma nova tentativa automática por queda de conexão keep-alive (`UND_ERR_SOCKET` no login de A), mecanismo previsto pela própria suíte desde o Passo 6.

## 2. Testes de caracterização e regressão

| Teste | Tipo | O que fixa | Resultado |
|---|---|---|---|
| `EVD-P9-005` (tratador de erro, código antigo) | Caracterização | Os seis pares status/código lançados como `HttpError`, multer → 422, JSON → 400, inesperado → 500 | 10/10 em `282a4bf` |
| `api/src/http/errors.test.ts` | Regressão | Os mesmos pares agora via `DomainError` → status | 10/10 |
| `stats-service.test.ts` | Regressão | Zeros, `untriaged` e **ordem das chaves** do JSON de `/api/stats` | 2/2 |
| `reply-suggestion-service.test.ts` | Regressão | Texto fake idêntico, `cliente` como nome padrão, 403 antes de 404 | 4/4 |
| `health-service.test.ts` | Regressão | Banco ok / fora | 2/2 |
| `auth-service.test.ts` (+1) | Regressão | `/me` sem hash; `null` para conta inexistente | 4/4 |
| Comparação de contrato | Caracterização + regressão | Mesmo status, corpo, `Content-Type` e `Content-Disposition` em 69 requisições: erros 400/401/403/404/409/413/415/422, query com `status` repetido/objeto e `page` lixo/negativa/lista/decimal, upload com campo errado (multer), anexos com nome acentuado, reabertura por resposta, triagem fake (inclusive `[falha-ia]`), delta de `/api/stats` | idêntico |

Testes existentes ajustados (asserções preservadas):

| Teste | Mudança | Por quê |
|---|---|---|
| `ticket-service.test.ts` | confere `DomainError` + código (antes `HttpError` + status + código) | o status passou para `http/`; o par código→status é conferido em `http/errors.test.ts` |
| `attachment-service.test.ts` | chama `upload(user, ticketId, file)`; confere código | assinatura sem `Request` (G6) |
| `auth-service.test.ts`, `ticket-service.test.ts` | repositórios falsos tipados (sem `any`) | G2 |
| `ISO-009`, `ISO-011`, `G8-NEG-001`, `G2-POS-002` (harness) | seguem o arquivo para onde a responsabilidade foi movida | OC-P9-02 |

## 3. Comportamentos preservados

Contratos C-01..C-14 da baseline, modo fake da IA como padrão, formato de erro `{"error","message"}`, exposição de `storedName`/`uploaderId` (VIO-046), seed (contas iguais), triagem pelo worker (inclusive falha), anexos por cópia, CORS e porta por cópia, encerramento gracioso.
