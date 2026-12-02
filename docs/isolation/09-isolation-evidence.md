# 09 — Evidências do Isolamento

> Passo 6 · 2026-12-02. Pasta: `/mnt/project-files/passo-6/evidencias/` (pasta do projeto, fora do repositório). Nenhuma evidência contém segredo além das credenciais públicas de desenvolvimento da seed e do Postgres.

## 1. Validação de isolamento (rodada final) — `evidencias/isolamento/`

Comuns: `000-ambiente.txt` (versões, containers antes = nenhum), `resultados.json` (todos os cenários com esperado/observado/exit), `../iso-final.out` (saída da suíte).

| Evidência | Cenário | Status | Arquivos |
|---|---|---|---|
| EVD-P6-ISO-001 | ISO-001 — Identificação: A e B (worktree, mesmo commit) com identidades diferentes; cálculo puro | APROVADO | `resultados.json` (verificação direta) |
| EVD-P6-ISO-002 | ISO-002 — Mesmo nome de pasta (copia-a em dois lugares, com espaço), subpastas e link simbólico | APROVADO | `resultados.json` (verificação direta) |
| EVD-P6-ISO-004 | ISO-004 — Subida CONCORRENTE de A e B a partir de cópias limpas (sem node_modules/.env) | APROVADO | `001-A-up-async.log`, `002-B-up-async.log` |
| EVD-P6-ISO-003 | ISO-003 — Coexistência sequencial: sobe A, confere; sobe B com A no ar; confere B e A de novo | APROVADO | `003-A-down.log`, `004-B-down.log`, `005-A-up.log`, `006-B-up.log` |
| EVD-P6-ISO-004b | ISO-004b — Duas subidas simultâneas da MESMA cópia (A): uma espera a trava e falha com código 2 | APROVADO | `007-A-up-async.log`, `008-A-up-async.log` |
| EVD-P6-ISO-005 | ISO-005 — Portas: seis portas distintas, cada uma com o serviço da própria cópia; .env coerente | APROVADO | `resultados.json` (verificação direta) |
| EVD-P6-ISO-006 | ISO-006 — Infraestrutura: container, rede e volume próprios, com rótulos de propriedade | APROVADO | `009-docker-recursos.txt` |
| EVD-P6-ISO-008 | ISO-008 — Migrations e seed no destino correto: cada Postgres só tem os bancos da própria cópia | APROVADO | `resultados.json` (verificação direta) |
| EVD-P6-ISO-007 | ISO-007 — Dados: registro de A ausente em B e vice-versa; alteração em A não afeta B (API + banco) | APROVADO | `resultados.json` (verificação direta) |
| EVD-P6-ISO-009 | ISO-009 — Mensageria: inexistente (sem broker); a "fila" é a tabela Ticket do banco de cada cópia | NÃO APLICÁVEL | `resultados.json` (verificação direta) |
| EVD-P6-ISO-010 | ISO-010 — Workers: cada um triа só os chamados da própria cópia; worker de B parado não é suprido pelo de A | APROVADO | `011-B-up.log` |
| EVD-P6-ISO-013 | ISO-013 — Anexos, logs e estado: arquivos só na pasta da própria cópia | APROVADO | `resultados.json` (verificação direta) |
| EVD-P6-ISO-011 | ISO-011 — Front→API: cada front embute a URL da própria API; CORS só aceita o próprio front | APROVADO | `resultados.json` (verificação direta) |
| EVD-P6-ISO-012 | ISO-012 — Sessões: mesmo navegador nos dois fronts; login/logout independentes; token de A recusado em B | APROVADO | `012-front-A-cliente.png`, `013-front-B-admin.png` |
| EVD-P6-ISO-014 | ISO-014 — Verificações existentes (tsc da API) independentes: erro temporário só em A | APROVADO | `014-tsc-A-com-erro.log` |
| EVD-P6-ISO-022 | ISO-022 — Terceira cópia (mesmo nome da A, caminho com espaço) sobe com A e B no ar; derrubada localizada | APROVADO | `015-C-up.log`, `016-C-down.log` |
| EVD-P6-ISO-015 | ISO-015 — Derrubar A: recursos de A encerrados (volume mantido); B segue funcional (login, chamado, triagem) | APROVADO | `017-A-down.log` |
| EVD-P6-ISO-017 | ISO-017 — Reinicializar A: mesmas portas, dados preservados, A e B no ar | APROVADO | `018-A-up.log` |
| EVD-P6-ISO-016 | ISO-016 — Derrubar B (invertido): A segue funcional; B volta com os mesmos dados | APROVADO | `019-B-down.log`, `020-B-up.log` |
| EVD-P6-ISO-021 | ISO-021 — Derrubada repetida (C já parada, duas vezes): código 0, A e B intactas | APROVADO | `021-C-down.log`, `022-C-down.log` |
| EVD-P6-ISO-018 | ISO-018 — Porta ocupada: (a) gravada ocupada → realoca; (b) explícita ocupada → falha segura; (c) corrida → realoca | APROVADO | `023-A-down.log`, `024-A-up.log`, `025-A-down.log`, `026-A-up.log`, `027-A-down.log`, `028-A-up-async.log` |
| EVD-P6-ISO-019 | ISO-019 — Estado desatualizado: instance.json corrompido, trava e PID mortos, diretório copiado com .env/.balcao, estado do Passo 5 | APROVADO | `029-A-down.log`, `030-A-up.log`, `031-D-up.log`, `032-D-down.log`, `033-D-up.log`, `034-D-down.log` |
| EVD-P6-ISO-020 | ISO-020 — Subida parcial de B (Ctrl+C e timeout) não afeta A; nova subida de B recupera | APROVADO | `035-B-down.log`, `036-B-up-async.log`, `037-B-up.log`, `038-B-up.log` |
| EVD-P6-ISO-004c | ISO-004c — Derrubada durante a subida da mesma cópia: recusada pela trava (código 2); subida conclui | APROVADO | `039-A-down.log`, `040-A-up-async.log`, `041-A-down.log` |
| EVD-P6-ISO-024 | ISO-024 — Suíte caixa-preta do repositório contra A e contra B | APROVADO | `042-blackbox-A.log`, `043-blackbox-B.log` |
| EVD-P6-ISO-023 | ISO-023 — Lockfiles e git status intactos nas três cópias | APROVADO | `resultados.json` (verificação direta) |

Limpeza final: `044-D-down.log`, `045-C-down.log`, `046-B-down.log`, `047-A-down.log` (todos código 0; 0 containers remanescentes).

## 2. Regressão — `evidencias/regressao/`

| Evidência | Verificação | Arquivo |
|---|---|---|
| EVD-P6-REG-00 | Candidato (base, commit, alterações incluídas) | `000-candidato.txt` |
| EVD-P6-REG-01 | `npm run up` em cópia limpa | `REG-01-up.log` |
| EVD-P6-REG-02 | `npm run up` repetido | `REG-02-up-repetida.log` |
| EVD-P6-REG-03 | Unitários da API | `REG-03-api-unit.log` |
| EVD-P6-REG-04 | Integração da API | `REG-04-api-integracao.log` |
| EVD-P6-REG-05 | `tsc` da API | `REG-05-api-tsc.log` |
| EVD-P6-REG-06 | `tsc` do front | `REG-06-web-tsc.log` |
| EVD-P6-REG-07 | `vite build` | `REG-07-web-build.log` |
| EVD-P6-REG-08 | `prisma validate` | `REG-08-prisma-validate.log` |
| EVD-P6-REG-09 | `npm run status` | `REG-09-status.log` |
| EVD-P6-REG-10 | Kit (`verificar.sh <R> true`) | `REG-10-kit.log` |
| EVD-P6-REG-11 | `npm run down -- --purge` | `REG-11-down.log` |
| EVD-P6-REG-12 | `npm run test:env` (OP-01..OP-29) | `REG-12-test-env.log` e `REG-12-evidencias/` |
| EVD-P6-REG-13 | Hashes dos lockfiles antes e depois; `git status --porcelain` final | `lock-antes.txt`, `lock-depois.txt`, `porcelain-final.txt` |

## 3. Histórico (não vale como evidência final)

| Pasta | Conteúdo |
|---|---|
| `evidencias/rodada-1/` | Rodada 1 (19/26): falha de transporte do teste (OC-P6-03) e porta de variável reaproveitada (OC-P6-01, `028-A-up-async.log`) |
| `evidencias/rodada-2/` | Rodada 2 (26/26 com o falso positivo do ISO-018 c, OC-P6-04) |
| `evidencias/iso-018-reexecucao/` | Reexecução de ISO-004 + ISO-018 depois da correção do OC-P6-04 (2/2) |

## 4. Rastreabilidade

Cada cenário cita os requisitos na coluna "Requisito" de [07](07-isolation-validation.md); a matriz de recursos ([03](03-resource-isolation-matrix.md)) cita os cenários; a matriz de rastreabilidade ([requirements/05 §7](../requirements/05-traceability-matrix.md)) liga requisitos a esta página.
