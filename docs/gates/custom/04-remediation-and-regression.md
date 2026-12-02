# 04 — Correções de conformidade e regressão de G1 a G10

> Passo 11. Cobre "Custom Gates Remediation" e "Mandatory Gates Regression". Evidências em `/mnt/project-files/passo-11/evidencias/` (fora do repositório; índice no relatório de encerramento).

## 1. Violações existentes encontradas pelas regras novas

| ID | Regra | Violação (antes) | Causa raiz | Correção | Status |
|---|---|---|---|---|---|
| VIO-041 | B2 | `api/src/jobs/triage-worker.ts`: `new PrismaClient({ datasources: { db: { url: workerConfig.databaseUrl } } })` e consultas diretas | O worker nasceu fora da arquitetura em camadas; o Passo 9 só reorganizou a API HTTP | `api/src/repositories/triage-repository.ts` (`pending(limit)`, `markDone(id, resultado)`, `markFailed(id)`, com as mesmas consultas) e `api/src/repositories/lifecycle.ts` (`disconnectDatabase()`); o worker passa a usar só esses dois | Corrigida |
| VIO-047 (residual) | B3 | `web/src/pages/TicketDetailPage.tsx:5` import de `API_URL`; `:93` `fetch` com token lido por `getToken()` | O download de anexo precisava de `Blob` e o `apiFetch` lê JSON; a página resolveu sozinha | `downloadAttachment(id): Promise<Response>` em `web/src/api/tickets.ts`, a mesma requisição (mesmo `fetch`, mesmo cabeçalho, sem `apiFetch`); a página trata `res.ok`, o Blob e o link como antes | Corrigida |
| — | B1 | Nenhuma no código atual (sonda do Passo 10 confirmada: `[B1] PASS` na primeira execução) | — | Nenhuma correção inventada | Conforme |

Antes e depois, com o comando oficial: EVD-P11-B2-001 (`B2 api/src/jobs/triage-worker.ts`, código 1) → EVD-P11-B2-002 (código 0); EVD-P11-B3-001 (duas linhas da B3 na página) → EVD-P11-B3-002 (código 0).

A efetividade das regras foi preservada depois da correção: os cenários B2-IND-001 e B3-IND-001 recolocam exatamente o padrão antigo (worker com conexão própria; página lendo `localStorage`) e a regra volta a reprovar só esse arquivo.

## 2. Preservação de comportamento

| Verificação | Antes | Depois | Evidência |
|---|---|---|---|
| Caixa-preta da API (51 testes) | 51/51 (Passo 9) | 51/51 na cópia de trabalho, 51/51 na cópia A e 51/51 na cópia B (worktree) | EVD-P11-B2-011, -141, -142 |
| Fluxo 3 (triagem): chamado comum | `done` em ~2 s (código antigo, EVD-P11-B2-014) | `done` em 1,1–1,9 s nas três cópias | EVD-P11-B2-012, -015, -016 |
| Fluxo 3: título com `[falha-ia]` | `failed` | `failed` em ~2,1 s | idem |
| Desligamento gracioso do worker | `worker encerrado` | `worker encerrado` no `npm run down` | EVD-P11-B2-013 |
| Download de anexo no navegador (Playwright, front real) | conteúdo igual ao enviado; 401 mostra "Não foi possível baixar o anexo" e mantém a sessão (código antigo, EVD-P11-B3-012) | idêntico na cópia A e na cópia B | EVD-P11-B3-010, -013 |

Diferença conhecida e aceita (prevista no Passo 10): o worker passa a usar a conexão compartilhada de `repositories/prisma.ts`, que lê `env.DATABASE_URL` validada por zod (a mesma variável do `api/.env`) e a configuração de log do Prisma desse módulo. Se `DATABASE_URL` faltar, o worker falha na partida com mensagem clara em vez de falhar na primeira consulta. `workerConfig.databaseUrl` deixou de ser usado e saiu de `api/src/config/runtime.ts` para não deixar configuração morta.

## 3. Regressão de G1 a G10

| Gate | Antes (início do Passo 11) | Depois | Regressão | Evidência |
|---|---|---|---|---|
| G1 | PASS | PASS | Nenhuma | EVD-P11-001, EVD-P11-201 |
| G2 | PASS | PASS | Nenhuma | idem |
| G3 | PASS | PASS | Nenhuma | idem |
| G4 | PASS | PASS | Nenhuma (`'specify'` validado à parte) | idem; EVD-P11-B2-020 |
| G5 | PASS | PASS | Nenhuma | idem |
| G6 | PASS | PASS | Nenhuma | idem |
| G7 | PASS | PASS | Nenhuma | idem |
| G8 | PASS | PASS | Nenhuma | idem |
| G9 | PASS | PASS | Nenhuma | idem |
| G10 | PASS | PASS | Nenhuma | idem |

| Suíte | Antes | Depois | Classificação |
|---|---|---|---|
| `npm run test:mandatory` (131 cenários de G1–G10) | 131/131 | 131/131 | Preservado |
| Kit oficial (`kit-gates/verificar.sh`, 19 violações) | 19/19 barradas, linha de base verde | 19/19 barradas, linha de base verde (EVD-P11-202) | ATENDIDO |
| `npm run test:gates` (executor) | 77/77 (Passo 8) | 79/79 (+EXEC-031, EXEC-032) | Preservado e ampliado |
| `npm run test:env` | 29/29 | 29/29 (EVD-P11-15x) | Preservado |
| `npm run test:isolation` | 26 (25 aprovados + 1 N/A) | 26/26 sem reprovação, 1 N/A (EVD-P11-15y) | Preservado (ISO-009 atualizado, OC-P11-06) |

Reexecuções do kit: com `'specify'` sozinho (EVD-P11-B2-021, 19/19) e na revisão final (EVD-P11-202). O kit não foi alterado (hash conferido).

## 4. Custo

| Verificação | Antes | Depois | Diferença |
|---|---|---|---|
| `npm run gates` integral (relógio) | 9,3 s | 9,2 a 10,8 s (3 execuções: 10,8; 9,2; 10,0) | cerca de +0,7 s (+7%) sobre a média de 10,0 s; medições únicas, sem controle de ruído |

As regras novas não criam processos: B1/B3 entram na execução do ESLint e B2 na do dependency-cruiser; o custo adicional é das canárias de integridade e da análise extra das mesmas árvores.

## 5. Ocorrências durante a implementação

| ID | Contexto | Observado | Causa | Correção | Prevenção |
|---|---|---|---|---|---|
| OC-P11-01 | Cenários IND | G2 aparecia `FAIL` com 0 violações quando só a B1 (mesma unidade `eslint`) reprovava; o IND exigia G2 `PASS` | Agregação por unidade (OC-P9-03, GAP-018) | `aggregateRules`: regra sem achados numa unidade que reprovou vira `PASS`; ERROR/BLOCKED/NOT RUN continuam propagando (DEC-P11-01, EXEC-032) | Teste EXEC-032 |
| OC-P11-02 | `test:mandatory` após `'specify'` | Cenário G4-ERR-001 não conseguia mais editar a linha `tsPreCompilationDeps: true` | O cenário dependia do valor literal `true` | Expressão do cenário generalizada para qualquer valor (`tsPreCompilationDeps: [^,\n]+,`) | Cenários não devem depender do valor atual (GAP-019) |
| OC-P11-03 | Validação no navegador | `waitForURL` e o evento `download` do Playwright não disparavam na SPA | Particularidades do Playwright com navegação do React Router e download por `Blob` + link | `waitUntil: 'commit'`, captura do Blob por script de inicialização e clique pelo papel do botão | Não é problema da aplicação; usado igual no código antigo e no novo |
| OC-P11-04 | Caixa-preta na cópia B | Primeira execução: 27 falhas por "login falhou: 401" | Erro do operador: um `npx vitest run` disparado na raiz da cópia B (fora de `blackbox/`) baixou outro Vitest e executou todos os testes da pasta, inclusive os de integração da API, que encontraram o banco **principal** da cópia; depois disso os usuários da seed não existiam mais e havia registros de teste (`maria@teste.dev`) | Nova seed (`npm run seed` em `api/`, idempotente) e reexecução na pasta certa: 51/51 | Rodar a caixa-preta só de `blackbox/` (`cd blackbox && npm test`), como no README; nunca `npx vitest` na raiz |
| OC-P11-05 | Hook no Windows | O bit de execução de `.githooks/pre-commit` se perde ao copiar o arquivo por Windows | Sistema de arquivos sem modo Unix | `npm run up` avisa quando o hook não é executável; o arquivo precisa entrar no Git como `100755` | `git update-index --chmod=+x .githooks/pre-commit` ao versionar |
| OC-P11-06 | `test:isolation` após corrigir o worker | ISO-009 reprovou (25/26) | O cenário conferia o **texto** do worker antigo (`workerConfig.databaseUrl`), que a correção da B2 removeu; o comportamento (worker por cópia, ISO-010) continuou aprovado | Cenário passou a conferir a nova estrutura: worker → `triageRepository.pending` → `repositories/prisma.ts` → `env.DATABASE_URL` | Mais um caso de GAP-019 (teste acoplado ao texto do código) |
