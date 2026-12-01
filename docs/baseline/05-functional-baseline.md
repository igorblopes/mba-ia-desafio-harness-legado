# 05 — Baseline Funcional (Functional Baseline)

> Passo 4 · 2026-12-01 · API e worker no ar (ver [04](04-operational-baseline.md)), IA em modo `fake`. Os cenários foram executados por uma ferramenta descartável (Python, só HTTP), **não versionada**; a matriz abaixo basta para repetir cada cenário com `curl`. Resultado bruto: EVD-BASE-060.

Fluxos F-xx de [discovery/05](../discovery/05-business-flows.md). Todos os dados criados são de desenvolvimento.

## 1. Matriz de cenários

| Cenário | Fluxo | Procedimento | Resultado esperado | Resultado observado | Status |
|---|---|---|---|---|---|
| FB-01 | F-15 Health | `GET /api/health` | 200 `{status:ok, db:ok}` | 200 `{"status":"ok","db":"ok"}` | PASS |
| FB-02a | F-02/F-03 | login `cliente@` + `GET /api/auth/me` | 200 + token; role `customer` | 200; `customer` | PASS |
| FB-02b | F-02/F-03 | login `agente@` + `/me` | role `agent` | 200; `agent` | PASS |
| FB-02c | F-02/F-03 | login `admin@` + `/me` | role `admin` | 200; `admin` | PASS |
| FB-03 | F-02 | login com senha errada | 401 `{error,message}` | 401 `invalid_credentials` | PASS |
| FB-04 | F-03 | `/me` sem token | 401 | 401 `unauthorized` "Token ausente" | PASS |
| FB-05 | F-01 | `POST /api/auth/register` (e-mail único) | 201, papel cliente | 201, `customer` | PASS |
| FB-06 | F-04 | cliente abre chamado "Cobrança em duplicidade no boleto" | 201, `open`, triagem `pending` | 201, `open`, `pending` | PASS |
| FB-07 | F-13 | aguardar o worker (≤ 20 s) | triagem `done`, categoria preenchida | `done`, `billing`/`medium` | PASS |
| FB-08 | F-13 | chamado com `[falha-ia]` no título | triagem `failed` | `failed`, categoria nula | PASS |
| FB-09 | F-07 (autorização) | cliente tenta `POST /tickets/:id/assign` | 403 | 403 `forbidden` | PASS |
| FB-10 | F-05 | atendente `GET /api/tickets` | 200 paginado | 200, chaves `items, page, pageSize, total` | PASS |
| FB-11 | F-07 | atendente assume | 200 `in_progress` | 200 `in_progress` | PASS |
| FB-12 | F-09 | atendente responde | 201 | 201 | PASS |
| FB-13 | F-10 | cliente envia anexo `comprovante.txt` (multipart) | 201 e arquivo em `UPLOAD_DIR` | 201; 1 arquivo em `/tmp/balcao/uploads` | PASS |
| FB-14 | F-11 | baixar o anexo | 200 com o mesmo conteúdo | 200, conteúdo igual, `Content-Disposition: attachment; filename="comprovante.txt"` | PASS |
| FB-15 | F-12 | atendente pede sugestão de resposta | 200 com texto | 200 `{suggestion: "Olá, Carlos Cliente! …"}` | PASS |
| FB-16 | F-08 | atendente resolve | 200 `resolved` | 200 `resolved` | PASS |
| FB-17 | F-09 | cliente responde chamado resolvido | 201; chamado volta a `open` | 201; `open` | PASS |
| FB-18 | F-14 | admin `GET /api/stats` | 200 | 200, chaves `byStatus, byCategory, byPriority` | PASS |
| FB-19 | F-14 | cliente `GET /api/stats` | 403 | 403 `forbidden` | PASS |
| FB-20 | Erros | rota inexistente | 404 `{error,message}` | 404 `not_found` | PASS |
| FB-21 | CORS | `Origin: http://localhost:5173` | `Access-Control-Allow-Origin: http://localhost:5173` | igual | PASS |
| FB-22 | CORS | `Origin: http://127.0.0.1:5173` | origem não liberada (README) | ACAO continua `http://localhost:5173` → navegador bloqueia | PASS (comportamento original; VIO-037) |
| FB-23 | Front | `GET http://localhost:5173/` | 200 com `index.html` | 200, referencia `/src/main.tsx` | PASS |
| FB-24 | Front + API | navegador: login `cliente@` | redireciona para `/tickets` e lista "Meus chamados" | `/login` → `/tickets`; lista com os 5 chamados do cliente; console sem erros | PASS (EVD-BASE-061, captura de tela) |
| FB-25 | F-04 + F-13 no front (RN-05, `§FLX-3`) | navegador: cliente cria "Fatura em dobro, urgente" / "Paguei duas vezes a mesma fatura." e acompanha o detalhe | passa de "Em triagem" para "Financeiro / prioridade Urgente" em ≤ 15 s (RNF-02) | "Financeiro / prioridade Urgente" exibido 1,1 s após o envio (página recarregada a cada ~1 s); o texto "Em triagem" não chegou a ser capturado, porque a triagem terminou antes da primeira leitura | PASS (EVD-BASE-062, captura de tela) |

Totais: **27 cenários, 27 PASS** (25 por HTTP + 2 no navegador). FB-25 rodou numa segunda subida, com o mesmo procedimento do README, sobre o volume já existente.

## 2. Comportamentos a preservar nas próximas etapas

1. Contrato HTTP: rotas, códigos (`401/403/404/422`), formato de erro `{error, message}` — RN-01. A suíte caixa-preta (51 testes, [06](06-build-and-test-baseline.md)) é a referência principal.
2. Triagem assíncrona pelo worker: `pending → done` e `pending → failed` com `[falha-ia]`; chamado de referência do avaliador classificado como "Financeiro / prioridade Urgente" (FB-25).
3. Reabertura quando o cliente responde um chamado resolvido.
4. Upload e download de anexos com `Content-Disposition` contendo o nome original.
5. Sugestão de resposta em modo fake sem chave de IA.
6. Login das três contas da seed no front, com redirecionamento para `/tickets`.

## 3. Limitações

- Não é homologação exaustiva: telas de atendente/admin no front, cadastro pelo front, paginação além da primeira página e o modo `AI_MODE=openai` não foram exercitados.
- Os cenários deixaram dados no banco `balcao` (comportamento esperado em desenvolvimento).
