# 07 — Validação do Isolamento

> Passo 6 · 2026-12-02. Suíte: `npm run test:isolation` (`harness/env/tests/isolation.mjs`). Logs brutos: `/mnt/project-files/passo-6/evidencias/isolamento/` (pasta do projeto), índice em [09](09-isolation-evidence.md). Rodada final executada sobre o candidato completo (último commit + alterações do Passo 6).

## 1. Ambiente e cópias

| Item | Valor |
|---|---|
| Host | Linux 6.18 (container de desenvolvimento), Node 22.23.5, Docker 29.9.3, Compose v5.7.1 |
| Windows/WSL do Igor | **Não executado** (Q-27, Q-41, R-59) |
| Cópia A | clone limpo: `/tmp/balcao-isotest-PdF2zH/copia-a` |
| Cópia B | `git worktree` de A (mesmo commit): `/tmp/balcao-isotest-PdF2zH/copia-b` |
| Cópia C | mesmo nome de pasta de A, outro diretório, caminho com espaço: `/tmp/balcao-isotest-PdF2zH/outro dir/copia-a` |
| Cópia D | `cp -a` de A com `api/.env` e `.balcao/` (ISO-019): `/tmp/balcao-isotest-PdF2zH/copia-a-copiada` |
| Simultâneas | até 3 (A, B, C no ISO-022) |
| Containers antes / depois | 0 / 0 (`leftovers` vazio) |

Cada cópia começa sem `node_modules`, sem `api/.env` e sem `.balcao/`. Nenhuma porta, nome ou caminho foi informado manualmente (exceto onde o cenário testa `BALCAO_*_PORT`).

## 2. Resultado

**26 cenários · 25 aprovados · 1 não aplicável · 0 reprovados · 0 bloqueados.** Novas tentativas por erro de transporte do cliente HTTP do teste: 1 (A /api/auth/login: UND_ERR_SOCKET), ver OC-P6-03 em [10 §4](10-isolation-summary.md).

| ID | Requisito | Procedimento | Esperado | Observado | Exit | Evidência | Status |
|---|---|---|---|---|---|---|---|
| ISO-001 | RO-05 ADR-002 | Cálculo puro de `computeIdentity` para A (clone) e B (worktree de A, mesmo commit), mais casos-limite (nome longo, acentos, caminho Windows com caixa diferente, `BALCAO_INSTANCE` inválida e válida) | Ids, projetos e bancos diferentes; mesmo resultado em chamadas repetidas; tamanho limitado; sobrescrita inválida recusada | A=copia-a-77367b2f B=copia-b-3ce3613d {"idsDiferentes":true,"mesmoCommit":true,"projetosDiferentes":true,"bancosDiferentes":true,"mesmoNomePaisDiferentes":true,"determinismo":true,"limiteTamanho":true,"caracteresNormalizados":true,"windowsSemCaixa":true,"overrideInvalidoRejeitado":true,"overrideValido":true} | — | EVD-P6-ISO-001 | APROVADO |
| ISO-002 | RO-05 ADR-002 | Identidade de A, de C (`outro dir/copia-a`, mesmo nome de pasta, caminho com espaço), de subpastas (`api/`, `web/src`) e de um link simbólico para A | Mesmo nome → ids diferentes; subpastas e link resolvem para a identidade de A | A=copia-a-77367b2f C=copia-a-0bcf3665 link=copia-a-77367b2f {"mesmoNomeIdsDiferentes":true,"subpastaApi":true,"subpastaWebSrc":true,"linkSimbolico":true,"caminhoComEspaco":true} | — | EVD-P6-ISO-002 | APROVADO |
| ISO-004 | RO-05 RO-01 R-34 | A e B recém-criadas, sem `node_modules` nem `api/.env`; `npm run up` nas duas ao mesmo tempo | Ambas READY, código 0, portas próprias, nenhuma espera pela outra | 25.8 s; portas A={"db":28374,"api":30124,"web":20438} B={"db":22580,"api":30146,"web":28134}; status A=READY B=READY | 0/0 | EVD-P6-ISO-004 · `001-A-up-async.log`, `002-B-up-async.log` | APROVADO |
| ISO-003 | RO-05 CA-AMB-03 CA-V2.1 | Com A no ar, sobe B; confere B; confere A de novo; nova subida de A | A continua READY durante e depois da subida de B; portas de A estáveis | A=READY→READY B=READY; portas iguais às da 1ª subida=true | 0/0 | EVD-P6-ISO-003 · `005-A-up.log`, `006-B-up.log` | APROVADO |
| ISO-004b | R-34 (mesma cópia) | Duas `npm run up` simultâneas na mesma cópia A | Uma conclui (0); a outra sai com código 2 e a mensagem da trava; A READY | códigos 0,2; mensagem de trava=true; A=READY | 0/2 | EVD-P6-ISO-004b · `007-A-up-async.log`, `008-A-up-async.log` | APROVADO |
| ISO-005 | RO-01 CA-V2.2 ADR-003 | Leitura de `instance.json`, `api/.env`, `/api/health` e donos das portas (ss) de A e B | Seis portas distintas na faixa, cada uma com o processo da própria cópia; Postgres só em 127.0.0.1; `.env` coerente | {"distintas":true,"faixa":true,"healthA":true,"healthB":true,"envA":true,"envB":true,"donos":true,"dbSo127":true} | — | EVD-P6-ISO-005 | APROVADO |
| ISO-006 | RO-02 RF-05 ADR-004 | `docker inspect` de containers, redes e volumes de A e B | Recursos com nomes `balcao-<id>`, rótulos `working_dir` e `dev.balcao.instance` corretos; nenhum nome fixo | {"workingDirA":true,"workingDirB":true,"instanciaA":true,"instanciaB":true,"redeA":true,"redeB":true,"volumes":true,"semNomesFixos":true} | — | EVD-P6-ISO-006 | APROVADO |
| ISO-008 | RO-02 RO-06 RN-02 | `psql` em cada container: lista de bancos, `_prisma_migrations`, contagem da seed; nova subida | Cada Postgres só tem os bancos da própria cópia, migrados e com seed; 2ª seed cria 0 registros | A[balcao_copia_a_77367b2f,balcao_copia_a_77367b2f_test] B[balcao_copia_b_3ce3613d,balcao_copia_b_3ce3613d_test] {"bancosA":true,"bancosB":true,"migrations":true,"seed":true,"seedRepetida":true} | — | EVD-P6-ISO-008 | APROVADO |
| ISO-007 | RO-02 CA-AMB-03 CA-V3.3 | Login do cliente nas duas APIs; chamado criado em A e em B; consultas cruzadas pela API e direto no banco; resposta de atendente criada em A | Registro de cada cópia ausente na outra (lista e 404 por id); alteração em A sem efeito em B | chamado A=0454c5d1-b767-4735-a87f-2a7a51947215 B=e595ce66-5a22-4423-8911-a631074f6d1c {"criados":true,"aEmA":true,"aNaoEmB":true,"bEmB":true,"bNaoEmA":true,"idDeANaApiB":true,"idDeBNaApiA":true,"bancoA":true,"bancoB":true,"alteracao":true} | — | EVD-P6-ISO-007 | APROVADO |
| ISO-009 | RO-04 | Busca por bibliotecas de broker nos `package.json`; leitura do worker | Sem broker: não aplicável, com evidência | bibliotecas de mensageria=[]; worker consulta Ticket(triageStatus=pending) via DATABASE_URL=true — isolamento da fila = isolamento do banco (ISO-007/ISO-010) | — | EVD-P6-ISO-009 | NÃO APLICÁVEL |
| ISO-010 | RO-04 CA-AMB-03 CA-V3.1 CA-V3.4 | Chamado urgente de cobrança em A; SIGKILL no grupo do worker de B; chamado em B; espera de 4 ciclos; `status` e `up` em B | A triado só por A; B fica pendente com o worker de B parado (A não o processa); `up` reinicia só o worker de B, que tria o chamado | chamado A=006ee218-9496-463d-9929-1d11d3bb94dd (billing/urgent) B=8fd8a7cb-ac7b-428c-bcab-9eba5ca859ed {"aTriadoEmA":true,"bPendenteComWorkerBParado":true,"statusBDegradado":true,"upReiniciaSoWorkerB":true,"bTriadoAposVolta":true,"logA":true,"logB":true,"workerAIntacto":true} | 0 | EVD-P6-ISO-010 · `011-B-up.log` | APROVADO |
| ISO-013 | RO-03 CA-V3.2 | Anexo enviado em A; inspeção de `.balcao/uploads` de A e B, de `/tmp/balcao/uploads`, de logs e de estado | Anexo só na pasta de A; logs e estado separados | anexos A=1 B=0 {"upload":true,"naPastaDeA":true,"foraDaPastaDeB":true,"tmpCompartilhadaIntocada":true,"envUpload":true,"logsSeparados":true,"estadoSeparado":true} | — | EVD-P6-ISO-013 | APROVADO |
| ISO-011 | RF-17 CA-V2.3 ADR-006 | Download de `src/api/client.ts` servido por cada front; requisições CORS com a origem própria e a cruzada | Cada front aponta para a própria API; CORS só aceita o próprio front | {"frontAApontaApiA":true,"frontBApontaApiB":true,"corsAProprio":true,"corsBProprio":true,"corsCruzadoNegado":true} | — | EVD-P6-ISO-011 | APROVADO |
| ISO-012 | RF-17 CA-V2.3 (login pelo front) | Chromium (Playwright), um perfil: cliente no front de A, admin no front de B; token de A usado na API de B; logout em B | Sessões simultâneas e independentes; token de A recusado (401) em B; nenhum cookie | {"tokenAEmBRecusado":true,"sessoesSimultaneas":true,"frontAMostraDadosDeA":true,"logoutBNaoAfetaA":true,"semCookies":true} | — | EVD-P6-ISO-012 | APROVADO |
| ISO-014 | preparação dos gates (Passo 7) | Erro de tipo temporário em A; `tsc --noEmit` em A e em B; erro desfeito | Só A falha; B inalterada; volta ao normal e `git status` limpo | {"baseLimpa":true,"aFalha":true,"bInalterada":true,"voltaAoNormal":true,"gitLimpo":true} — gates G1–G10 ainda não existem (Passos 7/8); independência deles fica para os Passos 8, 11 e 15 | — | EVD-P6-ISO-014 | APROVADO |
| ISO-022 | generalização | Com A e B no ar, sobe C (mesmo nome de A, caminho com espaço); derruba C | Nove portas distintas; três cópias READY; derrubar C não afeta A e B | C=copia-a-0bcf3665; 9 portas distintas=true; simultâneas=READY,READY,READY; após down C: A,B=READY,READY | 0/0 | EVD-P6-ISO-022 · `015-C-up.log`, `016-C-down.log` | APROVADO |
| ISO-015 | RF-05 CA-AMB-04 CA-V9.1 | `npm run down` em A com B no ar; operações em B (login, chamado, triagem) | Processos e container de A encerrados, volume mantido; B READY e funcional | {"aEncerrada":true,"volumeAMantido":true,"processosB":true,"triagemB":true,"dadosB":true,"statusB":"READY"} | 0 | EVD-P6-ISO-015 · `017-A-down.log` | APROVADO |
| ISO-017 | RF-06 CA-V9.2 ADR-003 | `npm run up` em A depois da derrubada | Mesmas portas; dados de A preservados; A e B READY | {"mesmasPortas":true,"dadosA":true,"estados":["READY","READY"]} | 0 | EVD-P6-ISO-017 · `018-A-up.log` | APROVADO |
| ISO-016 | RF-05 CA-AMB-04 CA-V9.1 | Inverso do ISO-015: derruba B, opera em A, sobe B de novo | A funcional; B volta com os mesmos dados | {"bEncerrada":true,"volumeBMantido":true,"processosA":true,"triagemA":true,"dadosA":true,"statusA":"READY","bVoltou":["READY","READY"]} | 0/0 | EVD-P6-ISO-016 · `019-B-down.log`, `020-B-up.log` | APROVADO |
| ISO-021 | RF-04 RF-05 | `npm run down` em C já parada, duas vezes | Código 0 nas duas; A e B intactas | A,B=READY,READY | 0/0 | EVD-P6-ISO-021 · `021-C-down.log`, `022-C-down.log` | APROVADO |
| ISO-018 | R-34 ADR-003 | (a) processo externo na porta gravada da API de A e subida; (b) `BALCAO_WEB_PORT` apontando para a porta ocupada; (c) `BALCAO_TEST_RACE=web:4000` e ocupação da porta do front dentro da janela | (a) realoca e mantém o processo externo; (b) código 1 sem encerrar nada; (c) detecta a colisão no uso, realoca, atualiza `CORS_ORIGIN`; B intacta | API 30124->24292; front 20438->21643; {"a_realocou":true,"a_externoIntacto":true,"b_falhaSegura":true,"c_realocou":true,"c_externoIntacto":true,"c_corsAtualizado":true,"bIntacta":true} | 0/1/0 | EVD-P6-ISO-018 · `024-A-up.log`, `026-A-up.log`, `028-A-up-async.log` | APROVADO |
| ISO-019 | R-33 R-37 RO-05 | (a) `instance.json` corrompido, trava e registro de PIDs mortos; (b) D = `cp -a` de A com `.env` e `.balcao/`; (c) estado do Passo 5 (projeto antigo da mesma raiz) | (a) backup e regeneração, READY; (b) D detectada como copiada, nova identidade, portas próprias, `.env` regravado, processos de A intactos; (c) aviso, migração e container antigo parado | {"corrompidoRecuperado":true,"copiado":{"statusDetecta":true,"upOk":true,"novaIdentidade":true,"portasProprias":true,"envRegenerado":true,"processosDeAIntactos":true},"aAposDownD":"READY","passo5":{"statusAvisa":true,"upMigra":true,"containerLegadoEncerrado":true,"volumeLegadoMantido":true}} | 0/0/0/0/0 | EVD-P6-ISO-019 · `030-A-up.log`, `031-D-up.log`, `032-D-down.log`, `033-D-up.log`, `034-D-down.log` | APROVADO |
| ISO-020 | RF-03 R-21 | Subida de B interrompida (SIGINT) e com timeout forçado; `status` de A; nova subida de B | 130 e 1, rollback só de B; A READY; nova subida recupera | {"interrompida":true,"estadoB":true,"aIntacta":true,"recuperada":true} | 130/1/0 | EVD-P6-ISO-020 · `036-B-up-async.log`, `037-B-up.log`, `038-B-up.log` | APROVADO |
| ISO-004c | R-34 (mesma cópia) | `npm run down` em A durante uma `npm run up` de A | Derrubada recusada com código 2; subida conclui | down durante up=2; up=0; A=READY | 2/0 | EVD-P6-ISO-004c · `041-A-down.log`, `040-A-up-async.log` | APROVADO |
| ISO-024 | CA-AMB-05 CA-V4.1 CA-V4.2 | Suíte caixa-preta do repositório com `API_URL` de A e depois de B | 51/51 nas duas | A 51/51 · B 51/51 | 0/0 | EVD-P6-ISO-024 | APROVADO |
| ISO-023 | RO-08 RO-11 | Hashes dos lockfiles e `git status --porcelain` nas três cópias ao fim | Lockfiles iguais à origem; porcelain vazio | lockfiles iguais; porcelain={"A":"","B":"","C":""} | — | EVD-P6-ISO-023 | APROVADO |

`exit` = códigos de saída dos comandos `npm run up/down` do cenário, na ordem; `—` = cenário sem comando do harness (verificação direta). Os campos `true` são as checagens individuais do cenário; todas precisam ser verdadeiras para aprovar.

## 3. Regressão do Passo 5 sobre o candidato

Script de regressão numa cópia R nova (clone + alterações do Passo 6), logs em `/mnt/project-files/passo-6/evidencias/regressao/`.

| ID | Verificação | Passo 5 | Passo 6 | Exit | Regressão |
|---|---|---|---|---|---|
| REG-01 | `npm run up` em cópia limpa | READY, 24 s | READY, 23,5 s | 0 | Não |
| REG-02 | `npm run up` repetido | READY, 8 s, 0 registros na seed | READY, 8,0 s, 0 registros | 0 | Não |
| REG-03 | Testes unitários da API (`vitest`) | 33/33 | 33/33 | 0 | Não |
| REG-04 | Testes de integração da API | 7/7 | 7/7 (banco `<banco>_test` da cópia) | 0 | Não |
| REG-05 | `tsc --noEmit` da API | 0 erros | 0 erros | 0 | Não |
| REG-06 | `tsc --noEmit` do front | 0 erros | 0 erros | 0 | Não |
| REG-07 | `vite build` | OK | OK | 0 | Não |
| REG-08 | `prisma validate` | válido | válido | 0 | Não |
| REG-09 | `npm run status` | READY | READY (com identidade e recursos) | 0 | Não |
| REG-10 | Kit `bash kit-gates/verificar.sh <R> true` | 0/19 barradas | 0/19 barradas | 1 | Não (preexistente: não há gates até os Passos 7/8) |
| REG-11 | `npm run down -- --purge` | 0 | 0 | 0 | Não |
| REG-12 | `npm run test:env` (ciclo de vida OP-01..OP-29) | 29/29 | 29/29 | 0 | Não |
| ISO-024 | Caixa-preta do repositório | 51/51 | 51/51 em A e 51/51 em B | 0/0 | Não |
| ISO-023 / REG | Lockfiles e `git status` | inalterados | hashes iguais antes e depois; porcelain vazio | — | Não |

O teste OP-19 do Passo 5 (portas fixas 4000/5173/5432 ocupadas) foi reescrito como "porta explícita ocupada" porque as portas fixas deixaram de existir; a pré-condição de portas padrão livres foi removida de `lifecycle.mjs`.

## 4. Rodadas

| Rodada | Resultado | O que mudou depois |
|---|---|---|
| 1 | 19/26: ISO-007 falhou por erro de transporte do cliente HTTP do teste e derrubou 5 cenários em cascata; o log do ISO-018 (c) mostrou a porta de variável reaproveitada | OC-P6-03 (nova tentativa só para erro de transporte, registrada) e OC-P6-01 (origem da porta gravada) |
| 2 | 26/26, mas o ISO-018 (c) passou sem a corrida acontecer | OC-P6-04 (porta lida dentro da janela, asserção pela mensagem exata); mensagem do `[PORTAS]` para porta que veio de variável |
| Final | 26/26 (25 aprovados, 1 N/A), corrida observada: `web: 20438 -> 21643 (tomada entre a alocação e o uso (corrida))` | — |

As rodadas 1 e 2 estão guardadas em `evidencias/rodada-1/` e `evidencias/rodada-2/` como histórico; só a rodada final vale como evidência.

## 5. Limpeza

Ao fim, a suíte roda `npm run down -- --purge` em D, C, B e A (todos com código 0) e confere que não sobrou container com o rótulo das cópias de teste (0). As pastas temporárias ficam em `/tmp/balcao-isotest-*` do container de validação e não fazem parte do repositório. Nenhum comando de limpeza global foi usado.

## 6. Limitações

- Executado em Linux; **Windows/WSL do Igor não validado** (Q-27, Q-41, R-59).
- ISO-009 não aplicável: o sistema não tem mensageria.
- ISO-014 cobre só as verificações que existem hoje (`tsc`); a independência dos gates G1–G10 fica para os Passos 8, 11 e 15.
- A injeção `BALCAO_TEST_RACE` é usada só pelo ISO-018 (c) e não muda nenhum outro comportamento.
