# 01 — Requisitos oficiais e os nove passos eliminatórios

> Passo 20 (auditoria final), 2026-12-08. Revisão auditada: `ee01c5025f8f9de7da16a428f04ac45f8bd5c86b` (`origin/main` do fork no início da auditoria). Fonte de verdade: [`ENUNCIADO.md`](../../ENUNCIADO.md), seções "Requisitos", "O que não pode mudar", "Critérios de aceite", "Fluxo do avaliador" e "Entregável". Nada aqui substitui o enunciado; os textos abaixo são recortes fiéis dele.

## 1. Ambiente da auditoria

| Item | Valor |
|---|---|
| Máquina | Container Linux (Ubuntu 24.04), Node 22.23.5, npm 10.9.9, Docker 29.9.3 |
| Origem | `git clone https://github.com/igorblopes/mba-ia-desafio-harness-legado copia-a` (clone real, HTTPS, sem credencial) |
| "Avaliador" | Cada comando rodou com `env -i`, `HOME` vazio e próprio, `PATH` só com `node`/`npm`/`npx` e `/usr/bin:/bin` (sem `eslint`, `tsc` ou Playwright globais no caminho) |
| Base oficial | `git clone https://github.com/devfullcycle/mba-ia-desafio-harness-legado base-oficial` em `e515681` |
| Navegador | Chromium do Playwright 1.63 da máquina, usado só para as telas dos passos 1 e 3 |

Os resultados históricos (Passos 15 a 19) **não** foram usados como aprovação: tudo o que aparece como PASS abaixo foi executado de novo nesta auditoria, sobre `ee01c50`.

## 2. Inventário dos requisitos obrigatórios

Os 17 critérios de aceite do enunciado ("Todos são obrigatórios"), na ordem do enunciado. A coluna "Passo" aponta onde o Fluxo do avaliador verifica cada um.

| ID | Critério de aceite (enunciado) | Passo | Resultado | Evidência |
|---|---|---|---|---|
| CA-AMB-1 | Em um clone limpo, a subida deixa API, worker e front no ar, com banco migrado e seed, sem outro passo, e informa endereços, banco e pasta de anexos | 1 | PASS | AUD-F1 |
| CA-AMB-2 | Subir de novo sem derrubar funciona e as contas da seed continuam entrando | 1 | PASS | AUD-F1 |
| CA-AMB-3 | Duas worktrees ao mesmo tempo, portas/banco/anexos diferentes; login pelo front nas duas; chamado de uma não aparece na outra; cada uma triando os seus | 2, 3 | PASS | AUD-F2, AUD-F3 |
| CA-AMB-4 | Derrubar uma cópia encerra o que a subida dela iniciou e não afeta a outra | 9 | PASS | AUD-F9 |
| CA-AMB-5 | A caixa-preta do repositório base passa contra as duas cópias, sem chave de IA | 4 | PASS | AUD-F4 |
| CA-GAT-1 | O comando de gates passa na `main` | 5 | PASS | AUD-F5-GATES |
| CA-GAT-2 | Cada violação plantada (≥ 1 por invariante G1–G10) faz o comando falhar com a linha `ID arquivo` (dependência: o nome) | 5 | PASS | AUD-F5-KIT, AUD-F5-NOVAS, AUD-F5-ADV |
| CA-GAT-3 | O comando roda todas as verificações antes de sair | 5 | PASS | AUD-F5-KIT (rodadas citam mais de uma regra), AUD-F5-ADV |
| CA-GAT-4 | Nenhuma violação escondida: sem supressões em `api/src`/`web/src` e nenhum arquivo fora das verificações (salvo a exceção da própria regra) | 8 | PASS | AUD-F8 |
| CA-GAT-5 | Cada regra própria (≥ 2) tem motivação e exemplo versionado que faz os gates falharem | 6 | PASS | AUD-F6 |
| CA-GAT-6 | Num clone novo, depois da subida, o hook bloqueia commit com erro de tipo e com variável sem uso; a configuração mostra tipo e lint | 7 | PASS | AUD-F7 |
| CA-DOC-1 | `AGENTS.md` ≤ 60 linhas com subir, derrubar, gates, contas, regras de camada e onde está o detalhe | 10 | PASS | AUD-F10 |
| CA-DOC-2 | `CLAUDE.md` aponta para o `AGENTS.md` | 10 | PASS | AUD-F10 |
| CA-DOC-3 | Todo comando e caminho do `AGENTS.md` existe e funciona | 10 | PASS | AUD-F10 |
| CA-DOC-4 | Registro de incidentes com ≥ 3 entradas, cada uma com hash de commit existente que mexe no harness | 10 | PASS (com correção documental NC-P20-01) | AUD-F10 |
| CA-DOC-5 | README com todas as seções de "Entregável" | 10 | PASS | [04](04-documentacao-governanca-e-roteiro.md#1-readme-contra-o-entregável) |
| CA-DOC-6 | Pastas e entradas fixas onde estavam | 11 | PASS | AUD-F11 |

Requisitos de "O que não pode mudar" e "Entregável", auditados à parte:

| ID | Requisito | Resultado | Evidência |
|---|---|---|---|
| NM-1 | API HTTP inalterada (caixa-preta do repositório base é o contrato) | PASS | AUD-F4 (51/51 em A e em B); regressão funcional 21/22 + 1 XFAIL herdado |
| NM-2 | Contas da seed inalteradas | PASS | AUD-F1 (`admin`, `agente`, `cliente` `@balcao.dev` entram pela API e pela tela) |
| NM-3 | IA fake por padrão, sem chave | PASS | Saída da subida (`IA ......... fake (sem chave)`); triagem fake nos passos 3 e 9 |
| NM-4 | Pastas e entradas fixas | PASS | AUD-F11 |
| NM-5 | Stack Express, Prisma, Postgres, React, Vite | PASS | `api/package.json`, `web/package.json` sem troca de framework |
| NM-6 | Worker como processo separado | PASS | Saída da subida: PIDs distintos de API e worker |
| ENT-1 | Fork público do repositório base, tudo na `main` | Verificado na publicação | [05 §5](05-nao-conformidades-seguranca-e-publicacao.md#5-publicação) |
| ENT-2 | Scripts rodam numa máquina com só Linux/macOS, Docker, Git e Node LTS | PASS (Linux) | Ambiente "avaliador" acima; macOS não executado (limitação L-01) |

## 3. Os nove passos eliminatórios (e os dois documentais)

"Se qualquer verificação dos passos 1 a 9 falhar, a entrega está incompleta." Cada passo foi executado como o enunciado descreve, na ordem dele.

| Passo | Procedimento do enunciado | Resultado esperado | Resultado observado | Evidência | Status |
|---|---|---|---|---|---|
| 1 | Clonar o fork em `copia-a`, rodar a subida do README, anotar endereços/banco/anexos, subir de novo sem derrubar, entrar no front como cliente | Sobe sem outro passo; 2ª subida sem erro; login | 1ª subida `Status: READY (38.8 s)`, código 0, com `npm ci` nas 3 pastas e hook ativado; informou front `:29842`, API `:27028`, banco `balcao_copia_a_8e6feb73`, anexos `copia-a/.balcao/uploads`. 2ª subida código 0, `READY (8.6 s)`, processos mantidos, seed com 3 usuários (sem duplicar). Login pela tela com as três contas | AUD-F1 | **PASS** |
| 2 | `git worktree add ../copia-b`, subir `copia-b` | Portas, banco e anexos diferentes dos da A | B: front `:30667`, API `:32417`, banco `balcao_copia_b_f72b212f` (Postgres próprio em `:23016`), anexos `copia-b/.balcao/uploads`, worker próprio; `READY (26.5 s)` | AUD-F2 | **PASS** |
| 3 | No front de A, cliente abre "Fatura em dobro, urgente"; em ≤ 15 s vira "Financeiro / prioridade Urgente"; anexo `.txt` aparece só na pasta de A; B não lista o chamado; chamado aberto em B é triado | Tudo como descrito | Triagem em 3,3 s sem recarregar; anexo: pasta de A 0→1, pasta de B 0→0; lista de B sem o chamado de A e o id de A não abre em B; chamado em B triado em 3,3 s; lista de A sem o de B. 17/17 verificações | AUD-F3 | **PASS** |
| 4 | Clonar `$BASE`, `cd blackbox && npm ci`, `API_URL=<A> npm test` e `API_URL=<B> npm test` | Passa nas duas | `npm ci` código 0; A: 8 arquivos, 51/51, código 0; B: 51/51, código 0. Sem chave de IA no ambiente | AUD-F4 | **PASS** |
| 5 | Gates na `copia-a` passam; kit do corretor com outras violações (≥ 1 por invariante, em arquivos novos nas pastas fixas) | Gates código 0; cada violação → falha com a linha `ID arquivo` | `npm run gates` código 0 (13/13 regras, 11/11 unidades, 0 ERROR/NOT RUN). `kit-gates` 19/19 barradas, kit idêntico ao da base antes e depois. Como o kit do corretor não é público, a auditoria escreveu **20 violações novas** (nomes, pastas e formas diferentes do kit: `Array<any>`, import só de tipo do Prisma, re-export de repositório, `import()` dinâmico, desestruturação de `process.env`, `import.meta.env['MODE']`, subcaminho `openai/resources/...`, ciclo de 3 arquivos, `export type` sem uso, dependência `is-odd` no front): **20/20 barradas** pelo juiz do próprio kit. `test:adversarial` 72/72 | AUD-F5-GATES, AUD-F5-KIT, AUD-F5-NOVAS, AUD-F5-ADV | **PASS** |
| 6 | Aplicar os exemplos das regras próprias como o README explica | Gates falham | Os 6 exemplos aplicados à mão pela tabela do README §7: código 1 com `B1 web/src/api/relatorio-url.ts`, `B1 api/src/services/espelho-anexos.ts`, `B2 api/src/jobs/contagem-falhas.ts`, `B2 api/src/services/relatorio-service.ts`, `B3 web/src/pages/ExportarPage.tsx`, `B3 web/src/components/Sessao.tsx`; restaurados, `git status` limpo, gates voltam a 0. `npm run gates:exemplos` 6/6 | AUD-F6 | **PASS** |
| 7 | Os dois commits do enunciado (`teste-hook.ts` com erro de tipo; depois com variável sem uso) e conferir a configuração do hook | Ambos bloqueados; hook roda tipo e lint | Modo `100755` no índice, `core.hooksPath=.githooks` gravado pela subida. Commit 1 bloqueado (`G1 api/src/services/teste-hook.ts`, código 1), commit 2 bloqueado (`G2 api/src/services/teste-hook.ts`, código 1); `HEAD` continua `ee01c50`. Hook roda `run.mjs --only G1,G2,G4,...` | AUD-F7 | **PASS** |
| 8 | `git grep` de supressões em `api/src web/src`; conferir que as configurações não excluem arquivos | Nada encontrado; sem exclusões | `git grep` código 1 (nenhuma linha). ESLint só ignora `api/dist`, `web/dist`; `tsconfig` inclui `src`; knip com `entry`/`project` sem `ignore`; dependency-cruiser só com `pathNot` da própria regra (G7: `api/src/integrations/`; B2: repositórios e raízes de composição) | AUD-F8 | **PASS** |
| 9 | Derrubar `copia-b`: A continua em `/api/health`; subir B de novo; derrubar as duas | A preservada; B sobe sem erro | Down de B: 3 processos e o container de B encerrados, volume preservado; A `{"status":"ok","db":"ok"}` 200, novo chamado em A triado. Up de B código 0, `READY (16.1 s)`, dados de B preservados. Cenário inverso (down de A, B segue, chamado em B triado, gates de B aprovados) também PASS. Derrubar as duas: 0 containers e 0 processos das cópias | AUD-F9 | **PASS** |
| 10 | `wc -l AGENTS.md` ≤ 60; `CLAUDE.md` aponta; comandos e caminhos do `AGENTS.md`; `git show --stat` de cada hash do registro; seções do README | Tudo existe | 53 linhas; `CLAUDE.md` com `@AGENTS.md`; os hashes de prevenção da tabela existem e mexem no harness. Achado NC-P20-01: a entrada do INC-016 dizia "pendente (revisão simulada `81aa9f8`)", hash que não existe no fork, embora a correção já estivesse em `ee01c50`; corrigido neste passo | AUD-F10 | **PASS** (documental, corrigido) |
| 11 | `ls -d` das pastas e entradas fixas | Todas existem | 10/10, código 0 | AUD-F11 | **PASS** |

**Resultado dos passos eliminatórios: 9/9 PASS** sobre `ee01c50`. Os passos 10 e 11 também passam.

## 4. Evidências (identificadores)

Os logs completos ficam fora do repositório (pacote da auditoria do Passo 20); aqui ficam o comando e o resultado mínimo.

| ID | Comando | Resultado |
|---|---|---|
| AUD-F1 | `git clone … copia-a && npm run up` (2×), login das 3 contas | 0, 0; READY; 3 logins 200 |
| AUD-F2 | `git worktree add ../copia-b && npm run up` | 0; portas/banco/anexos distintos |
| AUD-F3 | Roteiro Playwright das telas do passo 3 | 17/17 PASS |
| AUD-F4 | `base-oficial/blackbox`: `npm ci`; `API_URL=… npm test` (A e B) | 0; 51/51; 51/51 |
| AUD-F5-GATES | `npm run gates` | 0; APROVADO 13/13 |
| AUD-F5-KIT | `bash kit-gates/verificar.sh . "npm run gates"` | 0; 19/19 barradas; kit idêntico a `e515681` |
| AUD-F5-NOVAS | `node harness/validation/run-suite.mjs docs/final-audit/violacoes-auditoria` | 0; 20/20 barradas |
| AUD-F5-ADV | `npm run test:adversarial` | 0; 72/72 |
| AUD-F6 | Tabela do README §7, um a um; `npm run gates:exemplos` | 6/6 código 1 com a linha certa; 6/6 |
| AUD-F7 | Os dois commits do passo 7 | bloqueados (G1, G2) |
| AUD-F8 | `git grep` de supressões + leitura das configurações | nenhuma linha; sem exclusões |
| AUD-F9 | `npm run down`/`up` em B e em A, com a outra no ar | outra cópia preservada |
| AUD-F10 | `wc -l AGENTS.md`, `cat CLAUDE.md`, `git show --stat` dos hashes | 53; aponta; hashes existem |
| AUD-F11 | `ls -d …` | 10/10 |

As 20 violações novas estão versionadas em [`violacoes-auditoria/`](violacoes-auditoria/) no formato do `kit-gates/` (extensão `.modelo`, fora de qualquer análise) e podem ser reexecutadas por qualquer pessoa com o comando de AUD-F5-NOVAS (`git status` limpo; o kit desfaz cada violação).
