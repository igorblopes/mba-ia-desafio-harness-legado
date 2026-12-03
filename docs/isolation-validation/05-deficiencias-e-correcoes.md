# 05 — Deficiências, causa raiz, correções e regressões

> Passo 16 · 2026-12-03. Só entram aqui deficiências **confirmadas por reprodução** (rodada "antes" e, de novo, "antes-r2" sobre o código de `c9387aa`). Falhas do próprio teste ficam na seção 3, separadas. Índice: [README](README.md).

## 1. Deficiências do produto

| ID | Categoria | Recurso | Impacto | Severidade | Cenários | Status |
|---|---|---|---|---|---|---|
| DEF-ISO-01 | FALSE_READINESS / PORT_COLLISION | Porta da API e do front (readiness) | A subida declarava READY um front (ou API) que **não era da cópia** quando outro processo tomava a porta entre a verificação e o uso e respondia HTTP | Alta (SEV-3 no incidente: sem perda de dados, saída enganosa) | PRT-001, PRT-002 | CORRIGIDA (sem commit) — [INC-013](../incidentes/INC-013.md) |
| DEF-ISO-02 | RESOURCE_OWNERSHIP | Trava `.balcao/lock` | A trava de A era atribuída a um comando de **outra cópia** cujo caminho tinha a raiz de A como prefixo; A recusava operar e mandava interromper o comando alheio | Média (SEV-4: falha segura, orientação perigosa) | PRC-002 | CORRIGIDA (sem commit) — [INC-014](../incidentes/INC-014.md) |

Nenhuma interferência de dados, de worker, de gates ou de ciclo de vida foi encontrada (ver [04](04-resultados.md)).

### DEF-ISO-01 — falsa readiness com porta tomada

**Reprodução.** ISO-ADV-PRT-001: com B parada, um servidor HTTP de controle passa a escutar a porta gravada do front de B no instante em que o Vite de B vai abrir a porta (a suíte fica de olho no `instance.json` e ocupa a porta depois da verificação de porta livre). O Vite morre com "Port … is already in use", mas a sondagem `GET /` responde 200 (do impostor). PRT-002 faz o mesmo na porta da API com um impostor que responde `{"status":"ok","db":"ok"}`. Sonda manual equivalente: `EVD-P16-010-sonda-impostor.txt`.

| Rodada | PRT-001 | PRT-002 |
|---|---|---|
| Antes (`c9387aa`) | código 0, `Status: READY`, front da cópia morto, `status` = DEGRADED | código 1, linha `api: READY` impressa, erro "CORS" enganoso |
| Antes-r2 (`c9387aa`, suíte corrigida) | idem (FAIL) | idem (FAIL) |
| Depois | código 0, realocação `30798 -> 32349`, READY com front da cópia vivo | código 0, realocação `21306 -> 22235`, API da cópia viva |

**Causa raiz.** Imediata: `waitReady` aceitava qualquer HTTP 200 na porta. Contribuinte: o teste do Passo 6 (ISO-018c) ocupava a porta com um socket mudo, então só o caminho "processo morre com `EADDRINUSE`" era exercitado. Sistêmica: readiness definida pelo efeito (porta responde) em vez da propriedade (o processo da cópia escuta a porta).

**Correção.** `harness/env/lib/processes.mjs`: `portListener(port, pgid)` diz quem escuta a porta (`own`, `other`, `none`, `unknown`) lendo `/proc/net/tcp{,6}` e os descritores dos processos do grupo do serviço (macOS: `lsof`). `waitReady` só aceita a sondagem quando todo socket em escuta é do grupo; `other` vira conflito de porta. `harness/env/up.mjs` encerra o processo desta execução nesse caso e segue a realocação já existente (até 3 tentativas). `harness/env/status.mjs` marca o componente FAILED "porta N respondida por outro processo". Nada é sinalizado fora do grupo registrado da cópia; o impostor nunca é tocado.

**Impacto e limitações.** Custo: uma leitura de `/proc` por sondagem bem-sucedida (milissegundos). Sem `/proc` e sem `lsof` o resultado é `unknown` e vale o critério antigo (L-ISO-02). Socket de outro usuário aparece como `other` (correto: não é da cópia).

### DEF-ISO-02 — trava atribuída a outra cópia (prefixo de caminho)

**Reprodução.** ISO-ADV-PRC-002: grava em `.balcao/lock` de A o PID de um processo vivo cuja linha de comando é `node <C>/harness/env/…` com C = `<A>-2`. `npm run up` de A sai com código 2 e `ERRO [trava]` citando o comando de C. Sonda manual: `EVD-P16-011-sonda-trava-prefixo.txt`.

| Rodada | PRC-002 |
|---|---|
| Antes / antes-r2 | FAIL: `naoAtribuidaA=false` |
| Depois | PASS: trava considerada abandonada, A sobe READY, processo de C intacto |

**Causa raiz.** Imediata: `ps.stdout.includes(paths.root)` sem separador. Contribuinte: a regra "comparar caminhos sempre com separador" (OC-P6-02) foi aplicada em `processes.mjs` e não em `lock.mjs`. Sistêmica: aprendizado registrado só em relatório, sem cenário com caminho prefixo.

**Correção.** `harness/env/lib/lock.mjs`: compara com `paths.root + path.sep`. Varredura em `harness/` (`grep -n "includes(paths.root\|startsWith(root\|startsWith(paths.root"`) não achou outra comparação de raiz sem separador.

## 2. Testes de regressão adicionados

| Teste | Propriedade protegida | Deficiência | Resultado (depois) |
|---|---|---|---|
| ISO-ADV-PRT-001 | READY só com o front da própria cópia na porta; realocação | DEF-ISO-01 | PASS |
| ISO-ADV-PRT-002 | Idem para a API; sem diagnóstico enganoso | DEF-ISO-01 | PASS |
| ISO-ADV-PRC-002 | Trava não atribuída a comando de cópia com caminho prefixo | DEF-ISO-02 | PASS |
| Cópia C (`<A>-2`) em todos os cenários | Identidade, processos e trava com caminho prefixo | DEF-ISO-02 (classe OC-P6-02) | PASS (IDN-001, CON-001) |
| Suíte inteira `npm run test:isolation:adversarial` | 37 cenários (35 executáveis aqui) | — | 35 PASS |

## 3. Falhas do próprio teste (não são deficiências do produto)

Classificadas antes de qualquer correção, uma a uma, com a evidência da rodada "antes". Todas foram confirmadas como do teste porque passam no código **antigo** com a suíte corrigida (antes-r2), exceto TDD-ISO-02, cuja correção é só a leitura do manifesto.

| ID | Cenário | Sintoma | Causa | Correção na suíte |
|---|---|---|---|---|
| TDD-ISO-01 | EXT-001 | Processo de controle morto | O servidor de controle não tinha `on('error')` e caiu com `ECONNRESET` de uma sondagem | Tratador de erro no servidor de controle |
| TDD-ISO-02 | GAT-002 | 23/25 violações "isoladas" | `cita=` do manifesto aceita alternativas com `\|` (G9); a suíte comparava o texto inteiro | `listed()` separa as alternativas |
| TDD-ISO-03 | DAT-001 | "resolvidoNaOrigem=false" | A suíte chamava atribuir/resolver com GET; as rotas são POST | `method: 'POST'` |
| TDD-ISO-04 | LFC-005 | "cRecriada=false" | Oráculo esperava 0 chamados; a seed cria 3 | Oráculo: 3 usuários e 3 chamados, nenhum com a marca do teste |
| TDD-ISO-05 | FLT-002 e ART-001 (cascata) | `TimeoutError` e `null.args` | `spawnSync` bloqueava o laço de eventos durante as operações concorrentes em B | Subida assíncrona (`harnessAsync(...).done`) |
| TDD-ISO-06 | Limpeza da suíte (achado na revisão das evidências, depois da rodada "depois") | 5 volumes anônimos sobrando no Docker do host de teste | A imagem `postgres:16` declara `VOLUME`; o container de controle e o projeto impostor de IDN-003 eram removidos com `docker rm -f` sem `-v`. A conferência de sobras olhava só containers e processos | `docker rm -f -v` nos dois; conferência de **volumes novos** em `leftovers.volumes`; rodada de verificação na seção 4 |

Nenhuma dessas mudanças relaxa um oráculo: duas o tornam mais exato (TDD-ISO-02, TDD-ISO-04), três consertam a instrumentação e uma (TDD-ISO-06) acrescenta uma conferência que faltava. TDD-ISO-06 é vazamento de recurso **da suíte**, não do harness: os volumes eram dos containers criados pela própria suíte, e o `down --purge` das cópias removeu os volumes delas (LFC-005, `cleanup` = 0 nas quatro).

## 4. Regressões das correções

Ver [06](06-metricas-e-baseline.md#4-regressões) e o relatório de encerramento.
