# 04 — Resultados por cenário (antes e depois)

> Passo 16 · 2026-12-03. **Antes**: código de `c9387aa` com a primeira versão da suíte. **Antes-r2**: código de `c9387aa` com a suíte corrigida (só os 9 cenários que falharam + CON-001 de preparação). **Depois**: código corrigido do Passo 16. Evidências: `passo-16/evidencias/{antes,antes-r2,depois}/` (logs numerados, `resultados.json`). Índice: [README](README.md).

## 1. Resumo

| Rodada | Revisão do código | Cenários | Resultado | Sobras (containers/processos) | Controle intacto | Retentativas de transporte |
|---|---|---|---|---|---|---|
| Antes | c9387aa | 37 | 26 PASS · 9 FAIL · 2 NOT RUN · 0 BLOCKED · 0 INCONCLUSIVE | 0/0 | não | 1 |
| Antes-r2 | c9387aa | 9 | 6 PASS · 3 FAIL · 0 NOT RUN · 0 BLOCKED · 0 INCONCLUSIVE | 0/0 | sim | 1 |
| Depois | c9387aa + correções P16 | 37 | 35 PASS · 0 FAIL · 2 NOT RUN · 0 BLOCKED · 0 INCONCLUSIVE | 0/0 | sim | 1 |

Observação sobre as rodadas: "antes-r2" e "depois" rodaram **parcialmente ao mesmo tempo** no mesmo host (o controle de antes-r2, `p16-controle-mx7tozib`, aparece em `depois/000-ambiente.txt`). Cada rodada usou pasta temporária, ids, portas e controles próprios, e as duas terminaram sem containers nem processos remanescentes. A sobreposição só aumenta a carga (até 7 instâncias do Balcão no mesmo Docker); um oráculo como "Docker inalterado" em LFC-002 só poderia ter dado falso FAIL, nunca falso PASS, e passou.

## 2. Por cenário

| ID | Antes | Antes-r2 | Depois | Observado (depois) | Classificação da falha antes |
|---|---|---|---|---|---|
| ISO-ADV-IDN-001 | PASS | — | PASS | {"A":"balcao-b055df99","B":"balcao-8e1b6987","C":"balcao-2-c83dea80","L":"balcao-b055df99"} {"mesmoNomeIdsDistintos":true,"prefixoDistinto":true,"linkIgualA":true,"subpastaEForaIguais":true,"mesmoCommit":true} | — |
| ISO-ADV-CON-001 | PASS | PASS | PASS | 47.5 s; {"A":{"db":27438,"api":30957,"web":30398},"B":{"db":32461,"api":21306,"web":30798},"C":{"db":28597,"api":21267,"web":32079}} {"codigos":true,"ready":true,"portas":true,"containers":true,"semTravaCruzada":true} | — |
| ISO-ADV-CON-002 | PASS | — | PASS | {"codigos":true,"mesmosPids":true,"mesmoContainer":true,"mesmasPortas":true,"seedSemDuplicar":true,"umProcessoPorServico":true,"bIntacta":true,"cIntacta":true} | — |
| ISO-ADV-CON-003 | PASS | — | PASS | grupos de processos de A=3 {"coordenadas":true,"semDuplicacao":true,"aReady":true,"bIntacta":true} | — |
| ISO-ADV-CFG-001 | PASS | — | PASS | {"A":true,"B":true,"C":true,"segredosDistintos":true} | — |
| ISO-ADV-CFG-002 | PASS | — | PASS | {"subiu":true,"bancoProprio":true,"portaPropria":true,"anexosProprios":true,"corsProprio":true,"segredoProprio":true,"frontProprio":true,"dadoSoEmB":true} | — |
| ISO-ADV-CFG-003 | PASS | — | PASS | {"falhaExplicita":true,"aMantida":true,"bIntacta":true,"restaurada":true} | — |
| ISO-ADV-IDN-002 | PASS | — | PASS | {"recusada":true,"nadaCriado":true,"downDNaoToca":true,"aIntacta":true,"bRecuperada":true} | — |
| ISO-ADV-IDN-003 | PASS | — | PASS | {"recusada":true,"impostorIntacto":true,"downNaoTocou":true,"dSemProcessos":true} | — |
| ISO-ADV-PRT-001 | FAIL | FAIL | PASS | porta 30798->32349; subida=0; status=READY; front da cópia vivo=true {"semReadyFalso":true,"coerente":true,"impostorIntacto":true,"aIntacta":true,"recuperada":true} | DEF-ISO-01 (real) |
| ISO-ADV-PRT-002 | FAIL | FAIL | PASS | porta 21306->22235; subida=0; linha "api: READY"=true; API da cópia viva=true {"semReadyFalso":true,"diagnosticoCorreto":true,"impostorIntacto":true,"aIntacta":true,"recuperada":true} | DEF-ISO-01 (real) |
| ISO-ADV-PRT-003 | PASS | — | PASS | A api 30957->30503 {"bNaPortaDeA":true,"aRealocou":true,"bIntacta":true,"bVoltaASequencia":true} | — |
| ISO-ADV-CON-004 | PASS | — | PASS | [{"port":24900,"codes":[0,1],"own":[true,false],"embeds":[true,false],"ok":true},{"port":24901,"codes":[1,0],"own":[false,true],"embeds":[false,true],"ok":true},{"port":24902,"codes":[0,1],"own":[true,false],"embeds":[tr… | — |
| ISO-ADV-PRC-001 | PASS | — | PASS | {"descartados":true,"bIntacta":true,"controleIntacto":true,"orfaosDeAReportados":true,"aRecuperada":true} | — |
| ISO-ADV-PRC-002 | FAIL | FAIL | PASS | {"naoAtribuidaA":true,"donoIntacto":true,"aReady":true} | DEF-ISO-02 (real) |
| ISO-ADV-PRC-003 | PASS | — | PASS | status após SIGKILL=DEGRADED (api READY, worker READY) {"morta":true,"estadoNaoReady":true,"travaAbandonada":true,"semDuplicacao":true,"aReady":true,"bIntacta":true} | — |
| ISO-ADV-DAT-001 | FAIL | PASS | PASS | {"A->B":{"resolvidoNaOrigem":true,"outraIntacta":true,"idCruzado404":true,"bancoOrigem":true,"bancoOutraSemId":true},"B->A":{"resolvidoNaOrigem":true,"outraIntacta":true,"idCruzado404":true,"bancoOrigem":true,"bancoOutra… | TDD-ISO-03 (teste) |
| ISO-ADV-JOB-001 | PASS | — | PASS | 9/9 triados; cruzados=0 | — |
| ISO-ADV-JOB-002 | PASS | — | PASS | {"bTriado":true,"aPendente":true,"statusADegradado":true,"soWorkerReiniciado":true,"aTriadoAposVolta":true,"semCruzamento":true} | — |
| ISO-ADV-GAT-001 | PASS | — | PASS | 17s 17.2s 16.9s {"aprovadas":true,"temporariosDistintos":true,"removidos":true} | — |
| ISO-ADV-GAT-002 | FAIL | — | PASS | 25/25 violações isoladas em A (regras G1,G2,G3,G4,G5,G6,G7,G8,G9,G10,B1,B2,B3); restauração A=0 B=0 | TDD-ISO-02 (teste) |
| ISO-ADV-GAT-003 | PASS | — | PASS | [{"violacao":"G04-a-prisma-na-rota","regra":"G4","A":0,"listaA":0,"B":1,"linhaB":true,"gitB":true},{"violacao":"G08-front-importa-api","regra":"G8","A":0,"listaA":0,"B":1,"linhaB":true,"gitB":true},{"violacao":"G10-b-dep… | — |
| ISO-ADV-GAT-004 | PASS | — | PASS | [{"codes":[1,0,0],"aG5":true,"outrasLimpas":true,"removidos":true},{"codes":[1,0,0],"aG5":true,"outrasLimpas":true,"removidos":true},{"codes":[1,0,0],"aG5":true,"outrasLimpas":true,"removidos":true}] | — |
| ISO-ADV-GAT-005 | PASS | — | PASS | {"semFerramentaErro":true,"configQuebradaErro":true,"bAprovadaNasDuas":true,"configBIntacta":true,"restaurada":true} | — |
| ISO-ADV-GAT-006 | PASS | — | PASS | {"analisaA":true,"avisa":true,"bReprova":true,"gitB":true} | — |
| ISO-ADV-LFC-001 | PASS | — | PASS | operações em B durante a derrubada: 73 ok, 0 falhas {"xParada":true,"xVolumeMantido":true,"yProcessos":true,"yOperacoes":true,"yGates":true,"yTriagem":true,"yDados":true,"yStatus":true} | — |
| ISO-ADV-LFC-002 | PASS | — | PASS | {"codigos":true,"dockerInalterado":true,"bcIntactas":true,"controle":true} | — |
| ISO-ADV-LFC-003 | PASS | — | PASS | {"ready":true,"mesmaIdentidade":true,"mesmasPortas":true,"dadosPreservados":true,"outrasIntactas":true} | — |
| ISO-ADV-LFC-004 | PASS | — | PASS | operações em A durante a derrubada: 69 ok, 0 falhas {"xParada":true,"xVolumeMantido":true,"yProcessos":true,"yOperacoes":true,"yGates":true,"yTriagem":true,"yDados":true,"yStatus":true,"bVoltou":true} | — |
| ISO-ADV-LFC-005 | FAIL | PASS | PASS | {"cApagada":true,"outrosVolumes":true,"cRecriada":true,"seedDeANaoMudou":true} | TDD-ISO-04 (teste) |
| ISO-ADV-FLT-001 | PASS | — | PASS | status A com banco parado=DEGRADED (db FAILED, api RUNNING) {"aNaoReady":true,"bFuncional":true,"aRecuperada":true,"dadosA":true} | — |
| ISO-ADV-FLT-002 | FAIL | PASS | PASS | processos de A após a falha=0; B 78 ok/0 falhas {"falhou":true,"semProcessosDeA":true,"estadoFailed":true,"bSemFalhas":true,"recuperada":true} | TDD-ISO-05 (teste) |
| ISO-ADV-ART-001 | FAIL | PASS | PASS | {"A_bins":true,"A_node_modules":true,"A_logs":true,"B_bins":true,"B_node_modules":true,"B_logs":true,"C_bins":true,"C_node_modules":true,"C_logs":true,"semTmpBalcao":true,"semTemporariosDeGate":true} | TDD-ISO-05, em cascata (teste) |
| ISO-ADV-EXT-001 | FAIL | PASS | PASS | {"processo":true,"container":true,"volume":true,"rede":true,"pasta":true} | TDD-ISO-01 (teste) |
| ISO-ADV-ART-002 | PASS | — | PASS | lockfiles iguais; porcelain={"A":"","B":"","C":"","D":""} | — |
| ISO-ADV-ENV-001 | NOT RUN | — | NOT RUN | plataforma linux com sistema de arquivos sensível à caixa; coberto só pelo cálculo puro (rootKey win32) do ISO-001 | — |
| ISO-ADV-ENV-002 | NOT RUN | — | NOT RUN | sem Docker Desktop neste ambiente (Linux, dockerd local) | — |

## 3. Leitura

- As 9 falhas da rodada "antes" foram classificadas uma a uma ([05](05-deficiencias-e-correcoes.md)): 3 do produto (DEF-ISO-01 em PRT-001/002, DEF-ISO-02 em PRC-002) e 6 do próprio teste (TDD-ISO-01..05).
- A rodada "antes-r2" separa as duas classes: com a suíte corrigida e o código antigo, os 3 cenários do produto continuam FAIL e os 6 do teste passam.
- Na rodada "depois", os 3 viram PASS e nenhum outro regrediu.
- ENV-001/002 são NOT RUN (Linux com dockerd; Windows/macOS/Docker Desktop fora do alcance deste ambiente).
