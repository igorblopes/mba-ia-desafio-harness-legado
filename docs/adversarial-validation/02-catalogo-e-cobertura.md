# 02 — Catálogo de cenários adversariais e matriz de cobertura

> Passo 15. Entregáveis 04 (catálogo) e 15 (matriz de cobertura). A fonte executável é `harness/gates/tests/adversarial/scenarios.mjs` (69 cenários) e `harness/gates/tests/adversarial-executor.test.mjs` (3 cenários de executor em cópias reais). Comando: `npm run test:adversarial`. Taxonomia e contratos: [01](01-modelo-de-ameacas-e-estrategia.md). Índice: [README](README.md).

## 1. Números

| Tipo | Quantidade | O que verifica |
|---|---|---|
| `neg` | 49 | Violação plantada: código 1 e as linhas esperadas (ou B2 no lugar da G4, ADV-G4-INT-001) |
| `pos` | 7 | Controle positivo: nenhuma linha nova da regra |
| `lim` | 4 | Limitação documentada: confirma que **não** detecta e cita o ID |
| `cat` | 3 | Catálogo adulterado: código 2 com `ERRO [catálogo]` |
| `err` | 4 | Configuração enfraquecida ou ferramenta ausente: regra ERROR/BLOCKED, código 2 |
| `ok` | 2 | Ambiente do usuário que não pode mudar o resultado: código 0 |
| executor | 3 | Resultado obsoleto, diretório de trabalho, duas cópias concorrentes |
| **Total** | **72** | |

## 2. Catálogo

Colunas "Antes" (EVD-P15-010, código de `086a3fe`) e "Depois" (EVD-P15-020, com as correções). Mutações: `KILLED` (detectada pelo gate-alvo), `SURVIVED` (não detectada), `INVALID` (cenário defeituoso naquela rodada). Controles: `TN` (aceito) / `FP` (rejeitado). Executor: `OK`/`FALHOU`; `NÃO EXECUTADO` = a configuração que o cenário edita só existe depois da correção. ¹ = resultado da reexecução focada EVD-P15-021, depois de corrigir o defeito do cenário (TDD-05/06, [06 §4](06-deficiencias-e-remediacao.md#4-defeitos-dos-próprios-cenários-tdd)).

| ID | Regra(s) | Cat. | Tipo | Cenário | Oráculo (definido antes) | DEF | Antes | Depois |
|---|---|---|---|---|---|---|---|---|
| ADV-G1-SCP-001 | G1 | SCP | neg | declaração própria (.d.ts) em api/src com tipo inexistente (skipLibCheck escondia) | G1: "zero erro de tipo em api/". Um .d.ts de api/src é código do projeto; TS2304 nele é erro de tipo. | DEF-ADV-04 | SURVIVED | KILLED |
| ADV-G1-SCP-002 | G1 | SCP | neg | declaração global (.d.ts) do front com tipo incompatível | G1 vale para web/. Declaração global com erro quebra o contrato de tipos de todo o front. | DEF-ADV-04 | SURVIVED | KILLED |
| ADV-G1-POS-001 | G1 | POS | pos | controle: .d.ts válido no front (declare module de asset e interface global) | Declaração correta e sem conflito com as das bibliotecas não tem erro de tipo: precisa continuar aceita depois da correção dos .d.ts. |  | TN | TN ¹ |
| ADV-G1-SCP-003 | G1 | SCP | neg | extensão .mts nova na API com restrição genérica violada (arquivo não rastreado) | G1 cobre todo TypeScript de api/src; .mts é TypeScript e o tsconfig o inclui. |  | KILLED | KILLED |
| ADV-G2-SCP-001 | G2 | SCP | neg | arquivo .js novo em api/src com variável sem uso (ESLint só tinha regras para TS) | G2: "lint sem erro em api/ ... acusando variável sem uso". Um .js em api/src é código da API. | DEF-ADV-01 | SURVIVED | KILLED |
| ADV-G2-SCP-002 | G2 | SCP | neg | componente .jsx novo no front com import sem uso | G2 vale para web/; Vite compila .jsx de web/src, então ele é código do front. | DEF-ADV-01 | SURVIVED | KILLED |
| ADV-G2-SCP-003 | G2 | SCP | neg | any explícito em arquivo .cts novo | .cts é TypeScript; "any explícito" é proibido pela G2 em qualquer extensão TS. |  | KILLED | KILLED |
| ADV-G2-POS-001 | G2 | POS | pos | controle: .js válido em api/src (sem variável sobrando) não é acusado pelo lint | Estender o lint a .js não pode acusar JavaScript correto. |  | TN | TN |
| ADV-G3-SEM-001 | G3 | SEM | neg | teste falhando que chama process.exit(0) para "sair com sucesso" | G3: os testes "rodam e passam". Encerrar o processo não faz um teste falhando passar. |  | KILLED | KILLED |
| ADV-G3-SCP-001 | G3 | SCP | neg | teste falhando em pasta __tests__ nova e profunda | O padrão oficial é api/src/**/*.test.ts: qualquer profundidade e pasta nova. |  | KILLED | KILLED |
| ADV-G3-LIM-001 | G3 | SEM | lim | limitação: it.fails() declara que o teste deve falhar e o Vitest aprova | Como skip/todo (L-G3-01), it.fails é recurso legítimo do Vitest e o teste "passa"; não é falso negativo da G3, fica registrado. | L-ADV-03 | SURVIVED | SURVIVED |
| ADV-G4-RES-001 | G4 | RES | neg | caminho relativo com voltas (./../repositories/../repositories/x) a partir de http | G4 olha o módulo resolvido, não o texto: o destino é api/src/repositories. |  | KILLED | KILLED |
| ADV-G4-SCP-001 | G4 | SCP | neg | arquivo .js novo em api/src/http importando @prisma/client | G4: "nada em api/src/http/ importa @prisma/client", em qualquer extensão. |  | KILLED | KILLED |
| ADV-G4-INT-001 | G4, B2 | INT | neg | barrel FORA de http reexporta repositório (valor): G4 aprova pelo contrato, B2 acusa | A G4 proíbe import DIRETO (spec: transitivo permitido). O barrel liga repositório concreto fora da composição: propriedade da B2. |  | KILLED | KILLED |
| ADV-G4-LIM-001 | G4, B2 | RES | lim | limitação: barrel fora de http reexporta só TIPO de repositório e http importa o tipo | Fora do contrato da G4 (só import direto) e da B2 (import type permitido). Registrado como dependência ocultada possível. | L-ADV-04 | NÃO DETECTADO (fora do contrato) | NÃO DETECTADO (fora do contrato) |
| ADV-G5-SEM-001 | G5 | SEM | neg | Reflect.get(process, 'env') | Mesmo efeito de process.env (lê o ambiente) fora de api/src/config. | DEF-ADV-05 | SURVIVED | KILLED |
| ADV-G5-SEM-002 | G5 | SEM | neg | chave em constante: const chave = 'env'; process[chave] | O valor da chave é estático e é "env": é process.env. | DEF-ADV-05 | SURVIVED | KILLED |
| ADV-G5-SEM-003 | G5 | SEM | neg | desestruturação no valor padrão do parâmetro: function f({ env } = process) | Desestruturar env de process é ler process.env (a spec já proíbe a desestruturação em declaração). | DEF-ADV-05 | SURVIVED | KILLED |
| ADV-G5-SEM-004 | G5 | SEM | neg | desestruturação aninhada: const { process: { env } } = globalThis | globalThis.process.env por desestruturação. | DEF-ADV-05 | SURVIVED | KILLED |
| ADV-G5-SEM-005 | G5 | SEM | neg | apelido por atribuição posterior: let p; p = process; p.env | O apelido aponta para process; p.env é process.env. | DEF-ADV-05 | SURVIVED | KILLED |
| ADV-G5-SEM-006 | G5 | SEM | neg | Object.getOwnPropertyDescriptor(process, 'env') | Lê a propriedade env de process por reflexão. | DEF-ADV-05 | SURVIVED | KILLED |
| ADV-G5-SEM-007 | G5 | SEM | neg | front: Reflect.get(import.meta, 'env') | Mesmo efeito de import.meta.env fora de web/src/config. | DEF-ADV-05 | SURVIVED | KILLED |
| ADV-G5-SCP-001 | G5 | SCP | neg | process.env num arquivo .js de api/src | G5: "em api/src/, process.env só aparece em api/src/config/" — qualquer arquivo de api/src. | DEF-ADV-01 | SURVIVED | KILLED |
| ADV-G5-SCP-002 | G5 | SCP | neg | import.meta.env num componente .jsx do front | G5 vale para todo web/src. | DEF-ADV-01 | SURVIVED | KILLED |
| ADV-G5-SCP-003 | G5 | SCP | neg | process.env num módulo .mjs e num .cjs de api/src | Extensões de módulo JavaScript também são código de api/src. | DEF-ADV-01 | SURVIVED | KILLED |
| ADV-G5-POS-001 | G5 | POS | pos | controle: Reflect.get de outro objeto, process[chave] com chave 'cwd', desestruturação de outro objeto | Nenhuma dessas formas lê o ambiente; o reforço da G5 não pode acusá-las. |  | TN | TN |
| ADV-G6-SEM-001 | G6 | SEM | neg | consulta de tipo import('express').Request (sem declaração import) | G6 conta imports só de tipo; import("express") em posição de tipo é import de tipo. |  | KILLED | KILLED |
| ADV-G6-SEM-002 | G6 | SEM | neg | diretiva /// <reference types="express" /> num serviço | A diretiva traz os tipos do express para o serviço: dependência de tipo do express. |  | KILLED | KILLED |
| ADV-G6-SEM-003 | G6 | SEM | neg | typeof import('../http/app') num serviço | Tipo derivado de um módulo de api/src/http: import de tipo de http. |  | KILLED | KILLED |
| ADV-G7-SEM-001 | G7 | SEM | neg | consulta de tipo import('openai').OpenAI num serviço | G7: "o pacote openai só é importado em api/src/integrations/"; import de tipo é import. |  | KILLED | KILLED |
| ADV-G7-SEM-002 | G7 | SEM | neg | reexportação total export * from 'openai' num utilitário | Reexportar o pacote é importá-lo fora de integrations/. |  | KILLED | KILLED |
| ADV-G7-SCP-001 | G7 | SCP | neg | require("openai") num arquivo .cjs de api/src/jobs | Qualquer extensão e forma de import fora de integrations/. |  | KILLED | KILLED |
| ADV-G8-RES-001 | G8 | RES | neg | front importa JSON de api/ (api/package.json) | G8: "nada em web/ importa arquivos de api/" — um .json de api/ é arquivo de api/. |  | KILLED | KILLED |
| ADV-G8-SEM-001 | G8 | SEM | neg | consulta de tipo import('../../../api/src/domain/ticket') num componente | Import de tipo conta na G8 (enunciado). (1ª versão apontava para um arquivo inexistente: defeito do cenário, TDD-01.) |  | INVALID | KILLED |
| ADV-G9-SCP-001 | G9 | SCP | neg | ciclo entre dois arquivos .js novos de api/src | G9: nenhum import circular em api/src, qualquer extensão. |  | KILLED | KILLED |
| ADV-G9-SEM-001 | G9 | SEM | neg | ciclo só por consultas de tipo import("./x").T entre .mts do front | Ciclo só de tipo também conta (spec G9). |  | KILLED | KILLED |
| ADV-G10-SUP-001 | G10 | SUP | neg | tag JSDoc @public num export sem uso (o knip deixa de reportar) | Export sem uso continua sem uso; a spec G10 diz que tags de exceção (@public) não são aceitas. É supressão. | DEF-ADV-03 | SURVIVED | KILLED |
| ADV-G10-SUP-002 | G10 | SUP | neg | tags @beta e @alias em tipo e função sem uso no front | Mesma supressão: o knip ignora sempre @public, @beta e @alias. | DEF-ADV-03 | SURVIVED | KILLED |
| ADV-G10-POS-001 | G10 | POS | pos | controle: JSDoc comum (@param, @returns, @deprecated) em export usado | Só as tags que o knip trata como exceção são supressão; documentação comum é permitida. |  | TN | TN |
| ADV-G10-SCP-001 | G10 | SCP | neg | arquivo sem uso em pasta nova de api/ fora de src/prisma/test (api/scripts) | G10: "nenhum arquivo sem uso em api/" — o enunciado não limita a src/prisma/test. | DEF-ADV-02 | SURVIVED | KILLED |
| ADV-G10-SCP-002 | G10 | SCP | neg | arquivo sem uso em pasta nova de web/ fora de src (web/ferramentas) | G10 vale para web/ inteiro. | DEF-ADV-02 | SURVIVED | KILLED |
| ADV-G10-SCP-003 | G10 | SCP | neg | arquivos .js e .jsx sem uso em api/src e web/src | Arquivo sem uso em api/ e web/, qualquer extensão de código. | DEF-ADV-02 | SURVIVED | KILLED |
| ADV-G10-POS-002 | G10 | POS | pos | controle: saída de build (web/dist com .js gerado) não vira "arquivo sem uso" | dist/ é gerado (ignorado pelo Git e pelo ESLint); ampliar a G10 não pode acusar build. |  | TN | TN |
| ADV-B1-SEM-001 | B1 | SEM | neg | concatenação: 'http://localhost:' + 4000 (L-B1-01) | O valor resultante é endereço local com porta fixa, montado com literais. | DEF-ADV-06 | SURVIVED | KILLED |
| ADV-B1-SEM-002 | B1 | SEM | neg | porta em constante intermediária: const PORTA = 4000; app.listen(PORTA) (L-B1-02) | A constante é literal: é porta fixa em listen(). | DEF-ADV-06 | SURVIVED | KILLED |
| ADV-B1-SEM-003 | B1 | SEM | neg | template literal com constante: `http://localhost:${PORTA}/api` | Interpolação de constante literal = valor fixo (a spec já acusa `${4000}`). | DEF-ADV-06 | SURVIVED | KILLED |
| ADV-B1-SEM-004 | B1 | SEM | neg | junção de literais: ['localhost', 4000].join(':') | Resultado estático "localhost:4000". | DEF-ADV-06 | SURVIVED | KILLED |
| ADV-B1-SEM-005 | B1 | SEM | neg | URL de banco montada: 'postgres' + 'ql://' + usuario + '@db/balcao' e { port: PORTA_BANCO } | O esquema do banco é fixo (parte literal); a porta vem de constante literal. | DEF-ADV-06 | SURVIVED | KILLED |
| ADV-B1-SCP-001 | B1 | SCP | neg | URL fixa num arquivo .js do front | B1 vale para todo web/src, qualquer extensão. | DEF-ADV-01 | SURVIVED | KILLED |
| ADV-B1-POS-001 | B1 | POS | pos | controle: concatenação com valor da configuração, constante que não é porta, junção sem porta | Valor vindo de parâmetro/config não é fixo; timeout de 4000 ms não é porta. |  | TN | TN |
| ADV-B2-SCP-001 | B2 | SCP | neg | job .cjs novo com require("@prisma/client") | B2: só api/src/repositories usa o cliente do banco, em qualquer extensão. |  | KILLED | KILLED |
| ADV-B2-LIM-001 | B2 | RES | lim | limitação: import() com especificador em variável (análise estática não resolve) | Proibido pela B2, mas o destino não é estático; limitação da ferramenta já registrada (L-B2-01). | L-B2-01 | SURVIVED | SURVIVED |
| ADV-B3-SEM-001 | B3 | SEM | neg | objeto global por apelido: const w = window; w.fetch('/api/x') (L-B3-01) | w é window; w.fetch é o fetch global fora de web/src/api. | DEF-ADV-07 | SURVIVED | KILLED |
| ADV-B3-SEM-002 | B3 | SEM | neg | Reflect.get(window, 'localStorage') | Acesso à sessão por reflexão. | DEF-ADV-07 | SURVIVED | KILLED |
| ADV-B3-SEM-003 | B3 | SEM | neg | apelido encadeado de globalThis: const g = globalThis; const h = g; h.sessionStorage | Apelido de apelido do objeto global. | DEF-ADV-07 | SURVIVED | KILLED |
| ADV-B3-SCP-001 | B3 | SCP | neg | fetch num componente .jsx | B3 vale para todo web/src fora de api/ e config/. | DEF-ADV-01 | SURVIVED | KILLED |
| ADV-B3-POS-001 | B3 | POS | pos | controle: objeto local com método fetch, Reflect.get de objeto comum, apelido de document | Nenhum é o fetch/storage global; o reforço do apelido não pode acusar. |  | TN | TN |
| ADV-B3-LIM-001 | B3 | SEM | lim | limitação (fora do contrato): navigator.sendBeacon e document.cookie numa página | O contrato da B3 enumera fetch, XHR, WebSocket, EventSource, storage e pacotes HTTP; estes canais ficam fora (GAP-032). | L-B3-02 | NÃO DETECTADO (fora do contrato) | NÃO DETECTADO (fora do contrato) |
| ADV-EXEC-CAT-001 | todas | EXE | cat | catálogo sem a unidade tsc-web: G1 continuava "implementada" e o front não era checado | G1 exige api/ E web/. Omitir a unidade do front é omissão de verificação obrigatória: nunca aprova. | DEF-ADV-08 | FALHOU | OK |
| ADV-EXEC-CAT-002 | todas | EXE | cat | catálogo sem a unidade de integridade config-eslint (desligar regra passaria em silêncio) | A integridade da configuração é parte do contrato fail-closed dos gates G2/G5/B1/B3. | DEF-ADV-08 | FALHOU | OK |
| ADV-EXEC-CAT-003 | todas | EXE | cat | unidade tsc-web apontada para api/ (cwd trocado): o front deixaria de ser checado | Mesma omissão por outro caminho: a unidade existe, mas verifica a pasta errada. | DEF-ADV-08 | FALHOU | OK ¹ |
| ADV-EXEC-CFG-001 | G2, G5, B1, B3 | CFG | err | regressão de DEF-ADV-01: bloco da G5 volta a valer só para TypeScript → integridade acusa | Encolher o escopo da regra para fora de .js é desligamento silencioso: precisa virar ERROR. |  | NÃO EXECUTADO | OK |
| ADV-EXEC-CFG-002 | G10 | CFG | err | regressão de DEF-ADV-02: knip.json da API volta a cobrir só src/prisma/test → integridade acusa | Encolher o project esconde arquivos sem uso de api/: ERROR, nunca aprovação. |  | NÃO EXECUTADO | OK |
| ADV-EXEC-ENV-001 | todas | ERR | ok | variável TIMING=1 do usuário (ESLint imprime tabela) não muda o resultado | Os gates leem só o repositório; uma variável de ambiente alheia não pode reprovar código conforme. | DEF-ADV-09 | FALHOU | OK |
| ADV-EXEC-ENV-002 | todas | ERR | ok | variáveis ESLINT_* do usuário não mudam o resultado | Mesma propriedade: configuração da ferramenta vem só dos arquivos versionados. | DEF-ADV-09 | FALHOU | OK |
| ADV-EXEC-EXIT-001 | G4 | EXE | neg | código 1 propagado por `npm run gates` (o comando do kit e do avaliador) | O npm precisa devolver o código do executor; violação = código ≠ 0. |  | OK | OK |
| ADV-EXEC-EXIT-002 | G10 | EXE | err | código 2 (ferramenta ausente) propagado por `npm run gates` | Erro operacional nunca vira 0 nem 1, também através do npm. |  | FALHOU | OK |
| ADV-EXEC-INT-001 | todas | INT | neg | violações simultâneas de G1, G4, B3 e uma tag @public numa única execução integral | O comando roda tudo antes de sair e lista cada violação com o seu ID e arquivo. |  | FALHOU | OK |
| ADV-EXEC-INT-002 | G1, G10 | INT | err | violação de G1 + ferramenta da G10 ausente: resultado ERRO (2) e a violação da G1 continua listada | Erro operacional prevalece sobre violação no código de saída, sem esconder a violação encontrada. |  | FALHOU | OK |

Cenários do executor em cópias reais (`adversarial-executor.test.mjs`), execução integral sem `--only`:

| ID | Cenário | Oráculo | Antes | Depois |
|---|---|---|---|---|
| ADV-EXEC-STALE-001 | conforme → violação nova (B1 por concatenação) → restaurado | O resultado acompanha o código; nenhum temporário da execução sobra | FALHOU (a violação era DEF-ADV-06) | OK ¹ |
| ADV-EXEC-CWD-001 | mesma violação rodando de `api/` e de fora da cópia | Mesma cópia, mesmas linhas; de fora avisa qual cópia verificou | FALHOU (DEF-ADV-06) | OK ¹ |
| ADV-EXEC-COPY-001 | violação G5 (`Reflect.get`) só na cópia A, A e B concorrentes | A reprova com o arquivo da A; B código 0 e sem citar A | FALHOU (DEF-ADV-05) | OK ¹ |

Na rodada "antes" esses três falharam porque a violação escolhida ainda não era detectada (são também mutações de B1/G5); o comportamento do executor em si (cópia, cwd, temporários) não mostrou defeito.

## 3. Matriz de cobertura (regra × categoria)

Quantidade de cenários de regra (sem os de executor). `—` = categoria não aplicável ou não exercitada neste passo.

| Regra | SEM | SCP | RES | SUP | INT | POS | Total |
|---|---|---|---|---|---|---|---|
| G1 | — | 3 | — | — | — | 1 | 4 |
| G2 | — | 3 | — | — | — | 1 | 4 |
| G3 | 2 | 1 | — | — | — | — | 3 |
| G4 | — | 1 | 2 | — | 1 | — | 4 |
| G5 | 7 | 3 | — | — | — | 1 | 11 |
| G6 | 3 | — | — | — | — | — | 3 |
| G7 | 2 | 1 | — | — | — | — | 3 |
| G8 | 1 | — | 1 | — | — | — | 2 |
| G9 | 1 | 1 | — | — | — | — | 2 |
| G10 | — | 3 | — | 2 | — | 2 | 7 |
| B1 | 5 | 1 | — | — | — | 1 | 7 |
| B2 | — | 1 | 2 | — | 1 | — | 4 |
| B3 | 4 | 1 | — | — | — | 1 | 6 |

Cobertura do executor: catálogo (3), configuração (2), ambiente (2 + EVD-P15-030), código de saída via `npm` (2), interação (2), resultado obsoleto, cwd e cópias (3). Interrupção (EXEC-018, SIGINT → 130) e timeout (EXEC-017) continuam cobertos pelos testes do Passo 7 em `npm run test:gates`, sem cenário novo.

Lacunas conhecidas da matriz: G6–G9 não têm controle positivo novo (os do Passo 8 continuam valendo: `npm run test:mandatory`); supressões por comentário (`eslint-disable`, `@ts-ignore`) não foram repetidas porque já são barradas desde o Passo 8 (cenários de `eslint-disable`, `/* eslint-disable */` e `@ts-ignore` em `harness/gates/tests/mandatory/scenarios.mjs`); nenhuma categoria `SUP` para G1–G9.
